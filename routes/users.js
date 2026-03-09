// ── routes/users.js ────────────────────────────────
const express = require('express');
const { v4: uuid } = require('uuid');
const db      = require('../middleware/db');
const { adminOnly } = require('../middleware/auth.middleware');

const router = express.Router();

// GET /api/users  — admin only
router.get('/', adminOnly, (_req, res) => {
  const users = db.read('users.json').map(({ password, ...u }) => u);
  res.json(users);
});

// GET /api/users/activity  — admin only
router.get('/activity', adminOnly, (_req, res) => {
  const log = db.read('activity.json').slice().reverse().slice(0, 50);
  res.json(log);
});

// POST /api/users/:id/promote  — admin only
router.post('/:id/promote', adminOnly, (req, res) => {
  const users = db.read('users.json');
  const idx   = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  users[idx].role = 'admin';
  db.write('users.json', users);
  db.appendOne('activity.json', {
    id: uuid(), text: '👑 Promoted to admin: ' + users[idx].name, type: 'admin', ts: Date.now()
  });
  const { password, ...safe } = users[idx];
  res.json(safe);
});

// DELETE /api/users/:id  — admin only
router.delete('/:id', adminOnly, (req, res) => {
  if (req.params.id === 'admin-001')
    return res.status(400).json({ error: 'Cannot remove the root admin' });
  const users = db.read('users.json');
  const user  = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  db.write('users.json', users.filter(u => u.id !== req.params.id));
  db.appendOne('activity.json', {
    id: uuid(), text: '🗑 User removed: ' + user.name, type: 'admin', ts: Date.now()
  });
  res.json({ status: 'removed' });
});

// PUT /api/users/settings  — admin only
router.put('/settings', adminOnly, (_req, res) => {
  db.appendOne('activity.json', {
    id: uuid(), text: '⚙ Admin updated system settings', type: 'admin', ts: Date.now()
  });
  res.json({ status: 'saved' });
});

module.exports = router;
