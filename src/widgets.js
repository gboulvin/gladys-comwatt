// Dashboard widgets (manifest `widgets`), keyed by the widget key.

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURES } from './devices/gateway.js';

export const ENERGY_STATUS_WIDGET = 'energy_status';
export const REFRESH_ACTION = 'refresh';

const rateColor = (rate) =>
  rate >= 70 ? WIDGET_COLORS.SUCCESS : rate >= 30 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.DANGER;

export const WIDGETS = {
  [ENERGY_STATUS_WIDGET]: {
    async get(gladys, { service }) {
      const latest = service.latest();
      if (!latest?.snapshot) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              variant: 'body',
              text: {
                en: 'No data yet: set your Comwatt account in the configuration.',
                fr: 'Pas encore de données : renseignez votre compte Comwatt dans la configuration.',
                de: 'Noch keine Daten: Comwatt-Konto in der Konfiguration eintragen.',
                es: 'Aún no hay datos: indique su cuenta Comwatt en la configuración.',
              },
            },
          ],
        };
      }
      const { box, snapshot } = latest;
      const ids = gladys.externalIds('box', box.mac);
      const tile = (field, label, icon) => ({
        type: 'value',
        label,
        icon,
        device_feature: ids.feature(FEATURES[field].key),
      });
      return {
        ttl_seconds: 120,
        components: [
          tile(
            'production',
            { en: 'Production', fr: 'Production', de: 'Erzeugung', es: 'Producción' },
            'sun',
          ),
          tile(
            'consumption',
            { en: 'Consumption', fr: 'Consommation', de: 'Verbrauch', es: 'Consumo' },
            'home',
          ),
          tile(
            'injection',
            { en: 'Injected', fr: 'Injection', de: 'Einspeisung', es: 'Inyección' },
            'arrow-up',
          ),
          tile(
            'draw',
            { en: 'Drawn', fr: 'Soutirage', de: 'Bezug', es: 'Consumo de red' },
            'arrow-down',
          ),
          {
            type: 'gauge',
            label: { en: 'Autonomy', fr: 'Autonomie', de: 'Autarkie', es: 'Autonomía' },
            value: snapshot.autonomyRate,
            min: 0,
            max: 100,
            unit: '%',
            color: rateColor(snapshot.autonomyRate),
          },
          {
            type: 'gauge',
            label: {
              en: 'Self-consumption',
              fr: 'Autoconsommation',
              de: 'Eigenverbrauch',
              es: 'Autoconsumo',
            },
            value: snapshot.autoconsumptionRate,
            min: 0,
            max: 100,
            unit: '%',
            color: rateColor(snapshot.autoconsumptionRate),
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: REFRESH_ACTION, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, service }) {
      if (actionKey !== REFRESH_ACTION) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await service.refreshAll();
      return {
        en: 'Data refreshed.',
        fr: 'Données rafraîchies.',
        de: 'Daten aktualisiert.',
        es: 'Datos actualizados.',
      };
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
