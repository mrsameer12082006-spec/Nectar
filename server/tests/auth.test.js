import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import app from '../app.js';
import { getDatabase, closeDatabase } from '../config/database.js';

describe('Auth Endpoints & Service', () => {
  let server;
  let baseUrl;
  let demoToken;

  before(async () => {
    // In-memory or isolated DB for test run
    getDatabase();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    closeDatabase();
  });

  test('POST /api/auth/demo successfully logs in demo user', async () => {
    const res = await fetch(`${baseUrl}/api/auth/demo`, { method: 'POST' });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, 'alex@nectar.com');
    assert.ok(body.data.token, 'Token should be returned');
    demoToken = body.data.token;
  });

  test('POST /api/auth/register successfully registers a new user with scaled budget', async () => {
    const email = `testuser_${Date.now()}@example.com`;
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sarah Connor',
        email,
        password: 'password123',
        income: 100000
      })
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.user.name, 'Sarah Connor');
    assert.equal(body.data.user.email, email);
    assert.ok(body.data.token);
  });

  test('POST /api/auth/register rejects duplicate email', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex Duplicate',
        email: 'alex@nectar.com',
        password: 'password123'
      })
    });
    const body = await res.json();

    assert.equal(res.status, 409);
    assert.equal(body.success, false);
  });

  test('POST /api/auth/register rejects password under 6 characters', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Short Pass',
        email: 'shortpass@example.com',
        password: '123'
      })
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.match(body.error, /at least 6 characters/i);
  });

  test('POST /api/auth/login successfully logs in user', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alex@nectar.com',
        password: 'mindful123'
      })
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, 'alex@nectar.com');
  });

  test('POST /api/auth/login rejects invalid credentials', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'alex@nectar.com',
        password: 'wrongpassword'
      })
    });
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.equal(body.success, false);
  });

  test('GET /api/auth/me returns current authenticated user profile', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${demoToken}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, 'alex@nectar.com');
  });

  test('PUT /api/auth/profile updates profile settings', async () => {
    const res = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${demoToken}`
      },
      body: JSON.stringify({
        name: 'Alex Mindful Morgan',
        currency: 'USD'
      })
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.user.name, 'Alex Mindful Morgan');
    assert.equal(body.data.user.currency, 'USD');
  });

  test('Protected endpoint rejects request without token', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.equal(body.success, false);
  });
});
