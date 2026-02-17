const express = require('express');
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC', [req.user.id]);
  res.json(rows);
});

router.put('/:id/read', authenticate, async (req, res) => {
  await db.execute('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  res.json({ message: 'Notification updated' });
});

router.put('/read-all', authenticate, async (req, res) => {
  await db.execute('UPDATE notifications SET is_read=1 WHERE user_id=?', [req.user.id]);
  res.json({ message: 'All notifications read' });
});

module.exports = router;
