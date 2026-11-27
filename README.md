# Racine · Apprendre Unix pas à pas

Application de révision du cours NUnix (L3 MIAGE, Université de Rennes).
100 % frontend : Vue 3, TypeScript, Vite, Pinia, Tailwind CSS.

## Lancer en local

1. Installer Node.js 20 ou plus récent.
2. Dans ce dossier : `npm install`
3. Lancer : `npm run dev`, puis ouvrir l'adresse affichée (souvent http://localhost:5173).

## Autres commandes

- `npm test` : lance les tests (simulateur et exercices).
- `npm run build` : construit la version finale dans `dist/`.
- `npm run preview` : affiche la version construite.

## Organisation

- `src/sim/` : le terminal simulé (système de fichiers, lecteur de commandes, commandes).
- `src/data/chapters/` : le contenu des leçons et des exercices.
- `src/data/commands.ts` : les fiches du mémo et de `man`.
- `src/components/`, `src/views/` : l'interface.

## Étapes

- Étape 1 : socle, terminal simulé, chapitres 0 à 3 (CM1).
- Étape 2 (cette version) : chapitres 4 à 7 (CM2), TD1 exercices 1, 2 et 6, TP1-2 parties 1 à 4 et 6.
- Étape 3 : scripts Bash (CM3), TD exercices 3 à 5, TP parties 5 et 7.
- Étape 4 : quiz, flashcards, mode hors connexion, déploiement Vercel.

## Fichiers du TP

Racine fournit sa propre version de tp-files.zip (prog1.c, prog2.c, d1, d2, Makefile).
prog1 recopie l'entrée en majuscules jusqu'au caractère % ; prog2 extrait la i-ème partie
d'un texte découpé par %. Les vrais programmes du TP peuvent être différents.
