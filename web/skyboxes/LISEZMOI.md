# Skyboxes (cubemaps) du jeu

Un dossier par monde et ambiance : <monde>_<ambiance>/ avec 6 faces carrees px, nx, py, ny, pz, nz (convention three.js, la meme que celle des zips que vous m'envoyez).
py = ciel (haut), ny = sol (bas, stocke seulement en 256 px dans le jeu). Les tailles varient : 1024, 2048 ou 4096 selon l'ambiance.
Les images sont celles embarquees dans le jeu (donc deja retouchees : nettete et leger grain ajoutes a l'integration).
Pour les remplacer : renvoyez un dossier avec les 6 faces (memes noms), je reconstruis le skybox.
