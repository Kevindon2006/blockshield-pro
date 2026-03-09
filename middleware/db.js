// ── middleware/db.js — JSON file database ──────────
const fs   = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

function read(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
  } catch (e) {
    return [];
  }
}

function write(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2), 'utf8');
}

function appendOne(file, item) {
  const arr = read(file);
  arr.push(item);
  write(file, arr);
}

function updateOne(file, id, updates) {
  const arr = read(file);
  const idx = arr.findIndex(x => x.id === id);
  if (idx === -1) return null;
  arr[idx] = { ...arr[idx], ...updates };
  write(file, arr);
  return arr[idx];
}

function removeOne(file, id) {
  const arr  = read(file);
  const next = arr.filter(x => x.id !== id);
  write(file, next);
  return next.length < arr.length;
}

function findOne(file, predicate) {
  return read(file).find(predicate) || null;
}

module.exports = { read, write, appendOne, updateOne, removeOne, findOne };
