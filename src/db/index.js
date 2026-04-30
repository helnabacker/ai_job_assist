const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected error on idle client', err.message);
});

/**
 * Run a parameterized query against the pool.
 * @param {string} text   SQL string
 * @param {Array}  params Bound parameters
 */
const query = (text, params) => pool.query(text, params);

/**
 * Create tables if they don't exist yet.
 * Called once at server startup.
 */
const init = async () => {
  const createUserTable = `
    CREATE TABLE IF NOT EXISTS users (
      id         SERIAL PRIMARY KEY,
      email      TEXT UNIQUE NOT NULL,
      password   TEXT NOT NULL,
      name       TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  const createAppTable = `
    CREATE TABLE IF NOT EXISTS job_applications (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      company    TEXT NOT NULL,
      role       TEXT NOT NULL,
      status     TEXT NOT NULL DEFAULT 'applied',
      date       DATE NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  try {
    await pool.query(createUserTable);
    await pool.query(createAppTable);
    
    // Migration: ensure user_id column exists if table was already created
    try {
      await pool.query('ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE');
    } catch (e) {
      // Ignored if column exists or alternate error
    }

    console.log('🗄️  Database ready — Users & Applications tables OK');
  } catch (err) {
    console.error('[DB] Init error:', err.message);
    throw err;
  }
};

module.exports = { query, init, pool };
