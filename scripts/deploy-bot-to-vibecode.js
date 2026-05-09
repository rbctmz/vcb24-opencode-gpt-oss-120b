#!/usr/bin/env node

/**
 * Deploy the bot source to a VibeCode server.
 *
 * Required env vars:
 *   VIBE_API_KEY      – API key for VibeCode Infra API
 *   VIBE_SERVER_ID    – Server UUID
 *   PUBLIC_APP_URL    – Public URL of the deployed app (e.g. https://app-xxxx.vibecode.bitrix24.tech)
 *
 * Optional env vars (with defaults):
 *   VIBE_API_BASE=https://vibecode.bitrix24.tech/v1
 *   BOT_SOURCE_PATH=bot/index.js
 *   REMOTE_BOT_PATH=/opt/app/index.js
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

async function main(argv = process.argv.slice(2)) {
  const dryRun = argv.includes('--dry-run');

  const required = ['VIBE_API_KEY', 'VIBE_SERVER_ID', 'PUBLIC_APP_URL'];
  const missing = required.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`[deploy] Missing required env vars: ${missing.join(', ')}`);
    process.exitCode = 1;
    return;
  }

  const API_BASE = process.env.VIBE_API_BASE || 'https://vibecode.bitrix24.tech/v1';
  const BOT_SOURCE_PATH = process.env.BOT_SOURCE_PATH || path.join('bot', 'index.js');
  const REMOTE_BOT_PATH = process.env.REMOTE_BOT_PATH || '/opt/app/index.js';

  const { VIBE_API_KEY, VIBE_SERVER_ID, PUBLIC_APP_URL } = process.env;

  if (dryRun) {
    console.log('[deploy] Dry run:');
    console.log(`  Would read ${BOT_SOURCE_PATH}`);
    console.log('  Would base64‑encode content');
    console.log(`  Would POST ${API_BASE}/infra/servers/${VIBE_SERVER_ID}/upload`);
    console.log(`  Would POST ${API_BASE}/infra/servers/${VIBE_SERVER_ID}/exec`);
    console.log(`  Would GET ${PUBLIC_APP_URL}/health`);
    console.log(`  Would GET ${PUBLIC_APP_URL}/bot`);
    return;
  }

  // 1. Read and encode bot source
  let content;
  try {
    const fileBuf = fs.readFileSync(BOT_SOURCE_PATH);
    content = fileBuf.toString('base64');
  } catch (e) {
    console.error(`[deploy] Failed to read bot source: ${e.message}`);
    process.exitCode = 1;
    return;
  }

  const headers = { 'Content-Type': 'application/json', 'X-Api-Key': VIBE_API_KEY };

  // 2. Upload
  const uploadUrl = `${API_BASE}/infra/servers/${VIBE_SERVER_ID}/upload`;
  const uploadBody = JSON.stringify({ path: REMOTE_BOT_PATH, content });
  try {
    const resp = await fetch(uploadUrl, { method: 'POST', headers, body: uploadBody });
    if (!resp.ok) throw new Error(`Upload failed: ${resp.status}`);
    console.log('[deploy] Upload succeeded');
  } catch (e) {
    console.error(`[deploy] ${e.message}`);
    process.exitCode = 1;
    return;
  }

  // 3. Restart service
  const execUrl = `${API_BASE}/infra/servers/${VIBE_SERVER_ID}/exec`;
  const execBody = JSON.stringify({ command: 'systemctl restart app && sleep 2 && systemctl is-active app', timeout: 30 });
  try {
    const resp = await fetch(execUrl, { method: 'POST', headers, body: execBody });
    const data = await resp.text();
    if (!resp.ok) throw new Error(`Exec failed: ${resp.status} ${data}`);
    console.log('[deploy] Restart command executed');
  } catch (e) {
    console.error(`[deploy] ${e.message}`);
    process.exitCode = 1;
    return;
  }

  // 4. Verify endpoints
  const endpoints = ['/health', '/bot'];
  for (const ep of endpoints) {
    const url = `${PUBLIC_APP_URL}${ep}`;
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`GET ${ep} returned ${resp.status}`);
      console.log(`[deploy] Verified ${ep}`);
    } catch (e) {
      console.error(`[deploy] ${e.message}`);
      process.exitCode = 1;
      return;
    }
  }

  console.log('[deploy] Bot deployment successful');
}

if (require.main === module) {
  main();
}

module.exports = { main };
