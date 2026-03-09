// ── routes/auth.js ─────────────────────────────────
const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { v4: uuid } = require('uuid');
const db      = require('../middleware/db');
const { verifyToken, JWT_SECRET } = require('../middleware/auth.middleware');

const router = express.Router();

// ── POST /api/auth/register ────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { username, name, email, password } = req.body;
    if (!username || !name || !email || !password)
      return res.status(400).json({ error: 'All fields are required' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const users = db.read('users.json');
    if (users.find(u => u.username.toLowerCase() === username.toLowerCase()))
      return res.status(400).json({ error: 'Username already taken' });
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase()))
      return res.status(400).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const newUser = {
      id: uuid(), username, name, email,
      password: hashed, role: 'user',
      docs: 0, joined: Date.now(), active: true
    };
    db.appendOne('users.json', newUser);
    db.appendOne('activity.json', {
      id: uuid(),
      text: '🆕 New user registered: ' + name + ' (' + username + ')',
      type: 'system', ts: Date.now()
    });

    const token = jwt.sign(
      { id: newUser.id, username, name, email, role: 'user' },
      JWT_SECRET, { expiresIn: '7d' }
    );
    res.json({ token, user: { id: newUser.id, username, name, email, role: 'user', joined: newUser.joined } });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// ── POST /api/auth/login ───────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'Username and password required' });

    const users = db.read('users.json');
    const user  = users.find(u =>
      u.username.toLowerCase() === username.toLowerCase() ||
      u.email.toLowerCase() === username.toLowerCase()
    );
    if (!user)
      return res.status(401).json({ error: 'Invalid username or password' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok)
      return res.status(401).json({ error: 'Invalid username or password' });

    db.appendOne('activity.json', {
      id: uuid(),
      text: '🔐 Logged in: ' + user.name + ' (' + user.username + ')',
      type: user.role, ts: Date.now()
    });

    const token = jwt.sign(
      { id: user.id, username: user.username, name: user.name, email: user.email, role: user.role },
      JWT_SECRET, { expiresIn: '7d' }
    );
    res.json({
      token,
      user: { id: user.id, username: user.username, name: user.name, email: user.email, role: user.role, joined: user.joined }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// ── GET /api/auth/me ───────────────────────────────
router.get('/me', verifyToken, (req, res) => {
  const user = db.findOne('users.json', u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password, ...safe } = user;
  res.json(safe);
});

module.exports = router;
