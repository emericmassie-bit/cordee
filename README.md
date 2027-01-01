# Cordée

App web (PWA) pour suivre ses jours sans alcool, installable sur iPhone et utilisable hors ligne.
Aucun serveur, aucune mesure d'audience : les données restent dans le navigateur.

- `logic.js` : règles du jeu, sans interface. Tests : `npm test`
- `scene.js` : illustrations SVG ; `app.js` : écrans ; `sw.js` : hors ligne
- Essai local : `python3 -m http.server`, puis http://localhost:8000

**À chaque mise en ligne, changer `VERSION` dans `sw.js`**, sinon les téléphones gardent l'ancienne version.
La nouvelle version apparaît à l'ouverture suivante de l'app.
