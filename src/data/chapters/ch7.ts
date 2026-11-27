import type { Chapter } from '@/types/content'

export const ch7: Chapter = {
  id: 'ch7',
  num: 7,
  title: 'Les tubes (pipes)',
  subtitle: 'Brancher les commandes entre elles avec |',
  icon: 'Workflow',
  stage: 2,
  lessons: [
    {
      id: 'l7-1',
      title: 'Brancher deux commandes',
      minutes: 8,
      source: 'CM2, pages 34 à 36',
      blocks: [
        {
          type: 'text',
          body: 'Jusqu’ici, une commande lisait un fichier ou le clavier, et écrivait à l’écran ou dans un fichier. Le **tube** `|` (pipe) permet à une commande d’utiliser **directement** le résultat d’une autre.',
        },
        {
          type: 'analogy',
          body: 'Doug McIlroy, un des créateurs d’Unix, voulait relier les programmes comme des **tuyaux d’arrosage** : ce qui sort de l’un entre dans l’autre. Chaque outil fait une petite tâche, et on les assemble.',
        },
        {
          type: 'command',
          cmd: "grep ' ERROR ' < app.log | wc -l",
          tips: { grep: 'Garde les lignes d’erreur.', '|': 'Le tube : la sortie de grep devient l’entrée de wc.', wc: 'Compte.', '-l': 'Compte les lignes.' },
          output: '3',
          explain: 'grep lit les 4 lignes du journal et garde les 3 lignes d’erreur. Ces 3 lignes passent dans le tube, et `wc -l` les compte : **3**.',
        },
        {
          type: 'tree',
          lines: ' app.log ──▶ grep \' ERROR \' ──│──▶ wc -l ──▶ écran : 3\n  4 lignes        3 lignes    tube',
          caption: 'Lis de gauche à droite : la **sortie standard** de grep est branchée sur l’**entrée standard** de wc. Aucun fichier intermédiaire n’est créé.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e7-1',
            prompt: 'Compte combien de fichiers et dossiers contient `documents`, en branchant `ls` sur `wc -l`.',
            hints: ['ls documents liste le contenu.', 'Le tube | envoie ce résultat à wc -l.', 'Tape `ls documents | wc -l`.'],
            solution: 'ls documents | wc -l',
            explain: '2 éléments. Quand sa sortie va dans un tube, ls écrit un nom par ligne, ce qui permet de compter.',
            checks: [{ kind: 'output', equals: '2\n' }, { kind: 'line', includes: '|' }],
          },
        },
        {
          type: 'summary',
          points: ['`a | b` : la sortie standard de a devient l’entrée standard de b.', 'Chaque outil fait une petite tâche, le tube les assemble.'],
        },
      ],
    },
    {
      id: 'l7-2',
      title: 'Un pipeline pas à pas',
      minutes: 12,
      source: 'CM2, pages 37 et 38',
      blocks: [
        {
          type: 'text',
          body: 'Objectif du cours : à partir du journal, **compter chaque code d’erreur** et les classer du plus fréquent au moins fréquent. On construit la chaîne une étape à la fois.',
        },
        {
          type: 'text',
          title: 'Étape 1 : extraire le code',
          body: '**cut** garde certains morceaux de chaque ligne. `-d \' \'` dit que les champs sont séparés par un espace (delimiter). `-f 3` garde le 3e champ (field) : le code.',
        },
        {
          type: 'command',
          cmd: "grep ' ERROR ' app.log | cut -d ' ' -f 3",
          output: 'DISK_FULL\nTIMEOUT\nDISK_FULL',
          explain: 'grep garde les erreurs, cut garde le code.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e7-2',
            prompt: 'Affiche **seulement le code** (3e champ) de chaque ligne d’erreur de `app.log`.',
            hints: ["D’abord grep ' ERROR ' app.log, puis un tube.", "Après le tube : cut, avec -d ' ' et -f 3.", "Tape `grep ' ERROR ' app.log | cut -d ' ' -f 3`."],
            solution: "grep ' ERROR ' app.log | cut -d ' ' -f 3",
            explain: 'Il reste trois codes, un par ligne.',
            checks: [{ kind: 'output', equals: 'DISK_FULL\nTIMEOUT\nDISK_FULL\n' }],
          },
        },
        {
          type: 'text',
          title: 'Étape 2 : compter et classer',
          body: '**uniq -c** compte les lignes identiques **qui se suivent**. Il faut donc d’abord **trier** pour les regrouper. Puis `sort -nr` classe par nombre (n), du plus grand au plus petit (r).',
        },
        {
          type: 'command',
          cmd: "grep ' ERROR ' app.log | cut -d ' ' -f 3 | sort | uniq -c | sort -nr",
          output: '      2 DISK_FULL\n      1 TIMEOUT',
          explain: 'Cinq outils, une seule ligne. DISK_FULL arrive 2 fois, TIMEOUT 1 fois.',
        },
        {
          type: 'pitfall',
          body: 'Sans le premier `sort`, uniq verrait DISK_FULL, TIMEOUT, DISK_FULL : les deux DISK_FULL ne se suivent pas, il les compterait séparément.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e7-3',
            prompt: 'Construis la chaîne complète : **compte chaque code d’erreur** de `app.log` et classe-les du plus fréquent au moins fréquent.',
            hints: ['Pars de la commande de l’exercice précédent.', 'Ajoute : | sort | uniq -c | sort -nr', "Tape `grep ' ERROR ' app.log | cut -d ' ' -f 3 | sort | uniq -c | sort -nr`."],
            solution: "grep ' ERROR ' app.log | cut -d ' ' -f 3 | sort | uniq -c | sort -nr",
            explain: 'C’est le pipeline phare de ton CM2. Retiens l’ordre : filtrer, extraire, trier, compter, classer.',
            checks: [{ kind: 'output', equals: '      2 DISK_FULL\n      1 TIMEOUT\n' }],
          },
        },
        {
          type: 'summary',
          points: ["`cut -d ' ' -f 3` : garder le 3e champ.", '`sort | uniq -c` : regrouper puis compter.', '`sort -nr` : classer du plus grand au plus petit.'],
        },
      ],
    },
    {
      id: 'l7-3',
      title: 'tee, et les chaînes avec < | >',
      minutes: 8,
      source: 'CM2, pages 39 à 41',
      blocks: [
        {
          type: 'analogy',
          body: '**tee** tient son nom d’un raccord de plomberie en forme de T : l’eau part dans deux directions. tee envoie le texte à la fois **dans un fichier** et **à l’écran**.',
        },
        {
          type: 'command',
          cmd: 'sort names.txt | tee sorted.txt',
          explain: 'Les noms triés s’affichent, et sont aussi enregistrés dans sorted.txt.',
        },
        {
          type: 'command',
          cmd: 'sort < names.txt | head -n 2 > first-two.txt',
          explain: '`<` choisit le fichier d’entrée. `|` relie les commandes. `>` choisit le fichier de sortie. Et `-n 2` reste un argument de head. Résultat : first-two.txt contient Ada et Grace.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e7-4',
            prompt: 'Enregistre dans `first-two.txt` les **deux premiers noms** de `names.txt` **après tri**, en une seule ligne de commande.',
            hints: ['sort, puis un tube vers head -n 2.', 'À la fin, > first-two.txt.', 'Tape `sort < names.txt | head -n 2 > first-two.txt`.'],
            solution: 'sort < names.txt | head -n 2 > first-two.txt',
            explain: '`sort names.txt | head -n 2 > first-two.txt` marchait aussi.',
            checks: [{ kind: 'content', path: '~/first-two.txt', equals: 'Ada\nGrace\n' }],
          },
        },
        {
          type: 'choice',
          id: 'c7-1',
          question: 'Quel opérateur ajoute à la fin d’un fichier ?',
          options: ['>', '>>', '|'],
          answer: 1,
          explain: '`>>` ajoute. `>` remplace. `|` relie deux commandes.',
        },
        {
          type: 'choice',
          id: 'c7-2',
          question: 'Que relie `a | b` ?',
          options: ['La sortie standard de a à l’entrée standard de b', 'Les erreurs de a à b', 'Le fichier a au fichier b'],
          answer: 0,
          explain: 'Le tube ne transporte que la sortie standard. Les erreurs de a vont toujours à l’écran.',
        },
        {
          type: 'summary',
          points: ['`tee fichier` : à l’écran et dans le fichier.', '`<` entrée, `|` relie, `>` sortie : on peut tout combiner.'],
        },
      ],
    },
    {
      id: 'l7-4',
      title: 'Le statut d’un tube : pipefail',
      minutes: 6,
      source: 'CM2, pages 42 et 43',
      blocks: [
        {
          type: 'text',
          body: 'Par défaut, Bash donne comme statut d’un tube celui de la **dernière** commande. Si une commande du milieu échoue, on ne le voit pas.',
        },
        {
          type: 'command',
          cmd: 'false | sort; echo "$?"',
          output: '0',
          explain: 'false a échoué, mais sort a réussi : le statut est 0.',
        },
        {
          type: 'text',
          body: 'Avec `set -o pipefail`, le tube échoue dès qu’une de ses commandes échoue.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e7-5',
            prompt: 'Active l’option **pipefail**, puis lance `false | sort` et affiche son statut.',
            hints: ['L’option s’active avec set -o pipefail.', 'Ensuite : false | sort, puis echo "$?" (tu peux les mettre sur une ligne avec ;).', 'Tape `set -o pipefail`, puis `false | sort; echo "$?"`.'],
            solution: 'set -o pipefail\nfalse | sort; echo "$?"',
            explain: 'Cette fois, le statut est 1 : l’échec de false n’est plus caché.',
            checks: [{ kind: 'output', equals: '1\n' }, { kind: 'line', includes: 'false | sort' }],
          },
        },
        {
          type: 'summary',
          points: [
            'Sans option, le statut d’un tube = celui de la dernière commande.',
            '`set -o pipefail` : le tube échoue si une commande échoue.',
            'Résumé du CM2 : observer les ressources, trouver avec find et grep, rediriger les flux, combiner avec des tubes.',
          ],
        },
      ],
    },
  ],
}
