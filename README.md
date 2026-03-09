# 🛡 BlockShield Pro — Copy-Paste Guide

## PROJECT STRUCTURE
```
blockshield/
├── server.js                  ← START HERE (main server)
├── package.json               ← dependency list
├── routes/
│   ├── auth.js                ← login/register API
│   ├── docs.js                ← upload/verify/approve API  
│   └── users.js               ← user management API
├── middleware/
│   ├── db.js                  ← reads/writes JSON files
│   └── auth.middleware.js     ← JWT token check
├── data/                      ← AUTO-CREATED on first run
│   ├── users.json             ← all users saved here
│   ├── documents.json         ← all verified docs saved here
│   ├── pending.json           ← pending approval queue
│   └── activity.json          ← full audit log
└── public/
    └── index.html             ← full frontend UI
```

---

## HOW TO COPY-PASTE INTO VS CODE

### Step 1 — Create folder structure

Open any folder on your PC.
Create this folder structure EXACTLY:
```
blockshield/
  routes/
  middleware/
  public/
```

### Step 2 — Create each file

Open VS Code → File → Open Folder → select blockshield/

Create these files one by one (right-click folder → New File):

1. `blockshield/package.json`
2. `blockshield/server.js`
3. `blockshield/middleware/db.js`
4. `blockshield/middleware/auth.middleware.js`
5. `blockshield/routes/auth.js`
6. `blockshield/routes/docs.js`
7. `blockshield/routes/users.js`
8. `blockshield/public/index.html`

For each file: open it in VS Code, select all (Ctrl+A), paste the code (Ctrl+V), save (Ctrl+S).

### Step 3 — Install & Run

Open Terminal in VS Code (Ctrl+`)

```bash
# Install Node.js first from https://nodejs.org (LTS version)

# Then in terminal:
npm install
node server.js
```

### Step 4 — Open in browser

```
http://localhost:3000
```

---

## LOGIN CREDENTIALS

| Account | Username | Password |
|---------|----------|----------|
| Admin   | testkevin | testkevin123 |
| New user | register via UI | your choice |

---

## DATA STORAGE

All data saves to `blockshield/data/` folder automatically:
- `users.json` — every registered user
- `documents.json` — all blockchain-registered files
- `pending.json` — files waiting admin approval
- `activity.json` — every login, upload, verify

**Data persists** — restart server anytime, data stays.

---

## SHARING WITH OTHERS

### Same WiFi (LAN):
```bash
# Find your IP: 
ipconfig       # Windows
ifconfig       # Mac/Linux

# Share: http://YOUR_IP:3000
```

### Internet (ngrok):
```bash
# Install: https://ngrok.com
ngrok http 3000
# Copy the https URL and share
```

---

## HOW IT WORKS — FLOW

```
NORMAL USER LOGIN:
  Login → See Home + Verify + Ledger tabs only
  Upload tab = HIDDEN
  Drop file on Verify → SHA-256 computed → check blockchain → result

ADMIN LOGIN:
  Login → See ALL tabs including Upload + Admin
  Upload file → hash → register directly on blockchain
  Admin panel → approve/reject user submissions
  User management → promote/remove users
```

---

## TROUBLESHOOTING

| Problem | Fix |
|---------|-----|
| `Cannot find module` | Run `npm install` |
| Login fails | Make sure server is running (`node server.js`) |
| Data not saving | Check `data/` folder permissions |
| Port in use | Change PORT in server.js line 9 |
| White screen | Open browser console (F12) → check errors |
