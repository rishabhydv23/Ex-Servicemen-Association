import jwt from 'jsonwebtoken';

function extractToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

export function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ message: 'Missing token' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
    if (payload.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    req.user = { id: payload.id, email: payload.email, role: payload.role };
    next();
  } catch (_e) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

export function requireUserAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ message: 'Missing token' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
    req.user = { id: payload.id, email: payload.email, userType: payload.userType };
    next();
  } catch (_e) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}


