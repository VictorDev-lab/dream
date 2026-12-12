const path = require('path');
const express = require('express');
const db = require('./database');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'front')));

app.use((request, response, next) => {
  if (request.path.endsWith('.html') || request.path === '/' || request.path.startsWith('/api/')) {
    response.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  }
  next();
});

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
  { text: 'Tiny progress is still progress. It counts even if it was wearing pajamas.', by: 'Dream encouragement department' },
  { text: 'Be brave enough to begin badly. Excellence can meet you along the way.', by: 'The imaginary pep talk committee' },
  { text: 'Future you is already cheering. They would like snacks, though.', by: 'A fan with a calendar' }
];

const challenges = [
  { challenge: 'Complete 100 push-ups in a way that feels safe and realistic for your body.', category: 'Strength', icon: '⚡' },
  { challenge: 'Be a good friend: send someone a genuine thank-you message.', category: 'Connection', icon: '♥' },
  { challenge: 'Take a ten-minute walk with no phone and no destination.', category: 'Wellness', icon: '◌' },
  { challenge: 'Finish the tiny task you have avoided for three days.', category: 'Momentum', icon: '↗' },
  { challenge: 'Learn one completely unnecessary but excellent fact.', category: 'Curiosity', icon: '✦' },
  { challenge: 'Make your workspace 20% more delightful.', category: 'Creative', icon: '◇' },
  { challenge: 'Drink a glass of water and take three slow breaths.', category: 'Wellness', icon: '◌' },
  { challenge: 'Do five minutes of stretching before returning to your day.', category: 'Strength', icon: '⚡' },
  { challenge: 'Compliment a friend, family member, or colleague on something specific.', category: 'Connection', icon: '♥' },
  { challenge: 'Clear one surface of clutter and leave it clear.', category: 'Momentum', icon: '↗' },
  { challenge: 'Read a single page of a book you have wanted to explore.', category: 'Curiosity', icon: '✦' },
  { challenge: 'Create something small—sketch, list, photo, song, or sentence.', category: 'Creative', icon: '◇' }
];

app.get('/api/status', async (request, response) => {
  try {
    await db.initialize;
    response.json({
      name: 'Dream',
      status: 'online',
      environment: process.env.NODE_ENV || 'development',
      database: db.kind
    });
  } catch (error) {
    console.error(error);
    response.status(500).json({ error: 'Database unavailable.', database: db.kind });
  }
});

app.get('/api/stats', async (request, response) => {
  try {
    const total = await db.get('SELECT COUNT(*) AS value FROM items');
    const completed = await db.get('SELECT COUNT(*) AS value FROM items WHERE completed = ?', [true]);
    const overdueSql = db.kind === 'postgresql'
      ? "SELECT COUNT(*) AS value FROM items WHERE completed = FALSE AND due_date IS NOT NULL AND due_date::date < CURRENT_DATE"
      : "SELECT COUNT(*) AS value FROM items WHERE completed = 0 AND due_date IS NOT NULL AND date(due_date) < date('now')";
    const overdue = await db.get(overdueSql);
    const categories = await db.all(`
      SELECT category, COUNT(*) AS count
      FROM items
      GROUP BY category
      ORDER BY count DESC, category ASC
    `);

    response.json({
      total: Number(total.value),
      completed: Number(completed.value),
      overdue: Number(overdue.value),
      categories
    });
  } catch (error) {
    response.status(500).json({ error: 'Could not load statistics.' });
  }
});

app.get('/api/items', async (request, response) => {
  try {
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
    if (status === 'open') {
      sql += ' AND completed = ?';
      params.push(false);
    }
    if (status === 'completed') {
      sql += ' AND completed = ?';
      params.push(true);
    }

    sql += `
      ORDER BY
        CASE WHEN completed = ? THEN 0 ELSE 1 END,
        CASE priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END,
        CASE WHEN due_date IS NULL THEN 1 ELSE 0 END,
        due_date ASC,
        id ASC
    `;
    params.push(false);

    const items = await db.all(sql, params);
    response.json(items.map(item => ({ ...item, completed: Boolean(item.completed) })));
  } catch (error) {
    console.error(error);
    response.status(500).json({ error: 'Could not load tasks.' });
  }
});

