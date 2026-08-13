// middleware/auth.js
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret-in-production';

function signToken(user) {
  return jwt.sign(
    { id: user.id, index_number: user.index_number, role: user.role, full_name: user.full_name },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
}

// Reads "Authorization: Bearer <token>" and attaches the decoded user to req.user
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'You must be logged in to do that.' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
}

// Use after requireAuth to restrict a route to management accounts only
function requireManagement(req, res, next) {
  if (req.user.role !== 'management') {
    return res.status(403).json({ error: 'Only the electoral management team can view this.' });
  }
  next();
}

module.exports = { signToken, requireAuth, requireManagement, JWT_SECRET };
