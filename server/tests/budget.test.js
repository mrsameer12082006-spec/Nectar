import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import app from '../app.js';
import { getDatabase, closeDatabase } from '../config/database.js';

describe('Budget Endpoints & Service', () => {
  let server;
  let baseUrl;
  let token;

  before(async () => {
    getDatabase();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;

    const loginRes = await fetch(`${baseUrl}/api/auth/demo`, { method: 'POST' });
    const loginBody = await loginRes.json();
    token = loginBody.data.token;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    closeDatabase();
  });

  test('GET /api/budget returns budget settings for user', async () => {
    const res = await fetch(`${baseUrl}/api/budget`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(typeof body.data.monthlyLimit, 'number');
    assert.equal(typeof body.data.monthlyIncome, 'number');
    assert.ok(body.data.categoryLimits);
  });

  test('PUT /api/budget updates user budget ceilings', async () => {
    const res = await fetch(`${baseUrl}/api/budget`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        monthlyLimit: 75000,
        monthlyIncome: 95000,
        categoryLimits: {
          Housing: 32000,
          Groceries: 14000
        }
      })
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.monthlyLimit, 75000);
    assert.equal(body.data.monthlyIncome, 95000);
    assert.equal(body.data.categoryLimits.Housing, 32000);
  });

  test('GET /api/budget/recommendations returns calculated recommendations', async () => {
    const res = await fetch(`${baseUrl}/api/budget/recommendations`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
  });
});
