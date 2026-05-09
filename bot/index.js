const express = require('express');
const bodyParser = require('body-parser');
const fetch = require('node-fetch');

const app = express();

app.use(bodyParser.json({ limit: '1mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '1mb' }));

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function getFirstBot(data) {
  const bots = data && data.BOT;
  if (!bots || typeof bots !== 'object') {
    return null;
  }

  const [id, bot] = Object.entries(bots)[0] || [];
  if (!id || !bot) {
    return null;
  }

  return {
    id: Number(bot.BOT_ID || id),
    code: bot.BOT_CODE,
    clientId: bot.CLIENT_ID || bot.client_id,
    auth: bot.AUTH || bot,
  };
}

function redactSecrets(value) {
  if (!value || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(redactSecrets);
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => {
      if (/access_token|refresh_token|application_token|client_secret/i.test(key)) {
        return [key, '[redacted]'];
      }
      return [key, redactSecrets(entry)];
    })
  );
}

function buildWebhookMethodUrl(webhookBase, method) {
  return `${webhookBase.replace(/\/+$/, '')}/${method}.json`;
}

async function callBitrixWebhook(method, payload) {
  const webhookBase = process.env.BITRIX_WEBHOOK_BASE;
  if (!webhookBase) {
    return { skipped: true, reason: 'missing BITRIX_WEBHOOK_BASE' };
  }

  const response = await fetch(buildWebhookMethodUrl(webhookBase, method), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error(`Bitrix REST ${method} failed: ${response.status} ${JSON.stringify(data)}`);
  }

  return data;
}

function extractIncomingText(body) {
  return firstValue(body && body.event && body.event.text)
    || firstValue(body && body.data && body.data.PARAMS && body.data.PARAMS.MESSAGE)
    || firstValue(body && body.TEXT)
    || firstValue(body && body.text)
    || '';
}

function buildOldBotReplyPayload(body, reply) {
  const data = body.data || {};
  const params = data.PARAMS || {};
  const bot = getFirstBot(data);
  const botId = bot && bot.id ? bot.id : Number(process.env.BITRIX_BOT_ID || 0);
  const dialogId = firstValue(params.DIALOG_ID) || firstValue(params.TO_USER_ID);
  const clientId = (bot && bot.clientId) || process.env.BITRIX_BOT_CLIENT_ID;

  if (!botId || !dialogId || !clientId) {
    return null;
  }

  return {
    BOT_ID: botId,
    DIALOG_ID: String(dialogId),
    MESSAGE: reply,
    SYSTEM: 'N',
    URL_PREVIEW: 'N',
    CLIENT_ID: clientId,
  };
}

async function sendOldBotReply(body, reply) {
  const payload = buildOldBotReplyPayload(body, reply);
  if (!payload) {
    return { skipped: true, reason: 'missing bot id, dialog id, or client id' };
  }

  return callBitrixWebhook('imbot.message.add', payload);
}

app.get('/', (req, res) => {
  res.json({ status: 'ok', endpoint: '/' });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/bot', (req, res) => {
  res.json({ status: 'ok', endpoint: 'POST /bot' });
});

app.post('/bot', async (req, res) => {
  const body = req.body || {};
  console.log('[bot] incoming', JSON.stringify(redactSecrets(body)));

  const incomingText = extractIncomingText(body);
  const reply = incomingText ? `Получил: ${incomingText}` : 'Привет!';
  res.status(200).json({ text: reply });

  try {
    const result = body.event === 'ONIMBOTMESSAGEADD'
      ? await sendOldBotReply(body, reply)
      : { text: reply };
    console.log('[bot] result', JSON.stringify(redactSecrets(result)));
  } catch (error) {
    console.error('[bot] error', error);
  }
});

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => console.log(`Bitrix bot listening on port ${PORT}`));
}

module.exports = app;
module.exports._private = {
  buildOldBotReplyPayload,
  buildWebhookMethodUrl,
  extractIncomingText,
  redactSecrets,
};
