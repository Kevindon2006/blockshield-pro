// ═══════════════════════════════════════════════
//  BlockShield Pro — server.js
//  Run:  node server.js
//  Open: http://localhost:3000
// ═══════════════════════════════════════════════

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');
const bcrypt  = require('bcryptjs');

const app  = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');

// ── Middleware ─────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Routes ─────────────────────────────────────
app.use('/api/auth',  require('./routes/auth'));
app.use('/api/docs',  require('./routes/docs'));
app.use('/api/users', require('./routes/users'));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('*', (_req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
);

// ── Startup ────────────────────────────────────
async function start() {
  // 1. Create data/ folder
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    console.log('📁 Created data/ folder');
  }

  // 2. Create empty JSON files if missing
  ['documents.json', 'pending.json', 'activity.json'].forEach(f => {
    const fp = path.join(DATA_DIR, f);
    if (!fs.existsSync(fp)) {
      fs.writeFileSync(fp, '[]', 'utf8');
      console.log('✅ Created ' + f);
    }
  });

  // 3. Seed admin — generate fresh bcrypt hash on THIS machine
  const usersPath = path.join(DATA_DIR, 'users.json');
  const freshHash = await bcrypt.hash('testkevin123', 10);

  if (!fs.existsSync(usersPath)) {
    // First run — create admin
    console.log('🔐 Creating admin account...');
    fs.writeFileSync(usersPath, JSON.stringify([{
      id:       'admin-001',
      username: 'testkevin',
      name:     'Kevin Admin',
      email:    'admin@blockshield.io',
      password: freshHash,
      role:     'admin',
      docs:     0,
      joined:   Date.now(),
      active:   true
    }], null, 2), 'utf8');
    console.log('✅ Admin created  →  testkevin / testkevin123');
  } else {
    // Already exists — re-hash to guarantee it works
    let users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
    let admin  = users.find(u => u.username === 'testkevin');
    if (admin) {
      admin.password = freshHash;
      fs.writeFileSync(usersPath, JSON.stringify(users, null, 2), 'utf8');
      console.log('🔐 Admin password re-hashed  →  testkevin / testkevin123');
    } else {
      // Admin missing from file — re-add
      users.unshift({
        id: 'admin-001', username: 'testkevin', name: 'Kevin Admin',
        email: 'admin@blockshield.io', password: freshHash,
        role: 'admin', docs: 0, joined: Date.now(), active: true
      });
      fs.writeFileSync(usersPath, JSON.stringify(users, null, 2), 'utf8');
      console.log('✅ Admin re-added  →  testkevin / testkevin123');
    }
  }

  // 4. Start listening
  app.listen(PORT, '0.0.0.0', () => {
    console.log('');
    console.log('╔════════════════════════════════════════╗');
    console.log('║    BlockShield Pro   ✅   RUNNING      ║');
    console.log('║  http://localhost:' + PORT + '               ║');
    console.log('║                                        ║');
    console.log('║  Admin : testkevin                     ║');
    console.log('║  Pass  : testkevin123                  ║');
    console.log('╚════════════════════════════════════════╝');
    console.log('');
    console.log('📁 Data: ' + DATA_DIR);
    console.log('🔄 Ctrl+C to stop\n');
  });
}

start().catch(err => {
  console.error('❌ Startup error:', err.message);
  process.exit(1);
});
