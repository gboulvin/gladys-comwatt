# Comwatt

Gestionnaire d'énergie solaire Comwatt (France) : production, consommation et échanges avec le réseau, lus depuis le cloud Comwatt.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes, cherchez **Comwatt** et cliquez sur **Installer**.

## Configuration

Saisissez l'**e-mail** et le **mot de passe** de votre compte Comwatt (go.comwatt.com), puis utilisez **Tester la connexion**. L'intervalle de rafraîchissement est de 5 minutes par défaut (1 minute minimum). Les données viennent du cloud Comwatt : une connexion Internet est nécessaire. Le service n'est disponible qu'en France. Il s'appuie sur l'API web de go.comwatt.com, non documentée officiellement et susceptible de changer.

## Appareils

Ouvrez **Découverte** et ajoutez votre box Comwatt. Elle expose quatre capteurs de puissance en watts : production solaire, consommation de la maison, puissance injectée sur le réseau et puissance soutirée.

## Scènes et tableaux de bord

- **Déclencheur** _Surplus solaire démarré_ : 50 W ou plus sont maintenant injectés sur le réseau. Variables : `production`, `consumption`, `injection`, `draw`.
- **Déclencheur** _Soutirage réseau démarré_ : la maison soutire maintenant 50 W ou plus du réseau. Mêmes variables.
- **Action** _Rafraîchir les données Comwatt_ : lit le cloud maintenant et renvoie les quatre valeurs en sorties.
- **Widget** _Énergie solaire_ : production, consommation, injection et soutirage en direct, jauges d'autonomie et d'autoconsommation, bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-comwatt/issues).
