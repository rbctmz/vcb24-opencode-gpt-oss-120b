const { main } = require('../scripts/deploy-bot-to-vibecode');

// Mock fetch to avoid real network calls
jest.mock('node-fetch', () => jest.fn());
const fetch = require('node-fetch');

function mockResponse(status = 200, body = '') {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(body),
    json: () => Promise.resolve({}),
  };
}

describe('deploy-bot-to-vibecode script', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetAllMocks();
    process.env = { ...ORIGINAL_ENV };
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  test('dry‑run prints steps without network calls', async () => {
    process.env.VIBE_API_KEY = 'test-key';
    process.env.VIBE_SERVER_ID = 'srv-123';
    process.env.PUBLIC_APP_URL = 'https://example.com';
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    await main(['--dry-run']);
    expect(logSpy).toHaveBeenCalledWith('[deploy] Dry run:');
    expect(fetch).not.toHaveBeenCalled();
    logSpy.mockRestore();
  });

  test('fails when required env vars are missing', async () => {
    // No env vars set
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await main([]);
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
    expect(process.exitCode).toBe(1);
  });

  test('successful upload, restart, and verification', async () => {
    process.env.VIBE_API_KEY = 'test-key';
    process.env.VIBE_SERVER_ID = 'srv-123';
    process.env.PUBLIC_APP_URL = 'https://example.com';
    // Mock file read
    const fs = require('fs');
    jest.spyOn(fs, 'readFileSync').mockReturnValue(Buffer.from('dummy'));
    // Mock fetch responses for upload, exec, and health checks
    fetch
      .mockResolvedValueOnce(mockResponse(200)) // upload
      .mockResolvedValueOnce(mockResponse(200)) // exec
      .mockResolvedValueOnce(mockResponse(200)) // /health
      .mockResolvedValueOnce(mockResponse(200)); // /bot

    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    await main([]);
    expect(fetch).toHaveBeenCalledTimes(4);
    expect(logSpy).toHaveBeenCalledWith('[deploy] Bot deployment successful');
    logSpy.mockRestore();
  });
});
