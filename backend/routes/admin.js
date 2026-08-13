// routes/admin.js
const express = require('express');
const db = require('../db/database');
const { requireAuth, requireManagement } = require('../middleware/auth');

const router = express.Router();

// All admin routes require a logged-in management account
router.use(requireAuth, requireManagement);

// GET /api/admin/summary
// Returns per-category results, overall totals cast, and total rejected attempts.
router.get('/summary', (req, res) => {
  const categories = db.prepare('SELECT id, name, description FROM categories ORDER BY id').all();

  const candidateVotesStmt = db.prepare(`
    SELECT c.id, c.name, COUNT(v.id) AS vote_count
    FROM candidates c
    LEFT JOIN votes v ON v.candidate_id = c.id
    WHERE c.category_id = ?
    GROUP BY c.id
    ORDER BY c.id
  `);

  const categoryTotalStmt = db.prepare('SELECT COUNT(*) AS total FROM votes WHERE category_id = ?');

  const results = categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    description: cat.description,
    candidates: candidateVotesStmt.all(cat.id),
    totalVotesCast: categoryTotalStmt.get(cat.id).total,
  }));

  const totalVotesCast = db.prepare('SELECT COUNT(*) AS total FROM votes').get().total;
  const totalRejected = db.prepare('SELECT COUNT(*) AS total FROM rejected_votes').get().total;
  const totalRegisteredVoters = db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'voter'").get().total;

  res.json({
    totalVotesCast,
    totalRejected,
    totalRegisteredVoters,
    categories: results,
  });
});

// GET /api/admin/rejections - a detailed log, useful for auditing
router.get('/rejections', (req, res) => {
  const rows = db
    .prepare(
      `SELECT r.id, r.reason, r.attempted_at, u.index_number, u.full_name, cat.name AS category_name
       FROM rejected_votes r
       LEFT JOIN users u ON u.id = r.user_id
       LEFT JOIN categories cat ON cat.id = r.category_id
       ORDER BY r.attempted_at DESC
       LIMIT 200`
    )
    .all();
  res.json(rows);
});

module.exports = router;
