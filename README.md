# Cordée

App web (PWA) pour boire moins, à son rythme : un objectif par semaine, un sommet par mois. Installable sur iPhone, Android et ordinateur, utilisable hors ligne.
Aucun serveur, aucune mesure d'audience : les données restent dans le navigateur.
Seul appel externe, si une ville est choisie : la météo d'[Open-Meteo](https://open-meteo.com/) (CC BY 4.0), avec une position arrondie.

- `logic.js` : règles du jeu, sans interface. Tests : `npm test`
- `ciel.js` : position du soleil et météo
- `messages.js` : messages du jour et leurs sources (une citation se recopie mot pour mot de la page indiquée)
- `scene.js` : illustrations SVG ; `app.js` : écrans ; `sw.js` : hors ligne
- Essai local : `python3 -m http.server`, puis http://localhost:8000

**À chaque mise en ligne, changer `VERSION` dans `sw.js`**, sinon les téléphones gardent l'ancienne version.
La nouvelle version apparaît à l'ouverture suivante de l'app.

Règles du projet et méthode de publication : `CLAUDE.md`. Historique : `JOURNAL.md`. Parcours d'écran : `npm run parcours`.
