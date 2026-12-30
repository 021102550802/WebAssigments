const fs = require('fs');
const path = require('path');
const { pool, closePool } = require('./pool');

async function run() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
  await pool.query(schema);
  await pool.query(seed);
  console.log('Database setup complete.');
}

run()
  .catch((err) => {
    console.error('Setup failed:', err);
    process.exitCode = 1;
  })
  .finally(closePool);