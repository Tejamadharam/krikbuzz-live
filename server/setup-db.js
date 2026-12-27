const fs = require('fs');
const path = require('path');
const pool = require('./config/db');

async function setupDatabase() {
  try {
    const schemaPath = path.join(__dirname, 'config', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    await pool.query(schema);

    console.log('Database tables created successfully!');
    console.log('Krikbuzz Live database setup completed.');
  } catch (error) {
    console.error('Database setup failed:', error.message);
  } finally {
    await pool.end();
  }
}

setupDatabase();