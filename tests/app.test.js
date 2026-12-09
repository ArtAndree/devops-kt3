const request = require('supertest');
const app = require('../src/app');

describe('KT3 HTTP routes', () => {
  test('GET / returns KT3 App', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/plain/);
    expect(response.text).toBe('BROKEN EXPECTATION');
  });

  test('GET /health returns healthy JSON', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
