// Scene actions (manifest `scene_actions`), keyed by the manifest key.

export const SCENE_ACTIONS = {
  // Read the Comwatt cloud now and hand the values to the following actions.
  async refresh_data(service) {
    const [snapshot] = await service.refreshAll();
    if (!snapshot) {
      throw new Error('No Comwatt box found on this account');
    }
    return {
      production: snapshot.production,
      consumption: snapshot.consumption,
      injection: snapshot.injection,
      draw: snapshot.draw,
    };
  },
};
