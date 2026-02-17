const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin'));

router.get('/users', async (_req, res) => {
  const [rows] = await db.execute('SELECT id, full_name, email, role, is_active, created_at FROM users ORDER BY created_at DESC');
  res.json(rows);
});

router.post('/users/:id/suspend', async (req, res) => {
  const { reason, suspended_until } = req.body;
  await db.execute('UPDATE users SET is_active=0 WHERE id=?', [req.params.id]);
  await db.execute('INSERT INTO suspensions (user_id, admin_id, reason, suspended_until) VALUES (?, ?, ?, ?)', [req.params.id, req.user.id, reason || null, suspended_until || null]);
  res.json({ message: 'User suspended' });
});

router.delete('/users/:id/unsuspend', async (req, res) => {
  await db.execute('UPDATE users SET is_active=1 WHERE id=?', [req.params.id]);
  res.json({ message: 'User unsuspended' });
});

router.get('/stats', async (_req, res) => {
  const [[users]] = await db.execute('SELECT COUNT(*) as total_users FROM users');
  const [[orders]] = await db.execute('SELECT COUNT(*) as total_orders FROM orders');
  const [[pending]] = await db.execute("SELECT COUNT(*) as pending_orders FROM orders WHERE status='pending'");
  res.json({ ...users, ...orders, ...pending });
});

module.exports = router;
