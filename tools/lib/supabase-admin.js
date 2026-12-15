const { execFileSync } = require('node:child_process');
const path = require('node:path');

const localTarget = () => {
  const root = path.join(__dirname, '..', '..');
  const env = execFileSync('supabase', ['--workdir', root, 'status', '-o', 'env'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const key = env.match(/^SERVICE_ROLE_KEY="?([^"\n]*)"?$/m)?.[1];
  if (!key) throw new Error('local Supabase is not running');
  return { url: 'http://127.0.0.1:54321', key };
};

const target = () =>
  process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY
    ? { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY }
    : localTarget();

const client =
  ({ url, key }) =>
  async (method, route, body, headers = {}) => {
    const raw = body instanceof Uint8Array;
    const res = await fetch(url + route, {
      method,
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        'content-type': raw ? 'image/jpeg' : 'application/json',
        ...headers,
      },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${route}: ${res.status} ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : null;
  };

const allUsers = async (call) => {
  const found = [];
  for (let page = 1; ; page++) {
    const { users } = await call('GET', `/auth/v1/admin/users?page=${page}&per_page=1000`);
    found.push(...users);
    if (users.length < 1000) return found;
  }
};

module.exports = { target, client, allUsers };