app.post('/api/items', async (request, response) => {
  try {
    const title = String(request.body.title || '').trim();
    const category = String(request.body.category || 'Personal').trim();
    const priority = ['Low', 'Medium', 'High'].includes(request.body.priority)
      ? request.body.priority
      : 'Medium';
    const dueDate = String(request.body.dueDate || '').trim() || null;

    if (!title) return response.status(400).json({ error: 'A title is required.' });

    const result = await db.run(`
      INSERT INTO items (title, completed, category, priority, due_date)
      VALUES (?, ?, ?, ?, ?) RETURNING id
    `, [title, false, category || 'Personal', priority, dueDate]);

    const item = await db.get(`
      SELECT id, title, completed, category, priority, due_date, created_at, updated_at
      FROM items WHERE id = ?
    `, [result.lastInsertRowid]);

    response.status(201).json({ ...item, completed: Boolean(item.completed) });
  } catch (error) {
    console.error(error);
    response.status(500).json({ error: 'Could not create task.' });
  }
});

app.patch('/api/items/:id', async (request, response) => {
  try {
    const id = Number(request.params.id);
    const existing = await db.get('SELECT * FROM items WHERE id = ?', [id]);

    if (!existing) return response.status(404).json({ error: 'Item not found.' });

    if (typeof request.body.completed === 'boolean') {
      await db.run('UPDATE items SET completed = ? WHERE id = ?', [request.body.completed, id]);
    }
    if (typeof request.body.title === 'string' && request.body.title.trim()) {
      await db.run('UPDATE items SET title = ? WHERE id = ?', [request.body.title.trim(), id]);
    }
    if (typeof request.body.category === 'string' && request.body.category.trim()) {
      await db.run('UPDATE items SET category = ? WHERE id = ?', [request.body.category.trim(), id]);
    }
    if (['Low', 'Medium', 'High'].includes(request.body.priority)) {
      await db.run('UPDATE items SET priority = ? WHERE id = ?', [request.body.priority, id]);
    }
    if (Object.prototype.hasOwnProperty.call(request.body, 'dueDate')) {
      const dueDate = String(request.body.dueDate || '').trim() || null;
      await db.run('UPDATE items SET due_date = ? WHERE id = ?', [dueDate, id]);
    }

    const item = await db.get(`
      SELECT id, title, completed, category, priority, due_date, created_at, updated_at
      FROM items WHERE id = ?
    `, [id]);

    response.json({ ...item, completed: Boolean(item.completed) });
  } catch (error) {
    console.error(error);
    response.status(500).json({ error: 'Could not update task.' });
  }
});

app.delete('/api/items/:id', async (request, response) => {
  try {
    const id = Number(request.params.id);
    const result = await db.run('DELETE FROM items WHERE id = ?', [id]);

    if (result.changes === 0) return response.status(404).json({ error: 'Item not found.' });
    response.status(204).send();
  } catch (error) {
    response.status(500).json({ error: 'Could not delete task.' });
  }
});

app.get('/api/inspiration', (request, response) => {
  const seed = Date.now();
  response.json(inspirations[seed % inspirations.length]);
});

app.get('/api/challenge', (request, response) => {
  const category = String(request.query.category || '').trim();
  const pool = category
    ? challenges.filter(item => item.category.toLowerCase() === category.toLowerCase())
    : challenges;

  const today = new Date();
  const dayNumber = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
  const seed = request.query.random === 'true'
    ? dayNumber + Math.floor(Math.random() * 1000)
    : dayNumber;
  const selected = pool[seed % pool.length] || challenges[0];

  response.json(selected);
});

db.initialize
  .then(() => {
    app.listen(port, () => {
      console.log(`Dream is running at http://localhost:${port}`);
      console.log(`Database: ${db.kind}`);
    });
  })
  .catch(error => {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  });
