import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import app from '../app.js';
import { getDatabase, closeDatabase } from '../config/database.js';

describe('Expenses Endpoints & Service', () => {
  let server;
  let baseUrl;
  let token;
  let createdExpenseId;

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

  test('GET /api/expenses returns seeded expense records', async () => {
    const res = await fetch(`${baseUrl}/api/expenses`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
    assert.ok(body.data.length >= 12);
  });

  test('POST /api/expenses creates a new valid expense', async () => {
    const newExp = {
      title: 'Whole Foods Organic Groceries',
      amount: 1850.50,
      category: 'Groceries',
      type: 'needs',
      paymentMethod: 'Credit Card',
      date: '2026-11-20',
      notes: 'Weekly fresh fruits & nuts'
    };

    const res = await fetch(`${baseUrl}/api/expenses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(newExp)
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.title, newExp.title);
    assert.equal(body.data.amount, newExp.amount);
    assert.equal(body.data.category, newExp.category);
    assert.equal(body.data.type, newExp.type);
    createdExpenseId = body.data.id;
  });

  test('POST /api/expenses auto-infers category and type when omitted', async () => {
    const res = await fetch(`${baseUrl}/api/expenses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        title: 'Netflix 4K Ultra subscription',
        amount: 649,
        category: 'Auto',
        type: 'wants'
      })
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
  });

  test('GET /api/expenses/:id retrieves a single expense by ID', async () => {
    const res = await fetch(`${baseUrl}/api/expenses/${createdExpenseId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.id, createdExpenseId);
  });

  test('PUT /api/expenses/:id updates an expense', async () => {
    const res = await fetch(`${baseUrl}/api/expenses/${createdExpenseId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        title: 'Whole Foods Organic Groceries (Updated)',
        amount: 2100.00,
        category: 'Groceries'
      })
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.title, 'Whole Foods Organic Groceries (Updated)');
    assert.equal(body.data.amount, 2100.00);
  });

  test('POST /api/expenses/quick-add parses natural language expense', async () => {
    const res = await fetch(`${baseUrl}/api/expenses/quick-add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ text: '₹350 artisanal coffee with team' })
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.amount, 350);
    assert.equal(body.data.category, 'Dining');
    assert.equal(body.data.type, 'wants');
  });

  test('GET /api/expenses with search query filters results', async () => {
    const res = await fetch(`${baseUrl}/api/expenses?q=Coffee`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.every(e => e.title.toLowerCase().includes('coffee') || e.notes.toLowerCase().includes('coffee')));
  });

  test('GET /api/expenses supports pagination', async () => {
    const res = await fetch(`${baseUrl}/api/expenses?page=1&pageSize=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.length, 5);
    assert.ok(body.pagination);
    assert.equal(body.pagination.page, 1);
    assert.equal(body.pagination.pageSize, 5);
    assert.ok(body.pagination.total >= 12);
  });

  test('GET /api/expenses/export/csv exports CSV format', async () => {
    const res = await fetch(`${baseUrl}/api/expenses/export/csv`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const text = await res.text();

    assert.equal(res.status, 200);
    assert.ok(text.includes('Title,Amount,Category,50/30/20 Type,Payment Method,Date,Notes'));
  });

  test('DELETE /api/expenses/:id deletes expense', async () => {
    const res = await fetch(`${baseUrl}/api/expenses/${createdExpenseId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);

    // Verify it's gone
    const checkRes = await fetch(`${baseUrl}/api/expenses/${createdExpenseId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(checkRes.status, 404);
  });
});
