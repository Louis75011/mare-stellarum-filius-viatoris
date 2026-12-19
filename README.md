# Mare Stellarum : Filius Viatoris

Jeu de rôle d'action en 2,5D, dans l'esprit des vieux jeux de rôle japonais d'exploration de la mer des étoiles. Un fils d'aventurier de l'espace, recueilli par un village de Terra Nova, parcourt cinq mondes (village, cité marchande, forêt, ruines d'une cité ancienne, vaisseau échoué), de la carte au combat en temps réel, jusqu'au gardien final dans l'espace. Aventure courte : environ une heure à une heure et demie.

Jeu de fan non officiel, sans lien avec Star Ocean ni ses éditeurs. Aucun nom, lieu ni capacité des jeux d'origine n'est repris.

- En ligne : https://mare-stellarum-filius-viatoris.vercel.app
- Un joueur (jusqu'à trois compagnons en rotation) ou deux joueurs en combat.
- Clavier, manette (Steam Deck compris), écran tactile.

## Jouer en local

Site statique, sans compilation :

```bash
npx serve .
```

ou n'importe quel serveur de fichiers (le service worker demande http ou https).

## Ce qu'il y a dedans

- Cinq mondes, cinq gardiens, un gardien final dans l'espace.
- Combat en temps réel : jauge d'Ardeur, trois techniques par compagnon, garde, esquive, ordres aux alliés.
- Compétences à acquérir et à monter, production (cuisine, forge, alchimie, écriture, musique), équipement, bestiaire.
- Veillées : actions privées entre compagnons, liens et plusieurs fins courtes.
- Sauvegarde automatique, code de sauvegarde, records, menu Pause commun aux jeux de la salle.

## Contrôles

Voir le menu Pause (Échap) et l'écran de commandes. Résumé : flèches ou Z/Q/S/D pour bouger, Espace pour agir et attaquer, K technique, L garde, Tab menu.

## Contrôle

```bash
node outils/controle.mjs      # syntaxe, données, accessibilité, pages, manette, téléphone, hors ligne
node outils/acces.mjs         # accessibilité de chaque ville, porte, personnage, coffre, gardien
node outils/valider_donnees.mjs
node outils/simuler.mjs 10    # combats simulés contre les gardiens
```

Ils s'appuient sur Playwright (navigateur invisible, sans son), installé dans `~/outils/arx-playwright`.

## Structure

`js/donnees.js` (constantes, objets, recettes), `monstres.js`, `cartes.js`, `moteur.js`, `rendu.js`, `sauvegarde.js`, `audio.js`, `carte.js`, `combat.js`, `combat_scene.js`, `menus.js`, `recit.js`, `aide.js`, `extras.js`. Le socle commun (`socle.js`, `intro.js`, `tactile.js`) est copié depuis le dossier `jeux/`.

Licence : voir `LICENSE`.
