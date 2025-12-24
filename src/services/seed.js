const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function ensureAdminFromEnv() {
  const username = process.env.SEED_ADMIN_USER;
  const password = process.env.SEED_ADMIN_PASS;
  if (!username || !password) return;
  const existing = await User.findOne({ username });
  if (existing) return;
  const hash = await bcrypt.hash(password, 10);
  await User.create({ username, passwordHash: hash, role: 'admin' });
  console.log(`Seeded admin user '${username}'`);
}

module.exports = { ensureAdminFromEnv };

