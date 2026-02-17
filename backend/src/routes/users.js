const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');
const { parseRegions } = require('../utils/helpers');

const router = express.Router();

router.get('/me', authenticate, async (req, res) => {
  const [rows] = await db.execute('SELECT id, email, role, full_name, phone, is_active FROM users WHERE id=?', [req.user.id]);
  return res.json(rows[0]);
});

router.get('/suppliers', authenticate, async (req, res) => {
  const { region, available } = req.query;
  let query = `SELECT u.id, u.full_name, u.phone, s.regions, s.available_quantity, s.is_available, s.rating
               FROM suppliers s JOIN users u ON s.user_id=u.id WHERE u.is_active=1`;
  const params = [];

  if (available === '1') query += ' AND s.is_available=1';
  const [rows] = await db.execute(query, params);

  const filtered = region
    ? rows.filter((r) => parseRegions(r.regions).includes(region))
    : rows;

  return res.json(filtered.map((r) => ({ ...r, regions: parseRegions(r.regions) })));
});

router.get('/suppliers/:id', authenticate, async (req, res) => {
  const [rows] = await db.execute(
    `SELECT u.id, u.full_name, u.phone, s.regions, s.tank_capacity, s.available_quantity, s.is_available, s.rating
    FROM suppliers s JOIN users u ON s.user_id=u.id WHERE u.id=?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ message: 'Supplier not found' });
  return res.json({ ...rows[0], regions: parseRegions(rows[0].regions) });
});

router.put('/consumer/profile', authenticate, authorize('consumer'), async (req, res) => {
  const { full_name, phone, address, address_details, current_password, new_password } = req.body;
  if (full_name || phone) {
    await db.execute('UPDATE users SET full_name=COALESCE(?,full_name), phone=COALESCE(?,phone) WHERE id=?', [full_name, phone, req.user.id]);
  }
  if (address || address_details) {
    await db.execute('UPDATE consumers SET address=COALESCE(?,address), address_details=COALESCE(?,address_details) WHERE user_id=?', [address, address_details, req.user.id]);
  }
  if (current_password && new_password) {
    const [users] = await db.execute('SELECT password_hash FROM users WHERE id=?', [req.user.id]);
    const ok = await bcrypt.compare(current_password, users[0].password_hash);
    if (!ok) return res.status(400).json({ message: 'Wrong current password' });
    const hash = await bcrypt.hash(new_password, 10);
    await db.execute('UPDATE users SET password_hash=? WHERE id=?', [hash, req.user.id]);
  }
  return res.json({ message: 'Profile updated' });
});

router.put('/supplier/profile', authenticate, authorize('supplier'), async (req, res) => {
  const { full_name, phone, regions, tank_capacity, license_plate } = req.body;
  await db.execute('UPDATE users SET full_name=COALESCE(?,full_name), phone=COALESCE(?,phone) WHERE id=?', [full_name, phone, req.user.id]);
  await db.execute(
    'UPDATE suppliers SET regions=COALESCE(?,regions), tank_capacity=COALESCE(?,tank_capacity), license_plate=COALESCE(?,license_plate) WHERE user_id=?',
    [regions ? JSON.stringify(parseRegions(regions)) : null, tank_capacity, license_plate, req.user.id]
  );
  return res.json({ message: 'Supplier profile updated' });
});

router.put('/supplier/quantity', authenticate, authorize('supplier'), async (req, res) => {
  const { available_quantity } = req.body;
  await db.execute('UPDATE suppliers SET available_quantity=?, is_available=IF(? > 0, is_available, 0) WHERE user_id=?', [available_quantity, available_quantity, req.user.id]);
  return res.json({ message: 'Quantity updated' });
});

router.put('/supplier/toggle-availability', authenticate, authorize('supplier'), async (req, res) => {
  await db.execute('UPDATE suppliers SET is_available=NOT is_available WHERE user_id=?', [req.user.id]);
  return res.json({ message: 'Availability toggled' });
});

module.exports = router;
