import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import User from '../models/User.js';
import Form from '../models/Form.js';
import Response from '../models/Response.js';

let mongoServer;
let server;
let baseUrl;

async function apiRequest(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, headers: res.headers, data };
}

async function registerUser(name, email, password = 'password123') {
  const res = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: { name, email, password }
  });
  assert.equal(res.status, 201);
  return res.data;
}

async function createPublishedFeedbackForm(token) {
  const createRes = await apiRequest('/api/forms', {
    method: 'POST',
    token,
    body: {
      title: 'Product Feedback',
      description: 'Tell us what you think',
      confirmationMessage: 'Thanks for sharing!',
      questions: [
        { id: 'q-rating', type: 'rating', label: 'Overall rating', required: true, options: [] },
        {
          id: 'q-choice',
          type: 'multiple_choice',
          label: 'Favorite feature',
          required: true,
          options: ['Builder', 'Analytics', 'CSV Export']
        },
        {
          id: 'q-check',
          type: 'checkbox',
          label: 'Used for',
          required: false,
          options: ['Internal', 'Customers', 'Events']
        },
        { id: 'q-text', type: 'short_text', label: 'Comments', required: false, options: [] }
      ]
    }
  });
  assert.equal(createRes.status, 201);

  const publishRes = await apiRequest(`/api/forms/${createRes.data._id}/publish`, {
    method: 'PATCH',
    token,
    body: { status: 'published' }
  });
  assert.equal(publishRes.status, 200);
  return publishRes.data;
}

before(async () => {
  process.env.JWT_SECRET = 'test-secret-for-formcraft-api-tests';
  process.env.JWT_EXPIRES_IN = '1h';

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server?.close(resolve));
  await mongoose.disconnect();
  await mongoServer?.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Form.deleteMany({}), Response.deleteMany({})]);
});

describe('Auth API', () => {
  it('registers a user, hides password hash, and restores session via /me', async () => {
    const reg = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'Alice', email: 'ALICE@example.com', password: 'password123' }
    });

    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    assert.equal(reg.data.user.email, 'alice@example.com');
    assert.equal(reg.data.user.password, undefined);

    const me = await apiRequest('/api/auth/me', { token: reg.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.name, 'Alice');
  });

  it('rejects duplicate email and weak passwords', async () => {
    await registerUser('Alice', 'alice@example.com');

    const dup = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'Alice 2', email: 'alice@example.com', password: 'password123' }
    });
    assert.equal(dup.status, 409);

    const weak = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { name: 'Bob', email: 'bob@example.com', password: '123' }
    });
    assert.equal(weak.status, 400);
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    await registerUser('Alice', 'alice@example.com', 'correct-pass');

    const bad = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'wrong-pass' }
    });
    assert.equal(bad.status, 401);

    const good = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'alice@example.com', password: 'correct-pass' }
    });
    assert.equal(good.status, 200);
    assert.ok(good.data.token);
  });

  it('rejects missing or invalid Bearer tokens on protected routes', async () => {
    const missing = await apiRequest('/api/auth/me');
    assert.equal(missing.status, 401);

    const invalid = await apiRequest('/api/auth/me', { token: 'not-a-valid-jwt' });
    assert.equal(invalid.status, 401);
  });
});

