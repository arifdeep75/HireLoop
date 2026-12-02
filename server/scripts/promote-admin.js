
import db from '../config/db.js';

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error('Usage: npm run admin:promote -- <email>');
  process.exit(1);
}

try {
  const [result] = await db.query(
    "update `user` set role = 'admin' where email = ?",
    [email]
  );

  if (result.affectedRows === 0) {
    console.error(`No user found with email: ${email}`);
    process.exitCode = 1;
  } else {
    console.log(`Promoted ${email} to admin.`);
  }
} catch (error) {
  console.error('Could not promote user:', error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
