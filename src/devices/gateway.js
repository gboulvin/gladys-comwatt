// -----------------------------------------------------------------------------
// Device type: COMWATT BOX. One device per box of the account, read from the
// Comwatt cloud. All features are read-only power sensors, in watts.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'box';

// Features, by the snapshot field they publish.
export const FEATURES = {
  production: {
    key: 'production-power',
    name: 'Solar production',
    category: DEVICE_FEATURE_CATEGORIES.ENERGY_PRODUCTION_SENSOR,
    type: DEVICE_FEATURE_TYPES.ENERGY_PRODUCTION_SENSOR.POWER,
  },
  consumption: {
    key: 'consumption-power',
    name: 'Home consumption',
    category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
    type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
  },
  injection: {
    key: 'grid-injection-power',
    name: 'Injected into the grid',
    category: DEVICE_FEATURE_CATEGORIES.GRID_SENSOR,
    type: DEVICE_FEATURE_TYPES.GRID_SENSOR.OUTPUT_POWER,
  },
  draw: {
    key: 'grid-draw-power',
    name: 'Drawn from the grid',
    category: DEVICE_FEATURE_CATEGORIES.GRID_SENSOR,
    type: DEVICE_FEATURE_TYPES.GRID_SENSOR.INPUT_POWER,
  },
};

// Power above which a surplus / a grid draw is reported (noise filter).
export const POWER_THRESHOLD_W = 50;

const MAX_POWER_W = 100000;

/** Discovery payload of one box (`{ id, mac, name }`). */
export function buildDevice(gladys, box) {
  // The MAC address is the stable id the platform gives the box.
  const ids = gladys.externalIds(DEVICE_TYPE, box.mac);
  return {
    name: box.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: Object.values(FEATURES).map((feature) => ({
      name: feature.name,
      external_id: ids.feature(feature.key),
      category: feature.category,
      type: feature.type,
      unit: DEVICE_FEATURE_UNITS.WATT,
      min: 0,
      max: MAX_POWER_W,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    })),
  };
}

export const deviceExternalId = (gladys, box) => gladys.externalIds(DEVICE_TYPE, box.mac).device;

/** Publish the power states of a snapshot (only the changed ones). */
export async function publishSnapshot(gladys, box, snapshot) {
  const ids = gladys.externalIds(DEVICE_TYPE, box.mac);
  await gladys.publishChangedStates(
    Object.entries(FEATURES).map(([field, feature]) => ({
      device_feature_external_id: ids.feature(feature.key),
      state: snapshot[field],
    })),
    { heartbeat: 30 * 60 * 1000 },
  );
}
