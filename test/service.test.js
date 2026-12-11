import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  ComwattService,
  SURPLUS_STARTED_TRIGGER,
  GRID_DRAW_STARTED_TRIGGER,
} from '../src/service.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ENERGY_STATUS_WIDGET, REFRESH_ACTION, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const BOX = { id: 12, mac: 'AA:BB', name: 'Maison' };
const snap = (over) => ({
  production: 0,
  consumption: 300,
  injection: 0,
  draw: 300,
  autonomyRate: 0,
  autoconsumptionRate: 0,
  ...over,
});

// A scripted client: each getSnapshot call returns the next snapshot.
function setup(snapshots) {
  const gladys = createFakeGladys();
  const queue = [...snapshots];
  const client = {
    configured: true,
    getBoxes: async () => [BOX],
    getSnapshot: async () => queue.shift() ?? snapshots.at(-1),
  };
  const service = new ComwattService(gladys, { clientFactory: () => client });
  service.configure(normalizeConfig({ username: 'a', password: 'b' }));
  return { gladys, service };
}

test('Gladys accepts the discovery payload, with every column it needs', async () => {
  const { gladys, service } = setup([snap()]);
  const devices = await service.discoveredDevices();
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of devices[0].features) {
    for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
    }
    assert.ok(feature.min <= feature.max);
  }
  assert.ok(devices[0].external_id.includes('AA:BB'));
});

test('poll publishes the states of the box', async () => {
  const { gladys, service } = setup([snap({ production: 2000, injection: 1700 })]);
  const [device] = (await service.discoveredDevices()).map((d) => ({ external_id: d.external_id }));
  assert.equal(await service.poll(device), true);
  const published = gladys.fake.states.map((s) => s.state);
  assert.ok(published.includes(2000) && published.includes(1700));
});

test('poll skips a read that is not due yet', async () => {
  const { service } = setup([snap()]);
  const [device] = (await service.discoveredDevices()).map((d) => ({ external_id: d.external_id }));
  assert.equal(await service.poll(device), true);
  assert.equal(await service.poll(device), false);
});

test('triggers fire on upward crossings only, never on the first reading', async () => {
  const { gladys, service } = setup([
    snap({ injection: 900, draw: 0 }), // baseline: no event
    snap({ injection: 900, draw: 0 }), // still surplus: no event
    snap({ injection: 0, draw: 400 }), // grid draw starts
    snap({ injection: 500, draw: 0 }), // surplus starts
  ]);
  await service.loadBoxes();
  for (let i = 0; i < 4; i += 1) await service.refresh(BOX);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [GRID_DRAW_STARTED_TRIGGER, SURPLUS_STARTED_TRIGGER],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.draw, 400);
});

test('refresh_data scene action returns the declared outputs', async () => {
  const { service } = setup([
    snap({ production: 1500, consumption: 500, injection: 1000, draw: 0 }),
  ]);
  assert.deepEqual(await SCENE_ACTIONS.refresh_data(service), {
    production: 1500,
    consumption: 500,
    injection: 1000,
    draw: 0,
  });
});

test('refresh_data fails when the account has no box', async () => {
  const gladys = createFakeGladys();
  const service = new ComwattService(gladys, {
    clientFactory: () => ({ configured: true, getBoxes: async () => [] }),
  });
  service.configure(normalizeConfig({ username: 'a', password: 'b' }));
  await assert.rejects(SCENE_ACTIONS.refresh_data(service), /No Comwatt box/);
});

test('the widget is valid, empty then filled, and its live tiles exist', async () => {
  const { gladys, service } = setup([snap({ autonomyRate: 80, autoconsumptionRate: 40 })]);
  const widget = WIDGETS[ENERGY_STATUS_WIDGET];
  const get = () => widget.get(gladys, { settings: {}, language: 'en', units: 'metric', service });

  const empty = await get();
  assert.deepEqual(validateWidgetContent(empty), []);

  await service.refreshAll();
  const content = await get();
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    (await service.discoveredDevices())[0].features.map((f) => f.external_id),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 4);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the widget refresh button reads the cloud, an unknown action throws', async () => {
  const { gladys, service } = setup([snap()]);
  const widget = WIDGETS[ENERGY_STATUS_WIDGET];
  await widget.action(gladys, { actionKey: REFRESH_ACTION, service });
  assert.ok(service.latest().snapshot);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', service }), /Unknown/);
});