describe('Ownership & Access Control', () => {
  it('blocks another user from reading, modifying, publishing, exporting, or deleting a form', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const bob = await registerUser('Bob', 'bob@example.com');
    const form = await createPublishedFeedbackForm(alice.token);

    const submit = await apiRequest(`/api/public/${form.publicId}/responses`, {
      method: 'POST',
      body: {
        answers: [
          { questionId: 'q-rating', value: 5 },
          { questionId: 'q-choice', value: 'Builder' }
        ]
      }
    });
    assert.equal(submit.status, 201);

    const saved = await Response.findOne({ form: form._id });
    assert.ok(saved);

    const checks = [
      apiRequest(`/api/forms/${form._id}`, { token: bob.token }),
      apiRequest(`/api/forms/${form._id}`, {
        method: 'PUT',
        token: bob.token,
        body: { title: 'Hacked' }
      }),
      apiRequest(`/api/forms/${form._id}/publish`, {
        method: 'PATCH',
        token: bob.token,
        body: { status: 'draft' }
      }),
      apiRequest(`/api/forms/${form._id}`, { method: 'DELETE', token: bob.token }),
      apiRequest(`/api/forms/${form._id}/responses`, { token: bob.token }),
      apiRequest(`/api/forms/${form._id}/responses/${saved._id}`, {
        method: 'DELETE',
        token: bob.token
      }),
      apiRequest(`/api/forms/${form._id}/export`, { token: bob.token }),
      apiRequest(`/api/forms/${form._id}/analytics`, { token: bob.token })
    ];

    const results = await Promise.all(checks);
    for (const r of results) {
      assert.equal(r.status, 403);
    }
  });

  it('returns 400 for malformed IDs and 404 for unknown forms', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');

    const badId = await apiRequest('/api/forms/not-an-object-id', { token: alice.token });
    assert.equal(badId.status, 400);

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFound = await apiRequest(`/api/forms/${missingId}`, { token: alice.token });
    assert.equal(notFound.status, 404);
  });
});

describe('Submission Validation', () => {
  it('blocks viewing and submitting draft forms, and prevents publishing empty forms', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');

    const draftRes = await apiRequest('/api/forms', {
      method: 'POST',
      token: alice.token,
      body: { title: 'Draft Form', questions: [] }
    });
    assert.equal(draftRes.status, 201);

    const emptyPublish = await apiRequest(`/api/forms/${draftRes.data._id}/publish`, {
      method: 'PATCH',
      token: alice.token,
      body: { status: 'published' }
    });
    assert.equal(emptyPublish.status, 400);

    const pubGet = await apiRequest(`/api/public/${draftRes.data.publicId}`);
    assert.equal(pubGet.status, 404);

    const pubPost = await apiRequest(`/api/public/${draftRes.data.publicId}/responses`, {
      method: 'POST',
      body: { answers: [] }
    });
    assert.equal(pubPost.status, 404);
  });

  it('rejects missing required answers, invalid options, bad ratings, and unknown/duplicate ids', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const form = await createPublishedFeedbackForm(alice.token);

    const missingRequired = await apiRequest(`/api/public/${form.publicId}/responses`, {
      method: 'POST',
      body: { answers: [{ questionId: 'q-choice', value: 'Builder' }] }
    });
    assert.equal(missingRequired.status, 400);

    const invalidOption = await apiRequest(`/api/public/${form.publicId}/responses`, {
      method: 'POST',
      body: {
        answers: [
          { questionId: 'q-rating', value: 4 },
          { questionId: 'q-choice', value: 'NonExistentOption' }
        ]
      }
    });
    assert.equal(invalidOption.status, 400);

    const invalidCheckbox = await apiRequest(`/api/public/${form.publicId}/responses`, {
      method: 'POST',
      body: {
        answers: [
          { questionId: 'q-rating', value: 4 },
          { questionId: 'q-choice', value: 'Builder' },
          { questionId: 'q-check', value: ['Internal', 'Bogus'] }
        ]
      }
    });
    assert.equal(invalidCheckbox.status, 400);

    for (const badRating of [0, 6, 3.5, 'high']) {
      const res = await apiRequest(`/api/public/${form.publicId}/responses`, {
        method: 'POST',
        body: {
          answers: [
            { questionId: 'q-rating', value: badRating },
            { questionId: 'q-choice', value: 'Builder' }
          ]
        }
      });
      assert.equal(res.status, 400);
    }

    const unknownId = await apiRequest(`/api/public/${form.publicId}/responses`, {
      method: 'POST',
      body: {
        answers: [
          { questionId: 'q-rating', value: 5 },
          { questionId: 'q-choice', value: 'Builder' },
          { questionId: 'does-not-exist', value: 'abc' }
        ]
      }
    });
    assert.equal(unknownId.status, 400);

    const duplicateId = await apiRequest(`/api/public/${form.publicId}/responses`, {
      method: 'POST',
      body: {
        answers: [
          { questionId: 'q-rating', value: 5 },
          { questionId: 'q-rating', value: 4 },
          { questionId: 'q-choice', value: 'Builder' }
        ]
      }
    });
    assert.equal(duplicateId.status, 400);
  });

  it('accepts a valid submission and returns the custom confirmation message', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const form = await createPublishedFeedbackForm(alice.token);

    const res = await apiRequest(`/api/public/${form.publicId}/responses`, {
      method: 'POST',
      body: {
        answers: [
          { questionId: 'q-rating', value: 5 },
          { questionId: 'q-choice', value: 'Analytics' },
          { questionId: 'q-check', value: ['Internal', 'Customers'] },
          { questionId: 'q-text', value: 'Super helpful!' }
        ]
      }
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.confirmationMessage, 'Thanks for sharing!');
  });
});

