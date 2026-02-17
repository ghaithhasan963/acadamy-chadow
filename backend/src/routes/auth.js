const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const db = require('../config/db');
const upload = require('../middleware/upload');
const { parseRegions } = require('../utils/helpers');

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 });

router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

  const [users] = await db.execute('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
  if (!users.length) return res.status(401).json({ message: 'Invalid credentials' });

  const user = users[0];
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
  if (!user.is_active) return res.status(403).json({ message: 'Account suspended' });

  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });

  res.json({ token, user: { id: user.id, role: user.role, full_name: user.full_name } });
});

router.post('/register/consumer', authLimiter, async (req, res) => {
  const { full_name, email, phone, password, address, address_details } = req.body;
  if (!full_name || !email || !phone || !password || !address) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(password, 10);

    const [userResult] = await conn.execute(
      'INSERT INTO users (email, password_hash, role, full_name, phone) VALUES (?, ?, ?, ?, ?)',
      [email, hash, 'consumer', full_name, phone]
    );

    await conn.execute(
      'INSERT INTO consumers (user_id, address, address_details) VALUES (?, ?, ?)',
      [userResult.insertId, address, address_details || null]
    );

    await conn.commit();
    return res.status(201).json({ message: 'Consumer registered successfully' });
  } catch (error) {
    await conn.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already exists' });
    return res.status(500).json({ message: 'Server error', error: error.message });
  } finally {
    conn.release();
  }
});

router.post('/register/supplier', authLimiter, upload.single('truck_image'), async (req, res) => {
  const { full_name, email, phone, password, regions, tank_capacity, available_quantity, license_plate } = req.body;
  if (!full_name || !email || !phone || !password || !regions || !tank_capacity || !license_plate) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const hash = await bcrypt.hash(password, 10);

    const [userResult] = await conn.execute(
      'INSERT INTO users (email, password_hash, role, full_name, phone) VALUES (?, ?, ?, ?, ?)',
      [email, hash, 'supplier', full_name, phone]
    );

    await conn.execute(
      `INSERT INTO suppliers
       (user_id, regions, tank_capacity, available_quantity, truck_image, license_plate, is_available)
       VALUES (?, ?, ?, ?, ?, ?, ?)` ,
      [
        userResult.insertId,
        JSON.stringify(parseRegions(regions)),
        Number(tank_capacity),
        Number(available_quantity || tank_capacity),
        req.file ? req.file.filename : null,
        license_plate,
        1
      ]
    );

    await conn.commit();
    return res.status(201).json({ message: 'Supplier registered successfully' });
  } catch (error) {
    await conn.rollback();
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email already exists' });
    return res.status(500).json({ message: 'Server error', error: error.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
