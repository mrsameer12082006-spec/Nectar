import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import app from '../app.js';
import { getDatabase, closeDatabase } from '../config/database.js';

describe('Recurring Endpoints & Service', () => {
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

  test('GET /api/recurring/detect detects recurring candidates', async () => {
    const res = await fetch(`${baseUrl}/api/recurring/detect`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
  });

  test('POST /api/recurring/reminders adds an opt-in reminder', async () => {
    const reminder = {
      key: 'Housing:apartment monthly rent',
      title: 'Apartment Monthly Rent',
      category: 'Housing',
      amount: 28000,
      dayOfMonth: 1
    };

    const res = await fetch(`${baseUrl}/api/recurring/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(reminder)
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data.some(r => r.key === reminder.key));
  });

  test('GET /api/recurring/reminders returns saved reminders', async () => {
    const res = await fetch(`${baseUrl}/api/recurring/reminders`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.some(r => r.key === 'Housing:apartment monthly rent'));
  });

  test('DELETE /api/recurring/reminders/:key removes the reminder', async () => {
    const key = encodeURIComponent('Housing:apartment monthly rent');
    const res = await fetch(`${baseUrl}/api/recurring/reminders/${key}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(!body.data.some(r => r.key === 'Housing:apartment monthly rent'));
  });
});
