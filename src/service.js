// -----------------------------------------------------------------------------
// The integration's state: the Comwatt client, the last snapshot of every box,
// and the scene triggers fired when the energy flow changes.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { ComwattClient } from './comwatt.js';
import {
  POWER_THRESHOLD_W,
  buildDevice,
  deviceExternalId,
  publishSnapshot,
} from './devices/gateway.js';

const logger = createLogger({ name: 'comwatt' });

// Scene trigger keys, as declared in the manifest `scene_triggers`.
export const SURPLUS_STARTED_TRIGGER = 'surplus_started';
export const GRID_DRAW_STARTED_TRIGGER = 'grid_draw_started';
export const SCENE_TRIGGER_KEYS = [SURPLUS_STARTED_TRIGGER, GRID_DRAW_STARTED_TRIGGER];

export class ComwattService {
  constructor(gladys, { clientFactory = (cfg) => new ComwattClient(cfg) } = {}) {
    this.gladys = gladys;
    this.clientFactory = clientFactory;
    this.client = null;
    this.boxes = [];
    this.snapshots = new Map(); // mac -> snapshot
    this.lastRead = new Map(); // mac -> timestamp
    this.pollFrequency = 300;
  }

  configure(config) {
    this.client = this.clientFactory({ username: config.username, password: config.password });
    this.pollFrequency = config.poll_frequency;
    this.boxes = [];
    this.snapshots.clear();
    this.lastRead.clear();
  }

  get configured() {
    return Boolean(this.client?.configured);
  }

  async loadBoxes() {
    if (!this.configured) {
      return [];
    }
    this.boxes = await this.client.getBoxes();
    return this.boxes;
  }

  async discoveredDevices() {
    const boxes = await this.loadBoxes();
    return boxes.map((box) => buildDevice(this.gladys, box));
  }

  boxOfDevice(device) {
    return this.boxes.find((box) => deviceExternalId(this.gladys, box) === device.external_id);
  }

  /** Read one box now, publish its states and fire the scene triggers. */
  async refresh(box) {
    const snapshot = await this.client.getSnapshot(box.id);
    const previous = this.snapshots.get(box.mac);
    this.snapshots.set(box.mac, snapshot);
    this.lastRead.set(box.mac, Date.now());
    await publishSnapshot(this.gladys, box, snapshot);
    await this.fireTriggers(box, previous, snapshot);
    return snapshot;
  }

  // Edge-triggered: an event fires when a flow crosses the threshold upwards.
  // The first reading only sets the baseline.
  async fireTriggers(box, previous, snapshot) {
    if (!previous) {
      return;
    }
    const data = {
      device: deviceExternalId(this.gladys, box),
      production: snapshot.production,
      consumption: snapshot.consumption,
      injection: snapshot.injection,
      draw: snapshot.draw,
    };
    const crossings = [
      [SURPLUS_STARTED_TRIGGER, 'injection'],
      [GRID_DRAW_STARTED_TRIGGER, 'draw'],
    ];
    for (const [key, field] of crossings) {
      if (previous[field] < POWER_THRESHOLD_W && snapshot[field] >= POWER_THRESHOLD_W) {
        try {
          await this.gladys.publishSceneEvent(key, data);
        } catch (err) {
          logger.error(`Scene event ${key} failed`, err);
        }
      }
    }
  }

  /** Refresh every box (scene action, widget button). */
  async refreshAll() {
    if (this.boxes.length === 0) {
      await this.loadBoxes();
    }
    const snapshots = [];
    for (const box of this.boxes) {
      snapshots.push(await this.refresh(box));
    }
    return snapshots;
  }

  /**
   * `onPoll` handler: read the device at the user's interval (Gladys polls
   * every minute at best). Resolves `false` when the poll was skipped.
   */
  async poll(device) {
    if (!this.configured) {
      return false;
    }
    if (this.boxes.length === 0) {
      await this.loadBoxes();
    }
    const box = this.boxOfDevice(device);
    if (!box) {
      return false;
    }
    const lastRead = this.lastRead.get(box.mac);
    // Gladys' ticks drift: a read due within 30 s runs now.
    if (lastRead !== undefined && Date.now() - lastRead < this.pollFrequency * 1000 - 30_000) {
      return false;
    }
    await this.refresh(box);
    return true;
  }

  /** The latest known snapshot (first box), or `undefined` before any read. */
  latest() {
    const box = this.boxes[0];
    return box ? { box, snapshot: this.snapshots.get(box.mac) } : undefined;
  }
}
