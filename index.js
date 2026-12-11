// -----------------------------------------------------------------------------
// Entry point of the Comwatt integration: SDK wiring only. The logic lives in
// src/ (client, service, scenes, widgets). Handlers are registered BEFORE
// connect(). The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { ComwattService } from './src/service.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = new ComwattService(gladys);
service.configure(normalizeConfig());

const NOT_CONFIGURED = {
  en: 'Enter your Comwatt e-mail and password first.',
  fr: "Renseignez d'abord l'e-mail et le mot de passe Comwatt.",
  de: 'Tragen Sie zuerst E-Mail und Passwort von Comwatt ein.',
  es: 'Indique primero el correo y la contraseña de Comwatt.',
};

// Discovery: the boxes of the Comwatt account.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(await service.discoveredDevices());
});

// Polling: Gladys asks once a minute, the service applies the user's interval.
gladys.onPoll(async (device) => {
  if (!(await service.poll(device))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// Manifest action: the "Test the connection" button of the Configuration.
gladys.onAction('test_connection', async () => {
  if (!service.configured) {
    return NOT_CONFIGURED;
  }
  await service.client.login();
  const boxes = await service.loadBoxes();
  return {
    en: `Connected to Comwatt: ${boxes.length} box(es) found.`,
    fr: `Connecté à Comwatt : ${boxes.length} box trouvée(s).`,
    de: `Mit Comwatt verbunden: ${boxes.length} Box(en) gefunden.`,
    es: `Conectado a Comwatt: ${boxes.length} caja(s) encontrada(s).`,
  };
});

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(service, fields));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, service }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, service }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.configure(normalizeConfig(newConfig));
  await start();
});

// (Re)publish the devices and report the cloud status.
async function start() {
  if (!service.configured) {
    await gladys.setConnectionStatus(false, NOT_CONFIGURED);
    return;
  }
  try {
    await gladys.publishDiscoveredDevices(await service.discoveredDevices());
    await gladys.setConnectionStatus(true);
    refreshWidgets(gladys);
  } catch (err) {
    // The message carries no credential: see src/comwatt.js.
    logger.error('Comwatt connection failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Cannot reach Comwatt: check your e-mail and password.',
        fr: 'Comwatt est injoignable : vérifiez votre e-mail et votre mot de passe.',
        de: 'Comwatt nicht erreichbar: E-Mail und Passwort prüfen.',
        es: 'No se puede conectar con Comwatt: revise su correo y contraseña.',
      })
      .catch(() => {});
  }
}

gladys.on('connected', async () => {
  try {
    service.configure(normalizeConfig(await gladys.getConfig()));
    await start();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => logger.info(`Received ${signal} -> graceful shutdown`));

logger.info('Starting the Comwatt integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
