
require('dotenv').config();

const bcrypt = require('bcryptjs');
const db = require('../config/db');

function askHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      return reject(new Error('Use an interactive PowerShell terminal.'));
    }

    process.stdout.write(prompt);
    let value = '';

    process.stdin.setEncoding('utf8');
    process.stdin.setRawMode(true);
    process.stdin.resume();

    function finish(error) {
      process.stdin.removeListener('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write('\n');

      if (error) reject(error);
      else resolve(value);
    }

    function onData(char) {
      for (const c of char) {
        if (c === '\u0003') {
          finish(new Error('Cancelled.'));
          return;
        }

        if (c === '\r' || c === '\n') {
          finish();
          return;
        }

        if (c === '\u007f' || c === '\b') {
          value = value.slice(0, -1);
        } else if (c >= ' ') {
          value += c;
          process.stdout.write('*');
        }
      }
    }

    process.stdin.on('data', onData);
  });
}

async function main() {
  const email = 'admin@form.com';

  const password = await askHidden('Enter NEW password: ');

  if (password.length < 12) {
    throw new Error('Use at least 12 characters.');
  }

  const confirmation = await askHidden('Confirm NEW password: ');

  if (password !== confirmation) {
    throw new Error('Passwords do not match.');
  }

  const hash = await bcrypt.hash(password, 12);
  const verified = await bcrypt.compare(password, hash);

  if (!verified || hash.length !== 60) {
    throw new Error('Generated password verification failed.');
  }

  const [result] = await db.execute(
    'UPDATE users SET password_hash = ? WHERE email = ?',
    [hash, email]
  );

  if (result.affectedRows !== 1) {
    throw new Error('Admin account was not updated.');
  }

  const [users] = await db.execute(
    'SELECT password_hash FROM users WHERE email = ?',
    [email]
  );

  const databaseVerification = await bcrypt.compare(
    password,
    users[0].password_hash
  );

  console.log('\nPassword reset completed.');
  console.log('Generated hash length:', hash.length);
  console.log('Database verification:', databaseVerification);
}

main()
  .catch(error => {
    console.error('\nReset failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
