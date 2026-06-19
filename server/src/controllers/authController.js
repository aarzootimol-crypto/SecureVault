import bcrypt from 'bcrypt';
import { pool } from '../config/db.js';
import { issueSession } from '../middleware/auth.js';

const MIN_MASTER_LEN = 12; // Business Rule: master password >= 12 chars, mixed types
const MAX_FAILED = 5;      // Business Rule: lock account after 5 failures

function isStrongMaster(pw) {
  if (pw.length < MIN_MASTER_LEN) return false;
  let variety = 0;
  if (/[a-z]/.test(pw)) variety++;
  if (/[A-Z]/.test(pw)) variety++;
  if (/[0-9]/.test(pw)) variety++;
  if (/[^a-zA-Z0-9]/.test(pw)) variety++;
  return variety >= 3;
}

// POST /api/auth/register
export async function register(req, res) {
  const { email, masterPassword } = req.body;
  if (!email || !masterPassword) {
    return res.status(400).json({ error: 'email and masterPassword are required' });
  }
  if (!isStrongMaster(masterPassword)) {
    return res.status(400).json({
      error: 'Master password must be at least 12 characters and mix character types.',
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(masterPassword, 12); // only the hash is stored
    const [r] = await conn.query(
      'INSERT INTO users (email, master_password_hash) VALUES (?, ?)',
      [email, hash]
    );
    // Each user owns exactly one vault (composition, 1:1).
    await conn.query('INSERT INTO vaults (user_id) VALUES (?)', [r.insertId]);
    await conn.commit();
    res.status(201).json({ userId: r.insertId });
  } catch (e) {
    await conn.rollback();
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Registration failed' });
  } finally {
    conn.release();
  }
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, masterPassword } = req.body;
  const [[user]] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  if (user.is_locked) {
    return res.status(423).json({ error: 'Account locked. Try again later.' });
  }

  const ok = await bcrypt.compare(masterPassword || '', user.master_password_hash);
  if (!ok) {
    const attempts = user.failed_attempts + 1;
    const locked = attempts >= MAX_FAILED;
    await pool.query(
      'UPDATE users SET failed_attempts = ?, is_locked = ? WHERE user_id = ?',
      [attempts, locked, user.user_id]
    );
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Success: reset counter, unlock vault, open session, audit the login.
  await pool.query('UPDATE users SET failed_attempts = 0 WHERE user_id = ?', [user.user_id]);
  await pool.query('UPDATE vaults SET is_locked = FALSE WHERE user_id = ?', [user.user_id]);
  await pool.query(
    'INSERT INTO audit_entries (user_id, action, ip_address) VALUES (?, ?, ?)',
    [user.user_id, 'LOGIN', req.ip]
  );

  // NOTE: 2FA verification (UC-01 "extend") would go here before issuing the session.
  const token = issueSession(user.user_id);
  res.json({ token, userId: user.user_id });
}
