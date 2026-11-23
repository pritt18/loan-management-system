import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('API Integration Test Suite', () => {
  it('GET /api/v1/health should return 200 and healthy status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
  });

  it('POST /api/v1/auth/register should create a new user and return tokens', async () => {
    const testUser = {
      name: 'Integration Test User',
      email: 'testuser@example.com',
      password: 'Password@123',
      role: 'APPLICANT',
      phone: '+91 99999 88888',
    };

    const res = await request(app).post('/api/v1/auth/register').send(testUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(testUser.email);
    expect(res.body.data.tokens.accessToken).toBeDefined();
    expect(res.body.data.tokens.refreshToken).toBeDefined();
  });

  it('POST /api/v1/auth/login should authenticate user and issue JWTs', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'testuser@example.com',
      password: 'Password@123',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tokens.accessToken).toBeDefined();
  });

  it('GET /api/v1/users should forbid non-admin roles', async () => {
    // Log in as applicant
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'testuser@example.com',
      password: 'Password@123',
    });
    const applicantToken = loginRes.body.data.tokens.accessToken;

    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${applicantToken}`);

    // Forbidden for APPLICANT
    expect(res.status).toBe(403);
  });
});
