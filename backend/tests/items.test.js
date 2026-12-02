jest.mock('../db', () => ({
  query: jest.fn()
}));

const request = require('supertest');
const { query } = require('../db');
const { createApp } = require('../app');

describe('GET /api/items sorting', () => {
  const app = createApp();

  beforeEach(() => {
    query.mockReset();
    query
      .mockResolvedValueOnce({ rows: [{ total: '0' }] })
      .mockResolvedValueOnce({ rows: [] });
  });

  test('sorts the full result page by rating on the server', async () => {
    const response = await request(app).get('/api/items?sort=rating');

    expect(response.statusCode).toBe(200);
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('ORDER BY rating DESC NULLS LAST, updated_at DESC'),
      [50, 0]
    );
  });

  test('falls back to recently updated for unsupported sort values', async () => {
    const response = await request(app).get('/api/items?sort=rating%20DESC');

    expect(response.statusCode).toBe(200);
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('ORDER BY updated_at DESC'),
      [50, 0]
    );
  });

  test('does not treat inherited object properties as sort orders', async () => {
    const response = await request(app).get('/api/items?sort=__proto__');

    expect(response.statusCode).toBe(200);
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('ORDER BY updated_at DESC'),
      [50, 0]
    );
  });
});
