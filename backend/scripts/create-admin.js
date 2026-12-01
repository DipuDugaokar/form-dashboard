
require('dotenv').config();

const readline = require('readline');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');
const db = require('../config/db');

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;

    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      reject(new Error('Please run this script in an interactive terminal.'));
      return;
    }

    process.stdout.write(question);

    let password = '';

    input.setRawMode(true);
    input.resume();
    input.setEncoding('utf8');

    function onData(char) {
      if (char === '\u0003') {
        input.setRawMode(false);
        input.pause();
        input.removeListener('data', onData);
        reject(new Error('Cancelled.'));
        return;
      }

      if (char === '\r' || char === '\n') {
        input.setRawMode(false);
        input.pause();
        input.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(password);
        return;
      }

      if (char === '\u007f' || char === '\b') {
        password = password.slice(0, -1);
        return;
      }

      password += char;
    }

    input.on('data', onData);
  });
}

async function createAdmin() {
  try {
    const displayName = await ask('Admin display name: ');
    const email = (await ask('Admin email: ')).toLowerCase();

    const password = await askHidden('Admin password (minimum 12 characters): ');

    if (!displayName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Please enter a valid display name and email.');
    }

    if (password.length < 12) {
      throw new Error('Password must contain at least 12 characters.');
    }

    const [existing] = await db.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (existing.length > 0) {
      throw new Error('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const id = randomUUID();

    await db.execute(
      `INSERT INTO users
       (id, display_name, email, password_hash, role)
       VALUES (?, ?, ?, ?, 'Admin')`,
      [id, displayName, email, passwordHash]
    );

    console.log('\nAdmin account created successfully.');
    console.log(`Admin email: ${email}`);
    console.log('Role: Admin');
  } catch (error) {
    console.error('\nUnable to create Admin:', error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

createAdmin();
