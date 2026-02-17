const express = require('express');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticate, authorize('consumer'), async (req, res) => {
  const { supplier_id, quantity, notes } = req.body;
  if (!supplier_id || !quantity) return res.status(400).json({ message: 'Missing data' });

  const [supRows] = await db.execute('SELECT available_quantity, is_available FROM suppliers WHERE user_id=?', [supplier_id]);
  if (!supRows.length || !supRows[0].is_available) return res.status(400).json({ message: 'Supplier unavailable' });
  if (Number(quantity) > Number(supRows[0].available_quantity)) return res.status(400).json({ message: 'Quantity exceeds availability' });

  await db.execute(
    `INSERT INTO orders (consumer_id, supplier_id, quantity, status, requested_at, expires_at, notes)
     VALUES (?, ?, ?, 'pending', NOW(), DATE_ADD(NOW(), INTERVAL 10 MINUTE), ?)`,
    [req.user.id, supplier_id, quantity, notes || null]
  );

  await db.execute('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)', [supplier_id, 'طلب جديد', 'لديك طلب جديد بانتظار القبول.']);
  return res.status(201).json({ message: 'Order created' });
});

router.get('/consumer', authenticate, authorize('consumer'), async (req, res) => {
  const [rows] = await db.execute(
    `SELECT o.*, u.full_name AS supplier_name
    FROM orders o JOIN users u ON o.supplier_id=u.id WHERE o.consumer_id=? ORDER BY o.requested_at DESC`,
    [req.user.id]
  );
  return res.json(rows);
});

router.get('/supplier', authenticate, authorize('supplier'), async (req, res) => {
  const [rows] = await db.execute(
    `SELECT o.*, u.full_name AS consumer_name, u.phone, c.address
    FROM orders o JOIN users u ON o.consumer_id=u.id
    LEFT JOIN consumers c ON c.user_id=o.consumer_id
    WHERE o.supplier_id=? ORDER BY o.requested_at DESC`,
    [req.user.id]
  );
  return res.json(rows);
});

router.put('/:id/accept', authenticate, authorize('supplier'), async (req, res) => {
  const [result] = await db.execute(
    `UPDATE orders SET status='accepted', accepted_at=NOW()
     WHERE id=? AND supplier_id=? AND status='pending' AND expires_at > NOW()`,
    [req.params.id, req.user.id]
  );
  if (!result.affectedRows) return res.status(400).json({ message: 'Cannot accept order' });

  const [[order]] = await db.execute('SELECT consumer_id FROM orders WHERE id=?', [req.params.id]);
  await db.execute('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)', [order.consumer_id, 'تم قبول الطلب', 'تم قبول طلبك من المورد.']);
  return res.json({ message: 'Order accepted' });
});

router.put('/:id/reject', authenticate, authorize('supplier'), async (req, res) => {
  const [result] = await db.execute("UPDATE orders SET status='rejected' WHERE id=? AND supplier_id=? AND status='pending'", [req.params.id, req.user.id]);
  if (!result.affectedRows) return res.status(400).json({ message: 'Cannot reject order' });
  return res.json({ message: 'Order rejected' });
});

router.put('/:id/complete', authenticate, authorize('supplier'), async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[order]] = await conn.execute('SELECT * FROM orders WHERE id=? AND supplier_id=? AND status="accepted"', [req.params.id, req.user.id]);
    if (!order) {
      await conn.rollback();
      return res.status(400).json({ message: 'Cannot complete order' });
    }

    await conn.execute("UPDATE orders SET status='completed', completed_at=NOW() WHERE id=?", [req.params.id]);
    await conn.execute(
      'UPDATE suppliers SET available_quantity=GREATEST(available_quantity-?,0), is_available=IF(available_quantity-? <= 0,0,is_available) WHERE user_id=?',
      [order.quantity, order.quantity, req.user.id]
    );
    await conn.commit();
    return res.json({ message: 'Order completed' });
  } catch (e) {
    await conn.rollback();
    return res.status(500).json({ message: e.message });
  } finally {
    conn.release();
  }
});

router.put('/:id/cancel', authenticate, authorize('consumer'), async (req, res) => {
  const [result] = await db.execute("UPDATE orders SET status='rejected' WHERE id=? AND consumer_id=? AND status='pending'", [req.params.id, req.user.id]);
  if (!result.affectedRows) return res.status(400).json({ message: 'Cannot cancel order' });
  return res.json({ message: 'Order cancelled' });
});

module.exports = router;
