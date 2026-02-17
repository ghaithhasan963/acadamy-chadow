const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticate, async (req, res) => {
  const { reported_id, reason } = req.body;
  await db.execute('INSERT INTO reports (reporter_id, reported_id, reason, status) VALUES (?, ?, ?, ?)', [req.user.id, reported_id, reason, 'open']);
  res.status(201).json({ message: 'Report submitted' });
});

router.get('/', authenticate, authorize('admin'), async (_req, res) => {
  const [rows] = await db.execute('SELECT * FROM reports ORDER BY created_at DESC');
  res.json(rows);
});

router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  const { status } = req.body;
  await db.execute('UPDATE reports SET status=? WHERE id=?', [status, req.params.id]);
  res.json({ message: 'Report updated' });
});

module.exports = router;
