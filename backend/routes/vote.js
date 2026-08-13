// routes/vote.js
const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function logRejection(userId, categoryId, reason) {
  db.prepare(
    'INSERT INTO rejected_votes (user_id, category_id, reason) VALUES (?, ?, ?)'
  ).run(userId, categoryId, reason);
}

// GET /api/categories - list all categories with their candidates
router.get('/categories', requireAuth, (req, res) => {
  const categories = db.prepare('SELECT id, name, description FROM categories ORDER BY id').all();
  const candidateStmt = db.prepare(
    'SELECT id, name, manifesto, photo_url FROM candidates WHERE category_id = ? ORDER BY id'
  );
  const result = categories.map((cat) => ({
    ...cat,
    candidates: candidateStmt.all(cat.id),
  }));
  res.json(result);
});

// GET /api/votes/me - the logged-in user's current ballot, so the UI knows
// what's already been voted on and whether a change is still available
router.get('/votes/me', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT category_id, candidate_id, change_used FROM votes WHERE user_id = ?')
    .all(req.user.id);
  res.json(rows);
});

// POST /api/votes - cast or change a vote
// Body: { category_id, candidate_id }
router.post('/votes', requireAuth, (req, res) => {
  const userId = req.user.id;
  const categoryId = Number(req.body.category_id);
  const candidateId = Number(req.body.candidate_id);

  if (!categoryId || !candidateId) {
    return res.status(400).json({ error: 'A category and candidate are required.' });
  }

  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId);
  if (!category) {
    logRejection(userId, categoryId, 'Vote attempted for a category that does not exist');
    return res.status(404).json({ error: 'That category does not exist.' });
  }

  const candidate = db
    .prepare('SELECT id FROM candidates WHERE id = ? AND category_id = ?')
    .get(candidateId, categoryId);
  if (!candidate) {
    logRejection(userId, categoryId, 'Vote attempted for a candidate not in this category');
    return res.status(400).json({ error: 'That candidate is not part of this category.' });
  }

  const existingVote = db
    .prepare('SELECT * FROM votes WHERE user_id = ? AND category_id = ?')
    .get(userId, categoryId);

  // Case 1: first time voting in this category
  if (!existingVote) {
    db.prepare(
      'INSERT INTO votes (user_id, category_id, candidate_id, change_used) VALUES (?, ?, ?, 0)'
    ).run(userId, categoryId, candidateId);
    return res.status(201).json({ message: 'Your vote has been recorded.', changed: false });
  }

  // Case 2: re-selecting the same candidate they already voted for
  if (existingVote.candidate_id === candidateId) {
    logRejection(userId, categoryId, 'Duplicate vote for the same candidate');
    return res.status(409).json({ error: 'You have already voted for this candidate in this category.' });
  }

  // Case 3: trying to switch candidates, but the one-time change was already used
  if (existingVote.change_used) {
    logRejection(userId, categoryId, 'Vote change limit exceeded (change already used)');
    return res
      .status(403)
      .json({ error: 'You have already changed your vote once for this category. No further changes are allowed.' });
  }

  // Case 4: allowed one-time vote change
  db.prepare(
    `UPDATE votes SET candidate_id = ?, change_used = 1, updated_at = datetime('now')
     WHERE user_id = ? AND category_id = ?`
  ).run(candidateId, userId, categoryId);

  res.json({ message: 'Your vote has been changed. This was your one allowed change for this category.', changed: true });
});

module.exports = router;
