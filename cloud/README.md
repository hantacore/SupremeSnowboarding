# Serveur en ligne

Un Worker Cloudflare (offre gratuite) : hall of fame, replays (ghosts) et salles temps reel. Client : `web/extras/lib/sbnet.js`.

## Deploiement (une fois)
1. Tableau de bord Cloudflare > Workers & Pages > Create > Import a repository > SupremeSnowboarding.
2. Nom du projet : `supreme-snowboarding` ; Root directory : `cloud` ; Deploy command : `npx wrangler deploy`.
3. Copier l'adresse `https://supreme-snowboarding.<compte>.workers.dev` dans `URL_SERVEUR` de `sbnet.js`.

Ensuite chaque push sur `main` redeploie.

## Limites connues
Le navigateur envoie son propre score : un joueur motive peut tricher. 20 entrees par piste et par mode, une par pseudo
(le pseudo n'est pas protege).
