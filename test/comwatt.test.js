import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ComwattClient, toSnapshot } from '../src/comwatt.js';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

// A fake Comwatt cloud: records the calls, never touches the network.
function fakeCloud({ loginStatus = 200, expireOnce = false } = {}) {
  const calls = [];
  let expired = expireOnce;
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, options });
    const path = url.replace('https://go.comwatt.com/api', '');
    const json = (body, status = 200) => ({
      ok: status < 400,
      status,
      json: async () => body,
      headers: { getSetCookie: () => ['SESSION=abc; Path=/; HttpOnly'] },
    });
    if (path === '/v1/authent') return json({}, loginStatus);
    if (expired && path.startsWith('/users')) {
      expired = false;
      return json({}, 401);
    }
    if (path === '/users/authenticated') return json({ id: 7 });
    if (path === '/indepboxes?ownerid=7') {
      return json([{ id: 12, macAddress: 'AA:BB', name: 'Maison' }]);
    }
    if (path.startsWith('/aggregations/networkstats')) {
      return json([
        { productionFlow: 100 },
        {
          productionFlow: 2400.4,
          consumptionFlow: 600,
          networkOutput: 1800,
          networkInput: 0,
          autonomyRate: 100,
          autoconsumptionRate: 25.04,
        },
      ]);
    }
    return json({}, 404);
  };
  return { fetchImpl, calls };
}

test('login hashes the password and keeps the session cookie', async () => {
  const { fetchImpl, calls } = fakeCloud();
  const client = new ComwattClient({ username: 'a@b.fr', password: 'secret', fetchImpl });
  const [box] = await client.getBoxes();
  assert.deepEqual(box, { id: 12, mac: 'AA:BB', name: 'Maison' });
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.username, 'a@b.fr');
  assert.match(body.password, /^[0-9a-f]{64}$/);
  assert.ok(!calls[0].options.body.includes('secret'), 'the clear password is never sent');
  assert.equal(calls[1].options.headers.Cookie, 'SESSION=abc');
});

test('an expired session logs in again once', async () => {
  const { fetchImpl, calls } = fakeCloud({ expireOnce: true });
  const client = new ComwattClient({ username: 'a', password: 'b', fetchImpl });
  await client.getBoxes();
  assert.equal(calls.filter((c) => c.url.endsWith('/v1/authent')).length, 2);
});

test('a refused login throws without leaking the credentials', async () => {
  const { fetchImpl } = fakeCloud({ loginStatus: 401 });
  const client = new ComwattClient({ username: 'a@b.fr', password: 'secret', fetchImpl });
  await assert.rejects(client.getBoxes(), (err) => {
    assert.match(err.message, /401/);
    assert.ok(!err.message.includes('secret') && !err.message.includes('a@b.fr'));
    return true;
  });
});

test('getSnapshot reads the latest network stats', async () => {
  const { fetchImpl } = fakeCloud();
  const client = new ComwattClient({ username: 'a', password: 'b', fetchImpl });
  assert.deepEqual(await client.getSnapshot(12), {
    production: 2400,
    consumption: 600,
    injection: 1800,
    draw: 0,
    autonomyRate: 100,
    autoconsumptionRate: 25,
  });
});

test('toSnapshot tolerates an empty answer', () => {
  assert.equal(toSnapshot(undefined).production, 0);
  assert.equal(toSnapshot([]).draw, 0);
});

test('a client without credentials is not configured', async () => {
  const client = new ComwattClient({ username: '', password: '' });
  assert.equal(client.configured, false);
  await assert.rejects(client.login(), /not configured/);
});

test('config: defaults match the manifest and types are forced', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
  const config = normalizeConfig({ username: ' a@b.fr ', poll_frequency: '600' });
  assert.equal(config.username, 'a@b.fr');
  assert.equal(config.poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 'x' }).poll_frequency, 300);
});

export { fakeCloud };

test('every Comwatt request carries a deadline', async () => {
  const { fetchImpl, calls } = fakeCloud();
  const client = new ComwattClient({ username: 'a', password: 'b', fetchImpl });
  await client.getSnapshot(12);
  assert.ok(calls.length >= 2);
  for (const { options } of calls) assert.ok(options.signal instanceof AbortSignal);
});
