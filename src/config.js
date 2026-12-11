// Defaults mirror the `default` values of the manifest `config_schema`.
export const DEFAULT_CONFIG = {
  username: '',
  password: '',
  // Seconds between two reads of the Comwatt cloud. Gladys polls at most once
  // a minute: slower intervals are applied by skipping polls (see gateway.js).
  poll_frequency: 300,
  // Reserved key: shown by Gladys only when both transports are declared.
  // Comwatt is cloud only, so it is ignored.
  GLADYS_PREFER_LOCAL: true,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
    GLADYS_PREFER_LOCAL: raw.GLADYS_PREFER_LOCAL !== false,
  };
}
