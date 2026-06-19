import { pool } from '../config/db.js';
import { encrypt, decrypt } from '../utils/crypto.js';

async function getVaultId(userId) {
  const [[vault]] = await pool.query('SELECT vault_id FROM vaults WHERE user_id = ?', [userId]);
  return vault?.vault_id;
}

async function audit(userId, action, ip) {
  await pool.query(
    'INSERT INTO audit_entries (user_id, action, ip_address) VALUES (?, ?, ?)',
    [userId, action, ip]
  );
}

// GET /api/vault/credentials  -> list (no plaintext passwords in the list)
export async function listCredentials(req, res) {
  const vaultId = await getVaultId(req.userId);
  const [rows] = await pool.query(
    `SELECT vi.item_id, vi.title, c.url, c.username, c.last_changed
       FROM vault_items vi
       JOIN credentials c ON c.item_id = vi.item_id
      WHERE vi.vault_id = ? AND vi.item_type = 'CREDENTIAL'
      ORDER BY vi.updated_at DESC`,
    [vaultId]
  );
  res.json(rows);
}

// POST /api/vault/credentials  (UC-02 Add Credential) -> encrypts before storing
export async function addCredential(req, res) {
  const { title, url, username, password } = req.body;
  if (!title || !password) {
    return res.status(400).json({ error: 'title and password are required' });
  }
  const vaultId = await getVaultId(req.userId);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query(
      `INSERT INTO vault_items (vault_id, item_type, title) VALUES (?, 'CREDENTIAL', ?)`,
      [vaultId, title]
    );
    await conn.query(
      `INSERT INTO credentials (item_id, url, username, encrypted_password)
       VALUES (?, ?, ?, ?)`,
      [r.insertId, url || null, username || null, encrypt(password)]
    );
    await conn.commit();
    await audit(req.userId, 'ADD_CREDENTIAL', req.ip);
    res.status(201).json({ itemId: r.insertId });
  } catch {
    await conn.rollback();
    res.status(500).json({ error: 'Could not save credential' });
  } finally {
    conn.release();
  }
}

// GET /api/vault/credentials/:id  (UC-03 Retrieve) -> decrypts on demand
export async function getCredential(req, res) {
  const vaultId = await getVaultId(req.userId);
  const [[row]] = await pool.query(
    `SELECT vi.item_id, vi.title, c.url, c.username, c.encrypted_password
       FROM vault_items vi
       JOIN credentials c ON c.item_id = vi.item_id
      WHERE vi.item_id = ? AND vi.vault_id = ?`,
    [req.params.id, vaultId]
  );
  if (!row) return res.status(404).json({ error: 'Credential not found' });

  await audit(req.userId, 'RETRIEVE_CREDENTIAL', req.ip);
  res.json({
    itemId: row.item_id,
    title: row.title,
    url: row.url,
    username: row.username,
    password: decrypt(row.encrypted_password),
  });
}

// DELETE /api/vault/credentials/:id  -> cascades to credentials row
export async function deleteCredential(req, res) {
  const vaultId = await getVaultId(req.userId);
  const [r] = await pool.query(
    `DELETE FROM vault_items WHERE item_id = ? AND vault_id = ?`,
    [req.params.id, vaultId]
  );
  if (r.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  await audit(req.userId, 'DELETE_CREDENTIAL', req.ip);
  res.status(204).end();
}
