const fetch = require('node-fetch');
const request = require('supertest');
const app = require('../bot');

jest.mock('node-fetch', () => jest.fn());

describe('Bot endpoints', () => {
  beforeEach(() => {
    fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ result: 123 }),
    });
    process.env.BITRIX_WEBHOOK_BASE = 'https://portal.bitrix24.ru/rest/1/webhook-token';
    process.env.BITRIX_BOT_CLIENT_ID = 'client-id-123';
    delete process.env.BITRIX_BOT_ID;
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.BITRIX_WEBHOOK_BASE;
    delete process.env.BITRIX_BOT_CLIENT_ID;
    delete process.env.BITRIX_BOT_ID;
  });

  test('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('GET /bot returns endpoint info', async () => {
    const res = await request(app).get('/bot');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ status: 'ok', endpoint: 'POST /bot' });
  });

  test('POST /bot with JSON echoes message without webhook send', async () => {
    const res = await request(app).post('/bot').send({
      event: { text: 'Тестовое сообщение' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ text: 'Получил: Тестовое сообщение' });
    expect(fetch).not.toHaveBeenCalled();
  });

  test('POST /bot with simple urlencoded fallback echoes TEXT', async () => {
    const res = await request(app).post('/bot').type('form').send({
      TEXT: 'Форма',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ text: 'Получил: Форма' });
    expect(fetch).not.toHaveBeenCalled();
  });

  test('POST /bot handles Bitrix24 ONIMBOTMESSAGEADD and sends webhook reply', async () => {
    const res = await request(app)
      .post('/bot')
      .type('form')
      .send({
        event: 'ONIMBOTMESSAGEADD',
        data: {
          BOT: [
            {
              BOT_ID: '14',
              BOT_CODE: 'lx518bppczxkgy1k',
            },
          ],
          PARAMS: {
            MESSAGE: 'тест',
            DIALOG_ID: '1',
            SYSTEM: 'N',
          },
          USER: {
            ID: '1',
            IS_BOT: 'N',
          },
        },
      });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ text: 'Получил: тест' });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      'https://portal.bitrix24.ru/rest/1/webhook-token/imbot.message.add.json',
      expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          BOT_ID: 14,
          DIALOG_ID: '1',
          MESSAGE: 'Получил: тест',
          SYSTEM: 'N',
          URL_PREVIEW: 'N',
          CLIENT_ID: 'client-id-123',
        }),
      })
    );
  });

  test('POST /bot still responds if webhook env is missing', async () => {
    delete process.env.BITRIX_WEBHOOK_BASE;

    const res = await request(app)
      .post('/bot')
      .type('form')
      .send({
        event: 'ONIMBOTMESSAGEADD',
        data: {
          BOT: [{ BOT_ID: '14' }],
          PARAMS: {
            MESSAGE: 'без env',
            DIALOG_ID: '1',
          },
        },
      });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ text: 'Получил: без env' });
    expect(fetch).not.toHaveBeenCalled();
  });
});
