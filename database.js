const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'portfolio.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT, tagline TEXT, bio TEXT, school TEXT, major TEXT,
  graduation TEXT, phone TEXT, email TEXT, instagram TEXT,
  github TEXT, linkedin TEXT, avatar TEXT
);
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL, description TEXT, tech_stack TEXT,
  image_url TEXT, link TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, level INTEGER, category TEXT
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL,
  is_read INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`);

const adminUsername = process.env.ADMIN_USERNAME || 'admin';
const adminPassword = process.env.ADMIN_PASSWORD || 'Noufal2026!';

db.prepare('DELETE FROM users WHERE username = ?').run(adminUsername);
db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
  .run(adminUsername, bcrypt.hashSync(adminPassword, 10));

const profileSeed = {
  name: 'Noufal Rizqi Raditya',
  tagline: 'Full Stack Developer & UI/UX Enthusiast',
  bio: 'Saya adalah siswa SMKN 2 Klaten jurusan PPLG yang passionate dalam membangun aplikasi web modern.',
  school: 'SMKN 2 Klaten',
  major: 'PPLG',
  graduation: '2029/2030',
  phone: '+62 812-0000-0000',
  email: 'noufal2433553@gmail.com',
  instagram: 'https://www.instagram.com/sinoppppaalll/',
  github: 'https://github.com/yobroo0810-play',
  linkedin: 'https://linkedin.com/in/noufalrzq',
  avatar: ''
};

db.prepare(`
INSERT INTO profile (id, name, tagline, bio, school, major, graduation, phone, email, instagram, github, linkedin, avatar)
VALUES (1, @name, @tagline, @bio, @school, @major, @graduation, @phone, @email, @instagram, @github, @linkedin, @avatar)
ON CONFLICT(id) DO UPDATE SET
  instagram = excluded.instagram,
  email = excluded.email,
  github = excluded.github
`).run(profileSeed);

if (db.prepare('SELECT COUNT(*) c FROM skills').get().c === 0) {
  const ins = db.prepare('INSERT INTO skills (name, level, category) VALUES (?,?,?)');
  [['HTML5',95,'Frontend'],['CSS3',92,'Frontend'],['JavaScript',90,'Frontend'],
   ['React',85,'Frontend'],['Tailwind CSS',88,'Frontend'],
   ['Node.js',87,'Backend'],['Express',85,'Backend'],['MySQL',82,'Backend'],
   ['MongoDB',78,'Backend'],['Git',88,'Tools'],['Figma',80,'Design']]
    .forEach(s => ins.run(...s));
}

if (db.prepare('SELECT COUNT(*) c FROM projects').get().c === 0) {
  const ins = db.prepare('INSERT INTO projects (title, description, tech_stack, image_url, link) VALUES (?,?,?,?,?)');
  ins.run('Sistem Kasir Modern', 'Aplikasi POS dengan dashboard realtime dan laporan penjualan.', 'React, Node.js, MySQL', '', '');
  ins.run('E-Learning Platform', 'Platform pembelajaran online dengan quiz dan progress tracking.', 'Next.js, Express, MongoDB', '', '');
  ins.run('Portfolio Website', 'Website portfolio pribadi dengan admin panel dan database SQLite.', 'HTML, CSS, JS, Express, SQLite', '', '');
}

module.exports = db;
