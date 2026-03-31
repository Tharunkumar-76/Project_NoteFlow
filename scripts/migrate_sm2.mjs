/**
 * Safe migration script: adds SM-2 columns to revision_topics.
 * Uses the project's existing DB connection. Run with: node scripts/migrate_sm2.mjs
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL not set');
    process.exit(1);
  }

  const url = new URL(connectionString.replace(/^"(.*)"$/, '$1'));
  const connection = await mysql.createConnection({
    host: url.hostname,
    port: parseInt(url.port || '3306', 10),
    user: url.username,
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
  });

  console.log('Connected to database:', url.pathname.slice(1));

  const [rows] = await connection.execute(
    `
      SELECT COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'revision_topics'
        AND COLUMN_NAME IN ('ease_factor', 'interval_days')
    `,
    [url.pathname.slice(1)]
  );

  const existing = rows.map((row) => row.COLUMN_NAME);
  console.log('Existing SM-2 columns:', existing.length ? existing.join(', ') : 'none');

  if (!existing.includes('ease_factor')) {
    await connection.execute(
      'ALTER TABLE revision_topics ADD COLUMN ease_factor FLOAT NOT NULL DEFAULT 2.5'
    );
    console.log('Added ease_factor column');
  } else {
    console.log('ease_factor already exists, skipping');
  }

  if (!existing.includes('interval_days')) {
    await connection.execute(
      'ALTER TABLE revision_topics ADD COLUMN interval_days INT NOT NULL DEFAULT 1'
    );
    console.log('Added interval_days column');
  } else {
    console.log('interval_days already exists, skipping');
  }

  await connection.end();
  console.log('\nSM-2 migration complete. All existing rows get safe defaults (ease_factor=2.5, interval_days=1).');
}

main().catch((error) => {
  console.error('Migration failed:', error.message);
  process.exit(1);
});
