const path = require('path');
const express = require('express');
const db = require('./database');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'front')));

app.get('/', (request, response) => {
  response.sendFile(path.join(__dirname, '..', 'front', 'hei.html'));
});

app.get(['/inspiration', '/inspiration.html'], (request, response) => {
  response.sendFile(path.join(__dirname, '..', 'front', 'inspiration.html'));
});

app.get(['/challenges', '/challenges.html'], (request, response) => {
  response.sendFile(path.join(__dirname, '..', 'front', 'challenges.html'));
});

app.get(['/about', '/about.html'], (request, response) => {
  response.sendFile(path.join(__dirname, '..', 'front', 'about.html'));
});

const inspirations = [
  { text: 'You do not need to see the whole staircase. Take the next delightfully small step.', by: 'Probably a very tired wise person' },
  { text: 'Tiny progress is still progress. It counts even if it was wearing pajamas.', by: 'DEAM encouragement department' },
  { text: 'Be brave enough to begin badly. Excellence can meet you along the way.', by: 'The imaginary pep talk committee' },
  { text: 'Future you is already cheering. They would like snacks, though.', by: 'A fan with a calendar' }
];

const challenges = [
  'Send one genuinely nice message to someone.',
  'Finish a tiny task you have been avoiding for three days.',
  'Take a ten-minute walk without checking your phone.',
  'Learn one completely unnecessary but excellent fact.',
  'Make your workspace 20% more delightful.',
  'Drink a glass of water and call it adulting.'
];

app.get('/api/status', (request, response) => {
  response.json({
    name: 'DEAM',
    status: 'online',
    environment: process.env.NODE_ENV || 'development',
    database: 'sqlite'
  });
});

app.get('/api/stats', (request, response) => {
  const total = db.prepare('SELECT COUNT(*) AS value FROM items').get().value;
  const completed = db.prepare('SELECT COUNT(*) AS value FROM items WHERE completed = 1').get().value;
  const overdue = db.prepare(`
    SELECT COUNT(*) AS value FROM items
    WHERE completed = 0 AND due_date IS NOT NULL AND date(due_date) < date('now')
  `).get().value;

  const categories = db.prepare(`
    SELECT category, COUNT(*) AS count
    FROM items
    GROUP BY category
    ORDER BY count DESC, category ASC
  `).all();

  response.json({ total, completed, overdue, categories });
});

app.get('/api/items', (request, response) => {
  const search = String(request.query.search || '').trim();
  const category = String(request.query.category || '').trim();
  const status = String(request.query.status || 'all').trim();

  let sql = 'SELECT id, title, completed, category, priority, due_date, created_at, updated_at FROM items WHERE 1 = 1';
  const params = [];

  if (search) {
    sql += ' AND title LIKE ?';
    params.push('%' + search + '%');
  }
  if (category && category !== 'all') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (status === 'open') sql += ' AND completed = 0';
  if (status === 'completed') sql += ' AND completed = 1';

  sql += `
    ORDER BY
      CASE WHEN completed = 0 THEN 0 ELSE 1 END,
      CASE priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END,
      CASE WHEN due_date IS NULL THEN 1 ELSE 0 END,
      due_date ASC,
      id ASC
  `;

  const items = db.prepare(sql).all(...params);
  response.json(items.map(item => ({ ...item, completed: Boolean(item.completed) })));
});

app.post('/api/items', (request, response) => {
  const title = String(request.body.title || '').trim();
  const category = String(request.body.category || 'Personal').trim();
  const priority = ['Low', 'Medium', 'High'].includes(request.body.priority)
    ? request.body.priority
    : 'Medium';
  const dueDate = String(request.body.dueDate || '').trim() || null;

  if (!title) {
    return response.status(400).json({ error: 'A title is required.' });
  }

  const result = db.prepare(`
    INSERT INTO items (title, completed, category, priority, due_date)
    VALUES (?, 0, ?, ?, ?)
  `).run(title, category || 'Personal', priority, dueDate);

  const item = db.prepare(`
    SELECT id, title, completed, category, priority, due_date, created_at, updated_at
    FROM items WHERE id = ?
  `).get(result.lastInsertRowid);

  response.status(201).json({ ...item, completed: Boolean(item.completed) });
});

app.patch('/api/items/:id', (request, response) => {
  const id = Number(request.params.id);
  const existing = db.prepare('SELECT * FROM items WHERE id = ?').get(id);

  if (!existing) {
    return response.status(404).json({ error: 'Item not found.' });
  }

  if (typeof request.body.completed === 'boolean') {
    db.prepare('UPDATE items SET completed = ? WHERE id = ?')
      .run(request.body.completed ? 1 : 0, id);
  }

  if (typeof request.body.title === 'string' && request.body.title.trim()) {
    db.prepare('UPDATE items SET title = ? WHERE id = ?')
      .run(request.body.title.trim(), id);
  }

  if (typeof request.body.category === 'string' && request.body.category.trim()) {
    db.prepare('UPDATE items SET category = ? WHERE id = ?')
      .run(request.body.category.trim(), id);
  }

  if (['Low', 'Medium', 'High'].includes(request.body.priority)) {
    db.prepare('UPDATE items SET priority = ? WHERE id = ?')
      .run(request.body.priority, id);
  }

  if (Object.prototype.hasOwnProperty.call(request.body, 'dueDate')) {
    const dueDate = String(request.body.dueDate || '').trim() || null;
    db.prepare('UPDATE items SET due_date = ? WHERE id = ?').run(dueDate, id);
  }

  const item = db.prepare(`
    SELECT id, title, completed, category, priority, due_date, created_at, updated_at
    FROM items WHERE id = ?
  `).get(id);

  response.json({ ...item, completed: Boolean(item.completed) });
});

app.delete('/api/items/:id', (request, response) => {
  const id = Number(request.params.id);
  const result = db.prepare('DELETE FROM items WHERE id = ?').run(id);

  if (result.changes === 0) {
    return response.status(404).json({ error: 'Item not found.' });
  }

  response.status(204).send();
});

app.get('/api/inspiration', (request, response) => {
  const seed = Date.now();
  response.json(inspirations[seed % inspirations.length]);
});

app.get('/api/challenge', (request, response) => {
  const seed = Date.now();
  response.json({ challenge: challenges[seed % challenges.length] });
});

app.listen(port, () => {
  console.log(`DEAM is running at http://localhost:${port}`);
});
