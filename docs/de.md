# Comwatt

Comwatt-Solarmanager (Frankreich): Erzeugung, Verbrauch und Netzaustausch, gelesen aus der Comwatt-Cloud.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **Comwatt** und klicken Sie auf **Installieren**.

## Konfiguration

Geben Sie **E-Mail** und **Passwort** Ihres Comwatt-Kontos (go.comwatt.com) ein und nutzen Sie dann **Verbindung testen**. Das Aktualisierungsintervall beträgt standardmäßig 5 Minuten (mindestens 1 Minute). Die Daten stammen aus der Comwatt-Cloud, eine Internetverbindung ist daher nötig. Der Dienst ist nur in Frankreich verfügbar. Er nutzt die Web-API von go.comwatt.com, die nicht offiziell dokumentiert ist und sich ändern kann.

## Geräte

Öffnen Sie **Erkennung** und fügen Sie Ihre Comwatt-Box hinzu. Sie liefert vier Leistungssensoren in Watt: Solarerzeugung, Hausverbrauch, ins Netz eingespeiste und aus dem Netz bezogene Leistung.

## Szenen und Dashboards

- **Auslöser** _Solarüberschuss beginnt_: Es werden nun 50 W oder mehr ins Netz eingespeist. Variablen: `production`, `consumption`, `injection`, `draw`.
- **Auslöser** _Netzbezug beginnt_: Das Haus bezieht nun 50 W oder mehr aus dem Netz. Gleiche Variablen.
- **Aktion** _Comwatt-Daten aktualisieren_: liest die Cloud jetzt und liefert die vier Werte als Ausgaben.
- **Widget** _Solarenergie_: Erzeugung, Verbrauch, Einspeisung und Bezug live, Anzeigen für Autarkie und Eigenverbrauch sowie eine Schaltfläche zum Aktualisieren.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-comwatt/issues).
