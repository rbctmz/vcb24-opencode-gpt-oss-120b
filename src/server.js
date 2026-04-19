const express = require('express');
const fetch = require('node-fetch');
const { getUserInfo, getCounts } = require('./bitrix');

const app = express();
module.exports = app; // Export for testing
app.use(express.urlencoded({ extended: true }));

// Health endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Main handler for Bitrix24 POST
app.post('/', async (req, res) => {
  const {
    DOMAIN,
    AUTH_ID,
    REFRESH_ID,
    member_id,
    APP_SID,
    LANG,
  } = req.body;

  if (!DOMAIN || !AUTH_ID || !member_id) {
    return res.status(400).send('Missing required auth fields');
  }

  try {
    const user = await getUserInfo(DOMAIN, AUTH_ID, member_id);
    const counts = await getCounts(DOMAIN, AUTH_ID, member_id);
    const html = renderHtml(user, counts);
    res.send(html);
  } catch (err) {
    console.error('Error handling request', err);
    res.status(500).send('Internal server error');
  }
});

function renderHtml(user, counts) {
  const safe = (str) => String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Test App</title>
  <style>
    body {font-family: Arial, sans-serif; margin: 2rem;}
    .section {margin-bottom: 1.5rem;}
  </style>
</head>
<body>
  <h1>Welcome, ${safe(user.NAME)} ${safe(user.LAST_NAME)}</h1>
  <div class="section">
    <h2>Profile</h2>
    <ul>
      <li>Position: ${safe(user.POSITION)}</li>
      <li>Email: ${safe(user.EMAIL)}</li>
      <li>Phone: ${safe(user.PERSONAL_MOBILE)}</li>
      <li>Department: ${safe(user.DEPARTMENT)}</li>
      <li>Last Login: ${safe(user.LAST_LOGIN)}</li>
      <li>Role: ${safe(user.USER_TYPE)}</li>
      <li>Portal: ${safe(user.LAST_NAME)}</li>
    </ul>
  </div>
  <div class="section">
    <h2>Statistics</h2>
    <ul>
      <li>Tasks: ${counts.tasks}</li>
      <li>Leads: ${counts.leads}</li>
      <li>Deals: ${counts.deals}</li>
      <li>Companies: ${counts.companies}</li>
      <li>Contacts: ${counts.contacts}</li>
    </ul>
  </div>
</body>
</html>`;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}
