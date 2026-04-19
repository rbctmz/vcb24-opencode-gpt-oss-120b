const fetch = require('node-fetch');

/**
 * Helper to build Bitrix24 REST URL.
 * @param {string} domain - e.g. example.bitrix24.com
 * @param {string} method - API method name
 * @param {string} authId - access token
 * @param {string} userId - member_id
 */
function buildUrl(domain, method, authId, userId) {
  // Ensure protocol
  const proto = domain.startsWith('http') ? '' : 'https://';
  return `${proto}${domain}/rest/${userId}/${authId}/${method}`;
}

async function getUserInfo(domain, authId, userId) {
  const url = buildUrl(domain, 'user.current', authId, userId);
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Failed to fetch user.current: ${resp.status}`);
  }
  const data = await resp.json();
  return data.result || {};
}

async function getCount(domain, authId, userId, method, filter) {
  const url = buildUrl(domain, method, authId, userId);
  const params = new URLSearchParams({ start: '0', limit: '0' });
  if (filter) {
    params.append('filter', JSON.stringify(filter));
  }
  const fullUrl = `${url}?${params.toString()}`;
  const resp = await fetch(fullUrl);
  if (!resp.ok) {
    throw new Error(`Failed to fetch ${method}: ${resp.status}`);
  }
  const data = await resp.json();
  return data.result?.total || 0;
}

async function getCounts(domain, authId, userId) {
  const [tasks, leads, deals, companies, contacts] = await Promise.all([
    getCount(domain, authId, userId, 'tasks.task.list', { RESPONSIBLE_ID: userId }),
    getCount(domain, authId, userId, 'crm.lead.list', { ASSIGNED_BY_ID: userId }),
    getCount(domain, authId, userId, 'crm.deal.list', { ASSIGNED_BY_ID: userId }),
    getCount(domain, authId, userId, 'crm.company.list', { ASSIGNED_BY_ID: userId }),
    getCount(domain, authId, userId, 'crm.contact.list', { ASSIGNED_BY_ID: userId }),
  ]);
  return { tasks, leads, deals, companies, contacts };
}

module.exports = { getUserInfo, getCounts };
