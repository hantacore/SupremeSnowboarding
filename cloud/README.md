# Serveur en ligne

Un Worker Cloudflare (offre gratuite) : hall of fame, replays (ghosts) et salles temps reel. Client : `web/extras/lib/sbnet.js`.

## Deploiement (une fois)
1. Cloudflare : creer un jeton (My Profile > API Tokens, modele "Edit Cloudflare Workers") et relever l'Account ID.
2. GitHub : Settings > Secrets and variables > Actions, ajouter `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`.
3. Actions > "Deploy serveur Cloudflare" > Run workflow. L'adresse `....workers.dev` est dans le journal.
4. La copier dans `URL_SERVEUR` de `web/extras/lib/sbnet.js`.

Ensuite chaque push sur `main` qui touche `cloud/` redeploie.

## Limites connues
Le navigateur envoie son propre score : un joueur motive peut tricher. 20 entrees par piste et par mode, une par pseudo.
Un compte reserve son pseudo (mot de passe hache PBKDF2, aucune recuperation ; blocage 15 min apres 5 echecs). Les pseudos
non reserves restent libres. La liste des joueurs en ligne et leur piste est visible de tous.

## Spectateurs et parties en cours (v230)
- `WS /salle/<salle>?spec=1` : spectateur en lecture seule (8 au plus, non compte parmi les 16 joueurs, jamais annonce aux joueurs, ses messages sont ignores).
- `/presence` : le client peut ajouter `live` ("c_<id>" course, "k_<id>" concours) a son message ; la liste des joueurs le republie, le lobby retransmet alors la partie sur ses ecrans.
- Apres modification : rien a faire, le push sur `main` redeploie le Worker (workflow `cloud.yml`, secrets Cloudflare requis).

