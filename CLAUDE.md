# Cordée : mémoire du projet

App web (PWA) qui aide à suivre ses jours sans alcool, façon ascension du mont Blanc. HTML, CSS et modules JS simples : ni framework, ni compilation, ni dépendance.
En ligne : https://emericmassie-bit.github.io/cordee/ (GitHub Pages, branche `main`, racine).
Lis aussi `JOURNAL.md` : versions publiées et points ouverts.

**Ce dépôt est public.** N'y mets aucune information personnelle : nom, adresse, habitudes, captures d'écran de téléphone.

## Conversations
Une conversation par sujet : 5.0 Principale (décisions, priorités), 5.1 Correctifs et affichage, 5.2 Améliorations, 5.3 Nouvelles fonctionnalités, 5.4 Messages du jour, puis 5.5 et suivantes pour une grosse nouveauté.
Si une demande relève d'un autre sujet, dis-le en une phrase ; traite-la si la personne préfère rester ici.

## Fichiers
- `logic.js` : règles du jeu, pures et testées (`compute`, `sanitize`, `newState`, `platform`…)
- `app.js` : écrans et actions (`ACT` pour les clics, `FORM` pour les formulaires), boîtes `sheet()` et `full()`
- `scene.js` : dessins SVG ; `ciel.js` : soleil et météo Open-Meteo ; `messages.js` : message du jour et sources
- `boulets.js` : les Boulets, bouteilles satiriques (personnages, phrases, dessins)
- `jeux.js` : les quatre mini-jeux du soir ; tirage, essais et bouchons sont dans `logic.js`
- `defis.js` : guide animé de chaque défi du jour, au même rang que `QUESTS` dans `logic.js` ; recettes et dessins
- `sw.js` : hors ligne et livraison des mises à jour ; `style.css` : clair et sombre

## Règles décidées
- Français, tutoiement, tournures non genrées, ton encourageant, jamais culpabilisant.
- Validation du jour à partir de 21 h ; un jour passé se valide à toute heure. Un oubli ne casse pas la série.
- Un écart remet la série à zéro, mais garde niveau, badges et altitude.
- Données seulement sur le téléphone : pas de compte, pas de mesure d'audience. Seul appel externe : la météo, avec une position arrondie.
- L'encadré « Besoin d'aide » (sevrage, 15, 112, Alcool Info Service) reste dans « Moi ».
- Les Boulets : on se moque de l'alcool et de ses arguments, jamais des gens. Ni marque, ni dessin appétissant, ni promesse de santé. Absents les jours d'écart et de « J'ai envie de boire » ; masquables dans « Moi ».
- Mini-jeux : facultatifs, deux essais par jour sobre, l'essai compte dès le lancement. Un échec ne touche jamais la journée. Une victoire donne un bouchon (jamais d'XP), les bouchons débloquent des tenues.
- Défi du jour : un appui ouvre son guide, jamais une validation directe. « Défi relevé » ou « C'est déjà fait » le valide. Recettes sans aucun alcool, sans nom ni allure de cocktail alcoolisé.
- Messages : une citation est recopiée mot pour mot d'une page réellement lue, avec auteur et lien ; traduite, elle est marquée. Un fait médical ou chiffré a une source et reste prudent. Ne jamais inventer une citation. Contrôle : `node tests/citations.mjs DOSSIER`.

## Pièges connus
- **`VERSION` dans `sw.js` change à chaque mise en ligne de l'app**, et tout nouveau fichier servi s'ajoute à `FILES`. Sinon les téléphones gardent l'ancienne version. Inutile si seuls la documentation ou les tests changent.
- **Des personnes ont déjà des données** dans `localStorage` (`cordee.v1`). Ne change pas le format sans reprise, et passe par `sanitize()`.
- **iPhone, app installée** : iOS ne dessine rien dans les 62 points du bas (bug WebKit 313800), sauf le fond de `html` et `body`. Ne place aucun contenu dans cette bande : voir `fitScreen()`, `.short`, `.tall` et `--edge`. Le bug ne se reproduit pas dans Chromium : demande une capture.
- `#confetti` change de parent pour passer au-dessus des boîtes : garde la référence `canvas`.
- La politique de sécurité (CSP) d'`index.html` bloque tout nouvel hôte externe non déclaré.

## Tester
- `npm test` : règles, en une seconde.
- `npm run parcours` : tous les parcours d'écran, environ une minute ; `npm run parcours message` pour un seul. Playwright est déjà installé dans l'environnement cloud. Ajoute ou adapte un parcours pour tout nouveau comportement, et relis les captures.

## Mettre en ligne
1. Avant de commencer, puis avant de publier : `git fetch origin main && git merge --ff-only origin/main` (ou une fusion normale si tu as des commits). Une autre conversation a pu publier. Jamais de force-push.
2. Tests et parcours verts, `VERSION` augmentée, une ligne ajoutée à `JOURNAL.md`.
3. La personne doit avoir demandé ou accepté le changement. Ensuite, commit et push sur `main`, sans pull request : c'est le fonctionnement choisi. Push sur une branche à part seulement pour un travail inachevé.
4. Attends que `sw.js` en ligne porte la nouvelle version, puis compare les fichiers en ligne avec les fichiers locaux.
5. Annonce le résultat simplement, avec ce qui n'a pas pu être vérifié. La mise à jour arrive après une ou deux réouvertures de l'app.
