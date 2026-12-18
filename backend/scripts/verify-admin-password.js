
require('dotenv').config();

const bcrypt = require('bcryptjs');
const db = require('../config/db');

function askHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || !process.stdin.setRawMode) {
      reject(new Error('Please run this from an interactive PowerShell terminal.'));
      return;
    }

    process.stdout.write(prompt);

    let password = '';

    process.stdin.setRawMode(true);
    process.stdin.setEncoding('utf8');
    process.stdin.resume();

    function onData(char) {
      if (char === '\u0003') {
        process.stdin.removeListener('data', onData);
        process.stdin.setRawMode(false);
        process.stdin.pause();
        reject(new Error('Cancelled.'));
        return;
      }

      if (char === '\r' || char === '\n') {
        process.stdin.removeListener('data', onData);
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdout.write('\n');
        resolve(password);
        return;
      }

      if (char === '\u007f' || char === '\b') {
        password = password.slice(0, -1);
        return;
      }

      if (char >= ' ') {
        password += char;
        process.stdout.write('*');
      }
    }

    process.stdin.on('data', onData);
  });
}

async function main() {
  const password = await askHidden('Enter admin password: ');

  const [users] = await db.execute(
    `SELECT password_hash, is_active
     FROM users
     WHERE email = ?
     LIMIT 1`,
    ['admin@form.com']
  );

  if (!users.length) {
    console.log('Admin account not found.');
    return;
  }

  const user = users[0];

  console.log('Account active:', Boolean(user.is_active));
  console.log('Hash length:', user.password_hash.length);

  const matches = await bcrypt.compare(password, user.password_hash);

  console.log('Password matches database:', matches);
}

main()
  .catch(error => console.error('Verification error:', error.message))
  .finally(() => db.end());
