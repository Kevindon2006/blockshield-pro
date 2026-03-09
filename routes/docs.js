// ── routes/docs.js ─────────────────────────────────
const express = require('express');
const { v4: uuid } = require('uuid');
const db      = require('../middleware/db');
const { verifyToken, adminOnly } = require('../middleware/auth.middleware');

const router  = express.Router();
const rh = n  => Array.from({length:n}, () => '0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
const rr = (a,b) => Math.floor(Math.random()*(b-a+1))+a;

// GET /api/docs  — all verified docs (any logged-in user)
router.get('/', verifyToken, (_req, res) => {
  res.json(db.read('documents.json'));
});

// GET /api/docs/pending  — admin only
router.get('/pending', adminOnly, (_req, res) => {
  res.json(db.read('pending.json'));
});

// POST /api/docs/submit
router.post('/submit', verifyToken, (req, res) => {
  try {
    const { hash, name, ftype, category, fileSize, algo } = req.body;
    if (!hash || !name) return res.status(400).json({ error: 'hash and name are required' });

    // Prevent duplicate
    if (db.read('documents.json').find(d => d.hash === hash))
      return res.status(409).json({ error: 'This file is already registered on the blockchain' });

    // Admin → register immediately; User → go to pending queue
    if (req.user.role === 'admin') {
      return _registerOnChain({ hash, name, ftype, category, fileSize, algo, userId: req.user.id }, req.user, res);
    }

    const item = {
      id: uuid(), hash, name,
      ftype: ftype || 'other',
      category: category || 'Other',
      fileSize: fileSize || 0,
      algo: algo || 'SHA-256',
      user: req.user.name,
      userId: req.user.id,
      ts: Date.now()
    };
    db.appendOne('pending.json', item);
    db.appendOne('activity.json', {
      id: uuid(),
      text: '📤 File submitted for review: ' + name + ' by ' + req.user.name,
      type: 'upload', ts: Date.now()
    });
    res.json({ status: 'pending', message: 'Submitted for admin review', id: item.id });
  } catch (err) {
    console.error('Submit error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/docs/verify
router.post('/verify', verifyToken, (req, res) => {
  const { hash } = req.body;
  if (!hash) return res.status(400).json({ error: 'hash is required' });

  const clean = hash.toLowerCase().trim();
  const match = db.read('documents.json').find(d => d.hash === clean);

  db.appendOne('activity.json', {
    id: uuid(),
    text: match
      ? '🔍 Verified ✅: ' + match.name + ' — by ' + req.user.name
      : '🔍 Verify failed ❌ — hash not found: ' + clean.slice(0, 16) + '…',
    type: 'verify', ts: Date.now()
  });

  res.json(match ? { verified: true, doc: match } : { verified: false });
});

// POST /api/docs/approve/:id  — admin only
router.post('/approve/:id', adminOnly, (req, res) => {
  const pending = db.read('pending.json');
  const item    = pending.find(p => p.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Pending item not found' });
  db.write('pending.json', pending.filter(p => p.id !== req.params.id));
  _registerOnChain(item, req.user, res);
});

// POST /api/docs/reject/:id  — admin only
router.post('/reject/:id', adminOnly, (req, res) => {
  const pending = db.read('pending.json');
  const item    = pending.find(p => p.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  db.write('pending.json', pending.filter(p => p.id !== req.params.id));
  db.appendOne('activity.json', {
    id: uuid(), text: '❌ Rejected: ' + item.name, type: 'admin', ts: Date.now()
  });
  res.json({ status: 'rejected' });
});

// ── Internal helper ─────────────────────────────────
function _registerOnChain(item, actor, res) {
  const docs     = db.read('documents.json');
  const prevHash = docs.length ? docs[docs.length - 1].txHash : rh(64);
  const blockNum = 7420000 + docs.length + rr(1, 50);
  const txHash   = rh(64);
  const doc = {
    id: uuid(), txHash, blockNum,
    hash:        item.hash,
    name:        item.name,
    ftype:       item.ftype || 'other',
    category:    item.category || 'Other',
    owner:       '0x' + rh(40),
    ts:          Date.now(),
    status:      'VERIFIED',
    prevHash,
    merkleRoot:  rh(64),
    nonce:       rr(100000, 999999),
    gasUsed:     rr(21000, 65000),
    fileSize:    item.fileSize || 0,
    registeredBy: actor ? actor.name : 'System'
  };
  db.appendOne('documents.json', doc);

  // Update user's doc count
  if (item.userId) {
    const users = db.read('users.json');
    const idx   = users.findIndex(u => u.id === item.userId);
    if (idx !== -1) { users[idx].docs = (users[idx].docs || 0) + 1; db.write('users.json', users); }
  }

  db.appendOne('activity.json', {
    id: uuid(),
    text: '✅ Registered on chain: ' + doc.name + ' (Block #' + blockNum + ')',
    type: 'blockchain', ts: Date.now()
  });
  res.json({ status: 'verified', doc });
}

module.exports = router;
