# Steam Deck (v188)

## Ce que fait le jeu
- La manette est choisie parmi tous les peripheriques : une manette "standard" (manette virtuelle Steam) passe avant la manette brute, les claviers/souris/trackpads virtuels sont ignores.
- **Profil Deck brut** (detecte quand le navigateur expose le Deck sans Steam Input, typiquement Firefox en mode Bureau) : A/B/X/Y = boutons 3/4/5/6, LB/RB = 7/8, Back/Start = 11/12, clics des sticks = 14/15, croix = 16..19, gachettes = axes 9 (gauche, frein) et 8 (droite, changement de sens), stick droit = axes 2/3. L'indicateur "Manette" en haut affiche `[profil Deck]` ; J ou un toucher sur cette ligne ouvre l'assistant de configuration si une touche ne correspond pas.
- **Menus** (accueil, carte du lobby) : croix ou stick gauche = fleches, A ou Start = Entree, B = Echap.

## Reglages cote Steam (a faire une fois)
- **Mode Jeu** : ajouter le navigateur comme jeu non-Steam, puis Manette > Disposition : choisir le modele **Manette** (ou "Manette avec trackpad souris"), pas "Navigateur web" ni "Bureau". Avec ces dispositions Steam transforme les sticks en souris et le navigateur ne voit aucune manette. Avec le modele Manette, le navigateur recoit la "Steam Virtual Gamepad" (mapping standard).
- Chrome / Chromium est plus fiable que Firefox en mode Jeu (menus et entrees).
- **Navigateur Flatpak** (installe depuis Discover) : il faut autoriser l'acces aux peripheriques, une fois, dans un terminal du mode Bureau :
  `flatpak override --user --filesystem=/run/udev:ro org.mozilla.firefox` (Chrome : `com.google.Chrome`, Edge : `com.microsoft.Edge`), puis relancer le navigateur.
- **Mode Bureau** : la disposition Bureau de Steam peut rester active ; le jeu lit alors la manette brute (profil Deck ci-dessus).

Sources : doc Microsoft Edge/Steam Deck (flatpak /run/udev + modele Manette), bugs Mozilla 1784381 et 1645955 (Flatpak), mapping brut SDL du Steam Deck (face 3-6, croix 16-19, gachettes en axes 8/9).
Non verifie sur un vrai Deck : l'ordre exact A/B/X/Y et haut/bas/gauche/droite du profil brut vient de la base SDL ; en cas d'ecart, l'assistant J le corrige.
