import type { Chapter } from '@/types/content'

export const ch6: Chapter = {
  id: 'ch6',
  num: 6,
  title: 'Entrées, sorties et redirections',
  subtitle: 'stdin, stdout, stderr, <, >, >>, 2> et 2>&1',
  icon: 'ArrowRightLeft',
  stage: 2,
  lessons: [
    {
      id: 'l6-1',
      title: 'Les trois canaux d’une commande',
      minutes: 10,
      source: 'CM2, pages 22 à 25',
      blocks: [
        {
          type: 'analogy',
          body: 'Imagine une machine à café. Elle a une **trappe d’entrée** où l’on met les grains. Un **bec de sortie** où coule le café. Un **voyant d’alerte** qui s’allume en cas de problème. Et, quand elle a fini, une **petite lumière** verte ou rouge.\n\nUne commande, c’est pareil.',
        },
        {
          type: 'tree',
          title: 'L’anatomie d’une commande',
          lines:
            '                 arguments (arg1 arg2 …)\n                          │\n  clavier ou fichier      ▼\n  ──── stdin (0) ───▶  COMMANDE  ──── stdout (1) ───▶ résultat normal\n                          │\n                          ├────── stderr (2) ───▶ messages d’erreur\n                          │\n                          └── statut de sortie ──▶ le shell ($?)',
          caption: 'Lis de gauche à droite. Les **arguments** règlent la commande. L’**entrée standard** (stdin, numéro 0) apporte le texte à lire. La **sortie standard** (stdout, numéro 1) reçoit le résultat. La **sortie d’erreur** (stderr, numéro 2) reçoit les messages d’erreur. À la fin, le **statut** dit au shell si tout s’est bien passé.',
        },
        {
          type: 'table',
          headers: ['Canal', 'Numéro', 'Par défaut'],
          rows: [
            ['Entrée standard (stdin)', '0', 'Le clavier'],
            ['Sortie standard (stdout)', '1', 'L’écran'],
            ['Sortie d’erreur (stderr)', '2', 'L’écran aussi'],
          ],
        },
        {
          type: 'text',
          title: 'Le statut de sortie',
          body: '**0 veut dire succès**. Tout autre nombre veut dire échec. La variable `$?` contient le statut de la **dernière** commande.',
        },
        {
          type: 'command',
          cmd: 'true; echo "$?"; false; echo "$?"',
          output: '0\n1',
          explain: '**true** réussit toujours (statut 0), **false** échoue toujours (statut 1). Le **;** sépare deux commandes sur la même ligne.',
        },
        {
          type: 'pitfall',
          body: 'C’est l’inverse de ce qu’on attend souvent en programmation : ici **0 = vrai, réussi**, et un nombre différent de 0 = faux, échec.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e6-1',
            prompt: 'Lance `ls` sur un fichier qui n’existe pas, appelé `nulle-part`, puis affiche le **statut de sortie** de cette commande.',
            hints: ['Deux commandes : ls nulle-part, puis echo de la variable du statut.', 'La variable du statut s’écrit $?', 'Tape `ls nulle-part`, puis `echo "$?"`.'],
            solution: 'ls nulle-part\necho "$?"',
            explain: '2 : ls a échoué (« No such file or directory »). Un statut différent de 0 = échec.',
            checks: [{ kind: 'output', equals: '2\n' }, { kind: 'line', includes: '$?' }],
          },
        },
        {
          type: 'text',
          title: 'Le clavier comme entrée',
          body: 'Sans fichier en argument, **cat** recopie son entrée standard sur sa sortie standard. Tape une ligne, Entrée : elle est recopiée. **Ctrl+D** sur une ligne vide termine la saisie.',
        },
        {
          type: 'command',
          cmd: 'cat',
          explain: 'Essaie : tape Linus, Entrée, Ada, Entrée, puis Ctrl+D. Chaque ligne est recopiée à l’écran.',
        },
        {
          type: 'summary',
          points: ['stdin (0) = entrée, stdout (1) = résultat, stderr (2) = erreurs.', 'Statut : 0 = succès, autre = échec. `$?` le montre.', 'Ctrl+D termine une saisie au clavier.'],
        },
      ],
    },
    {
      id: 'l6-2',
      title: 'Lire depuis un fichier : <',
      minutes: 7,
      source: 'CM2, pages 26 et 27',
      blocks: [
        {
          type: 'command',
          cmd: 'sort < names.txt',
          tips: { sort: 'Trie les lignes qu’il lit.', '<': 'Le shell branche le fichier sur l’entrée standard.', 'names.txt': 'Le fichier qui sert d’entrée.' },
          explain: '`< names.txt` : c’est le **shell** qui ouvre le fichier et le branche sur l’entrée standard de sort. Le résultat trié va toujours à l’écran, par la sortie standard.',
        },
        {
          type: 'analogy',
          body: 'Le `<` est comme un entonnoir : il verse le contenu du fichier dans la trappe d’entrée de la commande, à la place du clavier.',
        },
        {
          type: 'command',
          cmd: 'head -n 2 < names.txt',
          explain: '**-n 2** reste un argument : il règle combien de lignes garder. **< names.txt** fournit le texte à lire. Résultat : Linus et Ada.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e6-2',
            prompt: 'Trie les noms de `names.txt` en les donnant à `sort` par son **entrée standard**, avec une redirection.',
            hints: ['La redirection d’entrée s’écrit <', 'La commande, puis <, puis le fichier.', 'Tape `sort < names.txt`.'],
            solution: 'sort < names.txt',
            explain: '`sort names.txt` donne le même résultat, mais là c’est sort qui ouvre le fichier lui-même. Avec <, c’est le shell.',
            checks: [{ kind: 'output', equals: 'Ada\nGrace\nLinus\n' }, { kind: 'line', includes: '<' }],
          },
        },
        {
          type: 'summary',
          points: ['`commande < fichier` : le fichier remplace le clavier.', 'C’est le shell qui ouvre le fichier.'],
        },
      ],
    },
    {
      id: 'l6-3',
      title: 'Écrire dans un fichier : > et >>',
      minutes: 9,
      source: 'CM2, pages 28 et 29',
      blocks: [
        {
          type: 'command',
          cmd: 'sort < names.txt > sorted.txt',
          explain: '`> sorted.txt` branche la sortie standard sur un fichier. Le shell **crée** le fichier, ou **remplace** son contenu s’il existe déjà. Rien ne s’affiche à l’écran.',
        },
        {
          type: 'command',
          cmd: "echo 'Zoé' >> sorted.txt",
          explain: '`>>` **ajoute** à la fin du fichier, sans effacer ce qui y était.',
        },
        {
          type: 'table',
          headers: ['Opérateur', 'Effet sur le fichier'],
          rows: [
            ['`>`', 'Le crée, ou **remplace** son contenu'],
            ['`>>`', 'Le crée, ou **ajoute** à la fin'],
          ],
        },
        {
          type: 'analogy',
          body: '`>` c’est une page blanche : on efface et on recommence. `>>` c’est continuer d’écrire en bas de la page.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e6-3',
            prompt: 'Enregistre les noms de `names.txt` **triés** dans un nouveau fichier `sorted.txt`. Puis **ajoute** la ligne `Zoé` à la fin de `sorted.txt`.',
            hints: ['Première commande : sort, avec < pour l’entrée et > pour la sortie.', 'Deuxième commande : echo, avec >> pour ajouter.', "Tape `sort < names.txt > sorted.txt`, puis `echo 'Zoé' >> sorted.txt`."],
            solution: "sort < names.txt > sorted.txt\necho 'Zoé' >> sorted.txt",
            explain: 'Vérifie avec `cat sorted.txt` : Ada, Grace, Linus, puis Zoé tout en bas.',
            checks: [{ kind: 'content', path: '~/sorted.txt', equals: 'Ada\nGrace\nLinus\nZoé\n' }],
          },
        },
        {
          type: 'summary',
          points: ['`>` remplace, `>>` ajoute.', 'Le fichier est créé s’il n’existe pas.'],
        },
      ],
    },
    {
      id: 'l6-4',
      title: 'Les erreurs : 2>, 2>&1 et /dev/null',
      minutes: 12,
      source: 'CM2, pages 30 et 31 ; TP partie 6',
      blocks: [
        {
          type: 'text',
          body: 'Les messages d’erreur passent par un canal à part : **stderr**, le numéro 2. Avec `>`, tu rediriges seulement la sortie normale. Pour les erreurs, il faut écrire `2>`.',
        },
        {
          type: 'command',
          cmd: "find /home -name '*.txt' > matches.txt 2> errors.txt",
          explain: 'Les résultats vont dans matches.txt, les messages « Permission denied » vont dans errors.txt. L’écran reste vide.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e6-4',
            prompt: 'Cherche les fichiers `.txt` dans `/home`. Envoie les **résultats** dans `matches.txt` et les **erreurs** dans `errors.txt`.',
            hints: ["La recherche : find /home -name '*.txt'", 'Résultats avec >, erreurs avec 2>.', "Tape `find /home -name '*.txt' > matches.txt 2> errors.txt`."],
            solution: "find /home -name '*.txt' > matches.txt 2> errors.txt",
            explain: 'Fais `cat errors.txt` : tu y trouves le refus d’entrer chez Bob. `cat matches.txt` : les fichiers trouvés.',
            checks: [
              { kind: 'content', path: '~/matches.txt', includes: '/home/alice/names.txt' },
              { kind: 'content', path: '~/errors.txt', includes: 'Permission denied' },
            ],
          },
        },
        {
          type: 'text',
          title: 'Les redirections se lisent de gauche à droite',
          body: '`2>&1` veut dire : « envoie les erreurs (2) **là où va la sortie normale (1) à cet instant** ». L’ordre compte donc.',
        },
        {
          type: 'table',
          headers: ['Commande', 'stdout va…', 'stderr va…'],
          rows: [
            ['`ls notes.txt missing > all.txt 2>&1`', 'dans all.txt', 'dans all.txt'],
            ['`ls notes.txt missing 2>&1 > out.txt`', 'dans out.txt', 'à l’écran'],
          ],
        },
        {
          type: 'analogy',
          body: 'Dans la deuxième ligne, au moment de `2>&1`, la sortie normale va encore à l’écran. Les erreurs sont donc branchées sur l’écran. Ensuite, `> out.txt` déplace la sortie normale, mais les erreurs ne la suivent pas : elles restent à l’écran.',
        },
        {
          type: 'text',
          title: 'La poubelle : /dev/null',
          body: '`/dev/null` est un fichier spécial : tout ce qu’on y écrit disparaît. `2>/dev/null` sert donc à **faire taire les messages d’erreur**. C’est très utilisé avec find, dans ton TP.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e6-5',
            prompt: 'Cherche les fichiers `.txt` dans `/home`, en **faisant disparaître** les messages d’erreur.',
            hints: ['Les erreurs passent par le canal 2.', 'On les envoie dans le fichier spécial /dev/null.', "Tape `find /home -name '*.txt' 2>/dev/null`."],
            solution: "find /home -name '*.txt' 2>/dev/null",
            explain: 'Plus de « Permission denied » : les erreurs sont parties à la poubelle. Les résultats, eux, s’affichent normalement.',
            checks: [{ kind: 'output', includes: '/home/alice/names.txt' }, { kind: 'line', includes: '/dev/null' }],
          },
        },
        {
          type: 'choice',
          id: 'c6-1',
          question: '`a > out.txt` redirige-t-il aussi les messages d’erreur ?',
          options: ['Oui, tout va dans out.txt', 'Non, il faut 2> pour les erreurs'],
          answer: 1,
          explain: '`>` ne concerne que la sortie standard (1). Les erreurs (2) s’affichent toujours à l’écran, sauf avec `2>` ou `2>&1`.',
        },
        {
          type: 'summary',
          points: ['`2>` redirige les erreurs.', '`> fichier 2>&1` : tout dans le même fichier (dans cet ordre !).', '`2>/dev/null` : faire taire les erreurs.'],
        },
      ],
    },
    {
      id: 'l6-5',
      title: 'Le piège du fichier vidé',
      minutes: 5,
      source: 'CM2, page 32',
      blocks: [
        {
          type: 'command',
          cmd: 'sort names.txt > names.txt',
          explain: 'On voudrait trier names.txt « sur place ». Résultat : **names.txt devient vide** !',
        },
        {
          type: 'text',
          body: 'Pourquoi ? Le **shell prépare les redirections avant** de lancer la commande. Il ouvre names.txt pour l’écriture avec `>`, ce qui le **vide**. Quand sort démarre, il n’y a plus rien à lire.',
        },
        {
          type: 'tip',
          body: 'La règle de ton cours : écrire dans un **autre fichier**, vérifier le résultat, puis seulement remplacer l’original si besoin.',
        },
        {
          type: 'choice',
          id: 'c6-2',
          question: 'Après `sort names.txt > names.txt`, que contient names.txt ?',
          options: ['Les noms triés', 'Les noms dans l’ordre d’origine', 'Rien, il est vide'],
          answer: 2,
          explain: 'Le shell a vidé le fichier avant que sort ne le lise.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e6-6',
            prompt: 'Trie `names.txt` **sans le casser** : enregistre le résultat dans `names-sorted.txt`.',
            hints: ['Il faut écrire dans un fichier différent du fichier lu.', 'sort names.txt, puis > vers le nouveau fichier.', 'Tape `sort names.txt > names-sorted.txt`.'],
            solution: 'sort names.txt > names-sorted.txt',
            explain: 'names.txt est intact, et names-sorted.txt contient la version triée.',
            checks: [
              { kind: 'content', path: '~/names-sorted.txt', equals: 'Ada\nGrace\nLinus\n' },
              { kind: 'content', path: '~/names.txt', equals: 'Linus\nAda\nGrace\n' },
            ],
          },
        },
        {
          type: 'summary',
          points: ['Le shell ouvre (et vide) le fichier de sortie **avant** de lancer la commande.', 'Ne jamais lire et écrire le même fichier dans une seule commande.'],
        },
      ],
    },
  ],
}
