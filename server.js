require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Token tidak ada' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token tidak valid' });
  }
}

app.get('/api/profile', (req, res) => {
  res.json(db.prepare('SELECT * FROM profile WHERE id=1').get() || {});
});
app.get('/api/projects', (req, res) => {
  res.json(db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all());
});
app.get('/api/skills', (req, res) => {
  res.json(db.prepare('SELECT * FROM skills ORDER BY category, level DESC').all());
});
app.post('/api/messages', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message)
    return res.status(400).json({ error: 'Semua field wajib diisi' });
  db.prepare('INSERT INTO messages (name, email, message) VALUES (?,?,?)')
    .run(name, email, message);
  res.json({ success: true });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username=?').get(username);
  if (!user || !bcrypt.compareSync(password, user.password_hash))
    return res.status(401).json({ error: 'Username/password salah' });
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, username: user.username });
});

app.get('/api/admin/stats', auth, (req, res) => {
  res.json({
    projects: db.prepare('SELECT COUNT(*) c FROM projects').get().c,
    skills: db.prepare('SELECT COUNT(*) c FROM skills').get().c,
    messages: db.prepare('SELECT COUNT(*) c FROM messages').get().c,
    unread: db.prepare('SELECT COUNT(*) c FROM messages WHERE is_read=0').get().c,
  });
});

app.put('/api/admin/profile', auth, (req, res) => {
  const fields = ['name','tagline','bio','school','major','graduation','phone','email','instagram','github','linkedin','avatar'];
  const updates = fields.filter(f => req.body[f] !== undefined);
  if (!updates.length) return res.status(400).json({ error: 'Tidak ada data' });
  const sql = `UPDATE profile SET ${updates.map(f => `${f}=?`).join(', ')} WHERE id=1`;
  db.prepare(sql).run(...updates.map(f => req.body[f]));
  res.json({ success: true });
});

app.post('/api/admin/projects', auth, (req, res) => {
  const { title, description='', tech_stack='', image_url='', link='' } = req.body;
  if (!title) return res.status(400).json({ error: 'Judul wajib' });
  const info = db.prepare('INSERT INTO projects (title, description, tech_stack, image_url, link) VALUES (?,?,?,?,?)')
    .run(title, description, tech_stack, image_url, link);
  res.json({ id: info.lastInsertRowid });
});
app.put('/api/admin/projects/:id', auth, (req, res) => {
  const { title, description, tech_stack, image_url, link } = req.body;
  db.prepare('UPDATE projects SET title=?, description=?, tech_stack=?, image_url=?, link=? WHERE id=?')
    .run(title, description, tech_stack, image_url, link, req.params.id);
  res.json({ success: true });
});
app.delete('/api/admin/projects/:id', auth, (req, res) => {
  db.prepare('DELETE FROM projects WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

app.post('/api/admin/skills', auth, (req, res) => {
  const { name, level=50, category='Lainnya' } = req.body;
  if (!name) return res.status(400).json({ error: 'Nama wajib' });
  const info = db.prepare('INSERT INTO skills (name, level, category) VALUES (?,?,?)')
    .run(name, level, category);
  res.json({ id: info.lastInsertRowid });
});
app.delete('/api/admin/skills/:id', auth, (req, res) => {
  db.prepare('DELETE FROM skills WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

app.get('/api/admin/messages', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM messages ORDER BY created_at DESC').all());
});
app.put('/api/admin/messages/:id/read', auth, (req, res) => {
  db.prepare('UPDATE messages SET is_read=1 WHERE id=?').run(req.params.id);
  res.json({ success: true });
});
app.delete('/api/admin/messages/:id', auth, (req, res) => {
  db.prepare('DELETE FROM messages WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Server ready → http://localhost:${PORT}`);
  console.log(`🔐 Admin login → http://localhost:${PORT}/admin.html`);
  console.log(`   username: ${process.env.ADMIN_USERNAME || 'admin'} | password: ${process.env.ADMIN_PASSWORD || 'Noufal2026!'}\n`);
});
