import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import app from '../app.js';
import { getDatabase, closeDatabase } from '../config/database.js';

describe('Analytics Endpoints & Service', () => {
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

  test('GET /api/analytics/summary returns complete executive dashboard metrics', async () => {
    const res = await fetch(`${baseUrl}/api/analytics/summary`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(typeof body.data.totalSpending, 'number');
    assert.equal(typeof body.data.needsTotal, 'number');
    assert.equal(typeof body.data.wantsTotal, 'number');
    assert.equal(typeof body.data.savingsTotal, 'number');
    assert.ok(body.data.equilibrium);
    assert.ok(body.data.equilibrium.needs);
    assert.ok(body.data.equilibrium.wants);
    assert.ok(body.data.equilibrium.savings);
    assert.ok(Array.isArray(body.data.insights));
    assert.ok(body.data.insights.length > 0);
  });

  test('GET /api/analytics/category-distribution returns categories with colors', async () => {
    const res = await fetch(`${baseUrl}/api/analytics/category-distribution`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length > 0);
    assert.ok(body.data[0].color, 'Category must contain hex color token');
  });

  test('GET /api/analytics/daily-trend returns days of current month', async () => {
    const res = await fetch(`${baseUrl}/api/analytics/daily-trend`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length >= 28);
    assert.equal(typeof body.data[0].cumulative, 'number');
  });
});
