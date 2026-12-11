# Comwatt

Comwatt solar energy manager (France): production, consumption and grid flows read from the Comwatt cloud.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Comwatt** and click **Install**.

## Configuration

Enter the **e-mail** and **password** of your Comwatt account (go.comwatt.com), then use **Test the connection**. The refresh interval is 5 minutes by default (1 minute minimum). Data comes from the Comwatt cloud, so an Internet connection is required. The service is available in France only. It relies on the web API of go.comwatt.com, which is not officially documented and may change.

## Devices

Open **Discovery** and add your Comwatt box. It exposes four power sensors in watts: solar production, home consumption, power injected into the grid and power drawn from it.

## Scenes and dashboards

- **Trigger** _Solar surplus started_: 50 W or more are now injected into the grid. Variables: `production`, `consumption`, `injection`, `draw`.
- **Trigger** _Grid draw started_: the home now draws 50 W or more from the grid. Same variables.
- **Action** _Refresh Comwatt data_: reads the cloud now and returns the four values as outputs.
- **Widget** _Solar energy_: live production, consumption, injection and draw, plus gauges for autonomy and self-consumption, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-comwatt/issues).