describe('Analytics & CSV Export', () => {
  it('computes accurate total, timeline, choice distributions, and rating average from real data', async () => {
    const alice = await registerUser('Alice', 'alice@example.com');
    const form = await createPublishedFeedbackForm(alice.token);

    // Seed three responses across two distinct dates
    await Response.insertMany([
      {
        form: form._id,
        submittedAt: new Date('2026-12-20T10:00:00.000Z'),
        answers: [
          { questionId: 'q-rating', value: 5 },
          { questionId: 'q-choice', value: 'Builder' },
          { questionId: 'q-check', value: ['Internal', 'Events'] },
          { questionId: 'q-text', value: 'Fast and simple' }
        ]
      },
      {
        form: form._id,
        submittedAt: new Date('2026-12-20T15:00:00.000Z'),
        answers: [
          { questionId: 'q-rating', value: 4 },
          { questionId: 'q-choice', value: 'Builder' },
          { questionId: 'q-check', value: ['Internal'] },
          { questionId: 'q-text', value: '=SUM(A1:A2)' }
        ]
      },
      {
        form: form._id,
        submittedAt: new Date('2026-12-21T09:00:00.000Z'),
        answers: [
          { questionId: 'q-rating', value: 3 },
          { questionId: 'q-choice', value: 'Analytics' },
          { questionId: 'q-check', value: ['Customers'] }
        ]
      }
    ]);

    const res = await apiRequest(`/api/forms/${form._id}/analytics`, { token: alice.token });
    assert.equal(res.status, 200);
    assert.equal(res.data.totalResponses, 3);
    assert.deepEqual(res.data.timeline, [
      { date: '2026-12-20', count: 2 },
      { date: '2026-12-21', count: 1 }
    ]);

    const ratingQ = res.data.questions.find((q) => q.questionId === 'q-rating');
    assert.equal(ratingQ.average, 4);
    assert.equal(ratingQ.answeredCount, 3);
    assert.deepEqual(ratingQ.breakdown, [
      { rating: 1, count: 0 },
      { rating: 2, count: 0 },
      { rating: 3, count: 1 },
      { rating: 4, count: 1 },
      { rating: 5, count: 1 }
    ]);

    const choiceQ = res.data.questions.find((q) => q.questionId === 'q-choice');
    assert.deepEqual(choiceQ.breakdown, [
      { option: 'Builder', count: 2, percentage: 67 },
      { option: 'Analytics', count: 1, percentage: 33 },
      { option: 'CSV Export', count: 0, percentage: 0 }
    ]);

    const checkQ = res.data.questions.find((q) => q.questionId === 'q-check');
    assert.deepEqual(checkQ.breakdown, [
      { option: 'Internal', count: 2, percentage: 67 },
      { option: 'Customers', count: 1, percentage: 33 },
      { option: 'Events', count: 1, percentage: 33 }
    ]);

    const textQ = res.data.questions.find((q) => q.questionId === 'q-text');
    assert.equal(textQ.answeredCount, 2);
    assert.equal(textQ.recentAnswers.length, 2);

    // Verify CSV export escapes formula-injection payloads
    const csvRes = await apiRequest(`/api/forms/${form._id}/export`, { token: alice.token });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get('content-type') || '', /text\/csv/);
    assert.match(
      csvRes.headers.get('content-disposition') || '',
      /product-feedback-responses\.csv/
    );
    assert.ok(csvRes.data.includes("'=SUM(A1:A2)"));
  });
});
