import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDatabase, DEFAULT_BUDGET_DATA } from '../config/database.js';
import { config } from '../config/env.js';

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export const authService = {
  register({ name, email, password, income, avatar }) {
    const db = getDatabase();
    const cleanEmail = email.trim().toLowerCase();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      const err = new Error('An account with this email address already exists.');
      err.statusCode = 409;
      throw err;
    }

    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);
    const userAvatar = avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, avatar, currency)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(userId, name.trim(), cleanEmail, passwordHash, userAvatar, 'INR');

    // Create user budget
    const numIncome = parseFloat(income);
    const monthlyIncome = (!isNaN(numIncome) && numIncome > 0) ? numIncome : DEFAULT_BUDGET_DATA.monthlyIncome;
    const monthlyLimit = Math.round(monthlyIncome * 0.75); // 75% spending cap recommendation

    // Scale category limits proportionally if income provided
    const ratio = monthlyLimit / DEFAULT_BUDGET_DATA.monthlyLimit;
    const scaledCategoryLimits = {};
    for (const [cat, limit] of Object.entries(DEFAULT_BUDGET_DATA.categoryLimits)) {
      scaledCategoryLimits[cat] = Math.round(limit * ratio);
    }

    const insertBudget = db.prepare(`
      INSERT INTO budgets (user_id, monthly_limit, monthly_income, category_limits)
      VALUES (?, ?, ?, ?)
    `);

    insertBudget.run(
      userId,
      monthlyLimit,
      monthlyIncome,
      JSON.stringify(scaledCategoryLimits)
    );

    const user = {
      id: userId,
      name: name.trim(),
      email: cleanEmail,
      avatar: userAvatar,
      currency: 'INR'
    };

    const token = generateToken(user);
    return { user, token };
  },

  login({ email, password }) {
    const db = getDatabase();
    const cleanEmail = email.trim().toLowerCase();

    const userRecord = db.prepare(`
      SELECT id, name, email, password_hash, avatar, currency
      FROM users WHERE email = ?
    `).get(cleanEmail);

    if (!userRecord) {
      const err = new Error('Invalid email or password.');
      err.statusCode = 401;
      throw err;
    }

    const isValid = bcrypt.compareSync(password, userRecord.password_hash);
    if (!isValid) {
      const err = new Error('Invalid email or password.');
      err.statusCode = 401;
      throw err;
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      avatar: userRecord.avatar,
      currency: userRecord.currency
    };

    const token = generateToken(user);
    return { user, token };
  },

  demoLogin() {
    const db = getDatabase();
    let demoUser = db.prepare('SELECT id, name, email, avatar, currency FROM users WHERE email = ?').get('alex@nectar.com');

    if (!demoUser) {
      // Re-seed demo
      const demoId = 'usr_demo_alex';
      const salt = bcrypt.genSaltSync(10);
      const hash = bcrypt.hashSync('mindful123', salt);
      db.prepare(`
        INSERT INTO users (id, name, email, password_hash, avatar, currency)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(demoId, 'Alex Morgan', 'alex@nectar.com', hash, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', 'INR');
      demoUser = {
        id: demoId,
        name: 'Alex Morgan',
        email: 'alex@nectar.com',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        currency: 'INR'
      };
    }

    const token = generateToken(demoUser);
    return { user: demoUser, token };
  },

  getProfile(userId) {
    const db = getDatabase();
    const user = db.prepare('SELECT id, name, email, avatar, currency, created_at FROM users WHERE id = ?').get(userId);
    if (!user) {
      const err = new Error('User not found.');
      err.statusCode = 404;
      throw err;
    }
    return user;
  },

  updateProfile(userId, { name, avatar, currency }) {
    const db = getDatabase();
    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!current) {
      const err = new Error('User not found.');
      err.statusCode = 404;
      throw err;
    }

    const updatedName = name?.trim() || current.name;
    const updatedAvatar = avatar || current.avatar;
    const updatedCurrency = currency || current.currency;

    db.prepare(`
      UPDATE users
      SET name = ?, avatar = ?, currency = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(updatedName, updatedAvatar, updatedCurrency, userId);

    return {
      id: userId,
      name: updatedName,
      email: current.email,
      avatar: updatedAvatar,
      currency: updatedCurrency
    };
  }
};
