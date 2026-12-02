import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import db from '../config/db.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(currentDir, 'migrations');

function statementsFrom(sql) {
  return sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
}

async function run() {
  const files = (await fs.readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
    const statements = statementsFrom(sql);

    for (const statement of statements) {
      await db.query(statement);
    }

    console.log(`Applied ${file} (${statements.length} statement(s))`);
  }

  await db.end();
  console.log('App migrations completed.');
}

run().catch(async (error) => {
  console.error('App migration failed:', error.message);
  await db.end();
  process.exitCode = 1;
});
