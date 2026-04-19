const request = require('supertest');
const fetch = require('node-fetch');
const app = require('../src/server');

jest.mock('node-fetch', () => jest.fn());

function mockFetchResponse(data) {
  return Promise.resolve({
    ok: true,
    json: () => Promise.resolve(data),
  });
}

describe('POST / Bitrix24 handler', () => {
  const payload = {
    DOMAIN: 'example.bitrix24.com',
    AUTH_ID: 'auth123',
    REFRESH_ID: 'refresh123',
    member_id: '1',
    APP_SID: 'app123',
    LANG: 'en',
  };

  beforeEach(() => {
    fetch.mockReset();
  });

  test('returns HTML with user info and counts', async () => {
    // Mock user.current
    fetch.mockImplementationOnce(() =>
      mockFetchResponse({ result: { NAME: 'John', LAST_NAME: 'Doe', POSITION: 'Dev', EMAIL: 'john@example.com', PERSONAL_MOBILE: '+123', DEPARTMENT: 'IT', LAST_LOGIN: '2024-01-01', USER_TYPE: 'admin' } })
    );
    // Mock counts for each method (5 calls)
    for (let i = 0; i < 5; i++) {
      fetch.mockImplementationOnce(() => mockFetchResponse({ result: { total: i + 10 } }));
    }

    const res = await request(app).post('/').type('form').send(payload);
    expect(res.status).toBe(200);
    expect(res.text).toContain('Welcome, John Doe');
    expect(res.text).toContain('Tasks: 10');
    expect(res.text).toContain('Leads: 11');
    expect(res.text).toContain('Deals: 12');
    expect(res.text).toContain('Companies: 13');
    expect(res.text).toContain('Contacts: 14');
  });

  test('bad request when missing fields', async () => {
    const badPayload = { DOMAIN: 'example.bitrix24.com' };
    const res = await request(app).post('/').type('form').send(badPayload);
    expect(res.status).toBe(400);
  });
});
