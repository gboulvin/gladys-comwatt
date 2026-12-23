// -----------------------------------------------------------------------------
// Client of the Comwatt cloud (go.comwatt.com), the service the Comwatt solar
// energy manager ("box") reports to.
//
// The API is the one the Comwatt web app uses: it is not documented, and the
// calls below follow the community clients (python-comwatt-client-legacy). The
// session is a cookie, so the client keeps it by hand: Node's fetch has no jar.
// Credentials and the session cookie are never logged.
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';

export const COMWATT_BASE_URL = 'https://go.comwatt.com/api';

// `fetch` alone waits up to 5 minutes for a silent server: every request gives
// up after this deadline instead.
export const REQUEST_TIMEOUT_MS = 15_000;

// Fixed salt of the Comwatt web app: the API expects the password hashed so.
const hashPassword = (password) =>
  createHash('sha256').update(`jbjaonfusor_${password}_4acuttbuik9`).digest('hex');

const toStamp = (date) => date.toISOString().slice(0, 19).replace('T', ' ');

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

/**
 * Normalize the `aggregations/networkstats` answer (an object, or a list of
 * them, the latest last) into a snapshot. Flows are watts, rates percents.
 */
export function toSnapshot(raw) {
  const stats = (Array.isArray(raw) ? raw.at(-1) : raw) ?? {};
  return {
    production: Math.round(toNumber(stats.productionFlow)),
    consumption: Math.round(toNumber(stats.consumptionFlow)),
    injection: Math.round(toNumber(stats.networkOutput)),
    draw: Math.round(toNumber(stats.networkInput)),
    autonomyRate: Math.round(toNumber(stats.autonomyRate) * 10) / 10,
    autoconsumptionRate: Math.round(toNumber(stats.autoconsumptionRate) * 10) / 10,
  };
}

export class ComwattClient {
  constructor({ username, password, fetchImpl = fetch, baseUrl = COMWATT_BASE_URL } = {}) {
    this.username = username;
    this.password = password;
    this.fetchImpl = fetchImpl;
    this.baseUrl = baseUrl;
    this.cookie = null;
  }

  get configured() {
    return Boolean(this.username && this.password);
  }

  async login() {
    if (!this.configured) {
      throw new Error('Comwatt credentials are not configured');
    }
    const response = await this.fetchImpl(`${this.baseUrl}/v1/authent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: this.username,
        password: hashPassword(this.password),
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Comwatt authentication failed (HTTP ${response.status})`);
    }
    const cookies = response.headers.getSetCookie?.() ?? [];
    this.cookie = cookies.map((c) => c.split(';')[0]).join('; ') || null;
  }

  // GET a JSON resource; a 401/403 means the session expired: log in once more.
  async get(path, retry = true) {
    if (!this.cookie) {
      await this.login();
    }
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      headers: { Cookie: this.cookie, Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if ((response.status === 401 || response.status === 403) && retry) {
      this.cookie = null;
      return this.get(path, false);
    }
    if (!response.ok) {
      throw new Error(`Comwatt request ${path.split('?')[0]} failed (HTTP ${response.status})`);
    }
    return response.json();
  }

  /** The boxes of the account: `[{ id, mac, name }]`. */
  async getBoxes() {
    const user = await this.get('/users/authenticated');
    const boxes = await this.get(`/indepboxes?ownerid=${encodeURIComponent(user.id)}`);
    return (Array.isArray(boxes) ? boxes : [boxes])
      .filter((box) => box?.id !== undefined)
      .map((box) => ({
        id: box.id,
        mac: String(box.macAddress ?? box.id),
        name: box.name ?? box.macAddress ?? `Comwatt ${box.id}`,
      }));
  }

  /** The current power flows and rates of one box (last hour, latest value). */
  async getSnapshot(boxId, now = new Date()) {
    const query = new URLSearchParams({
      indepbox_id: String(boxId),
      level: 'HOUR',
      measure_kind: 'FLOW',
      start: toStamp(new Date(now.getTime() - 60 * 60 * 1000)),
      end: toStamp(now),
    });
    return toSnapshot(await this.get(`/aggregations/networkstats?${query}`));
  }
}
