# Serveur en ligne

Un Worker Cloudflare (offre gratuite) : hall of fame, replays (ghosts) et salles temps reel. Client : `web/extras/lib/sbnet.js`.

## Deploiement (une fois)
1. Cloudflare : creer un jeton (My Profile > API Tokens, modele "Edit Cloudflare Workers") et relever l'Account ID.
2. GitHub : Settings > Secrets and variables > Actions, ajouter `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`.
3. Actions > "Deploy serveur Cloudflare" > Run workflow. L'adresse `....workers.dev` est dans le journal.
4. La copier dans `URL_SERVEUR` de `web/extras/lib/sbnet.js`.

Ensuite chaque push sur `main` qui touche `cloud/` redeploie.

## Limites connues
Le navigateur envoie son propre score : un joueur motive peut tricher. 20 entrees par piste et par mode, une par pseudo
(le pseudo n'est pas protege).
