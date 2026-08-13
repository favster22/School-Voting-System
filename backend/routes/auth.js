// routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db/database');
const { signToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/signup
// Body: { index_number, full_name, password }
router.post('/signup', (req, res) => {
  const { index_number, full_name, password } = req.body;

  if (!index_number || !full_name || !password) {
    return res.status(400).json({ error: 'Index number, full name and password are all required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const cleanIndex = index_number.trim().toUpperCase();
  const existing = db.prepare('SELECT id FROM users WHERE index_number = ?').get(cleanIndex);
  if (existing) {
    return res.status(409).json({ error: 'An account with this index number already exists.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare('INSERT INTO users (index_number, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(cleanIndex, full_name.trim(), passwordHash, 'voter');

  const user = { id: result.lastInsertRowid, index_number: cleanIndex, role: 'voter', full_name: full_name.trim() };
  const token = signToken(user);

  res.status(201).json({ token, user: { index_number: user.index_number, full_name: user.full_name, role: user.role } });
});

// POST /api/auth/login
// Body: { index_number, password }
router.post('/login', (req, res) => {
  const { index_number, password } = req.body;

  if (!index_number || !password) {
    return res.status(400).json({ error: 'Index number and password are required.' });
  }

  const cleanIndex = index_number.trim().toUpperCase();
  const user = db.prepare('SELECT * FROM users WHERE index_number = ?').get(cleanIndex);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Incorrect index number or password.' });
  }

  const token = signToken(user);
  res.json({ token, user: { index_number: user.index_number, full_name: user.full_name, role: user.role } });
});

module.exports = router;
