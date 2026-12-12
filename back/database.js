const fs = require('fs');
const path = require('path');

const databaseUrl = process.env.DATABASE_URL;

function toPostgresPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => '$' + (++index));
}

if (databaseUrl) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false
  });

  const initialize = pool.query(`
    CREATE TABLE IF NOT EXISTS items (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      category TEXT NOT NULL DEFAULT 'Personal',
      priority TEXT NOT NULL DEFAULT 'Medium',
      due_date TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `).then(async () => {
    const result = await pool.query('SELECT COUNT(*)::int AS count FROM items');
    if (result.rows[0].count === 0) {
      await pool.query(`
        INSERT INTO items (title, completed, category, priority, due_date)
        VALUES
          ('Build the frontend', TRUE, 'Work', 'High', NULL),
          ('Connect the API', TRUE, 'Work', 'High', NULL),
          ('Plan one small adventure', FALSE, 'Personal', 'Medium', NULL)
      `);
    }
  });

  module.exports = {
    kind: 'postgresql',
    initialize,
    all: async (sql, params = []) => {
      const result = await pool.query(toPostgresPlaceholders(sql), params);
      return result.rows;
    },
    get: async (sql, params = []) => {
      const result = await pool.query(toPostgresPlaceholders(sql), params);
      return result.rows[0];
    },
    run: async (sql, params = []) => {
      const result = await pool.query(toPostgresPlaceholders(sql), params);
      return {
        changes: result.rowCount,
        lastInsertRowid: result.rows[0]?.id
      };
    },
    close: () => pool.end()
  };
} else {
  const Database = require('better-sqlite3');
  const directory = path.join(__dirname, 'data');
  const databasePath = path.join(directory, 'deam.sqlite');

  fs.mkdirSync(directory, { recursive: true });

  const db = new Database(databasePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL DEFAULT 'Personal',
      priority TEXT NOT NULL DEFAULT 'Medium',
      due_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TRIGGER IF NOT EXISTS update_items_timestamp
    AFTER UPDATE ON items
    FOR EACH ROW
    BEGIN
      UPDATE items SET updated_at = datetime('now') WHERE id = OLD.id;
    END;
  `);

  const columns = db.prepare('PRAGMA table_info(items)').all().map(column => column.name);
  if (!columns.includes('category')) db.exec("ALTER TABLE items ADD COLUMN category TEXT NOT NULL DEFAULT 'Personal'");
  if (!columns.includes('priority')) db.exec("ALTER TABLE items ADD COLUMN priority TEXT NOT NULL DEFAULT 'Medium'");
  if (!columns.includes('due_date')) db.exec('ALTER TABLE items ADD COLUMN due_date TEXT');

  const itemCount = db.prepare('SELECT COUNT(*) AS count FROM items').get();
  if (itemCount.count === 0) {
    const insert = db.prepare(`
      INSERT INTO items (title, completed, category, priority, due_date)
      VALUES (?, ?, ?, ?, ?)
    `);
    const seed = db.transaction(() => {
      insert.run('Build the frontend', 1, 'Work', 'High', null);
      insert.run('Connect the API', 1, 'Work', 'High', null);
      insert.run('Plan one small adventure', 0, 'Personal', 'Medium', null);
    });
    seed();
  }

  module.exports = {
    kind: 'sqlite',
    initialize: Promise.resolve(),
    all: async (sql, params = []) => {
      const sqliteParams = params.map(value => typeof value === 'boolean' ? Number(value) : value);
      return db.prepare(sql).all(...sqliteParams);
    },
    get: async (sql, params = []) => {
      const sqliteParams = params.map(value => typeof value === 'boolean' ? Number(value) : value);
      return db.prepare(sql).get(...sqliteParams);
    },
    run: async (sql, params = []) => {
      const sqliteParams = params.map(value => typeof value === 'boolean' ? Number(value) : value);
      const result = db.prepare(sql).run(...sqliteParams);
      return { changes: result.changes, lastInsertRowid: result.lastInsertRowid };
    },
    close: () => db.close()
  };
}
