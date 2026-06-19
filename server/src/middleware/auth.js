import jwt from 'jsonwebtoken';
import 'dotenv/config';

// Verifies the session JWT and attaches { userId } to req.
// Enforces the idle auto-lock window via token expiry (Business Rule: 10 min).
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing session token' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired or invalid' });
  }
}

export function issueSession(userId) {
  const minutes = Number(process.env.SESSION_MINUTES) || 10;
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: `${minutes}m` });
}
