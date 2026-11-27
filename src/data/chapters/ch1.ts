import type { Chapter } from '@/types/content'

export const ch1: Chapter = {
  id: 'ch1',
  num: 1,
  title: 'Linux et le shell',
  subtitle: 'Le noyau, les options et l’aide',
  icon: 'Cpu',
  stage: 1,
  lessons: [
    {
      id: 'l1-1',
      title: 'Programmes, noyau et matériel',
      minutes: 7,
      source: 'CM1, pages 2 à 4 et 11 à 13',
      blocks: [
        {
          type: 'text',
          body: 'Quand tu tapes une touche, elle ne va pas directement au programme. Elle passe par le **système d’exploitation**. Et la réponse du programme revient vers toi par l’écran.',
        },
        {
          type: 'analogy',
          body: 'Le **noyau** (kernel), c’est le chef d’orchestre de l’ordinateur. Plusieurs programmes veulent jouer en même temps : le navigateur, la musique, Bash. Le noyau leur partage le temps du processeur, la mémoire, les fichiers et l’accès aux appareils. Et il contrôle qui a le droit de faire quoi.',
        },
        {
          type: 'tree',
          title: 'Du programme au matériel',
          lines:
            '  Navigateur    Musique    Bash\n       \\           |        /\n            appels système\n                   |\n             NOYAU LINUX\n  temps de calcul · mémoire · fichiers · appareils\n                   |\n  MATÉRIEL : processeur · RAM · disque · réseau\n             clavier · souris · écran',
          caption: 'Lis de haut en bas : les programmes demandent des choses au noyau (ce sont les **appels système**), et seul le noyau parle directement au matériel.',
        },
        {
          type: 'table',
          title: 'Unix, GNU et Linux',
          headers: ['Nom', 'Ce que c’est'],
          rows: [
            ['**Unix**', 'La famille de systèmes qui a inspiré Linux.'],
            ['**GNU**', 'Le projet qui a créé Bash et beaucoup d’outils en ligne de commande.'],
            ['**Linux**', 'Le noyau : il gère les programmes en cours, la mémoire et le matériel.'],
          ],
        },
        {
          type: 'text',
          body: 'En **1991**, Linus Torvalds annonce son projet de noyau. Linux est un noyau de type Unix, **libre et open source**. Une **distribution** assemble le noyau avec des outils, des bibliothèques et des applications.\n\nDans ce cours, tu travailles sur un système Linux, avec le shell **Bash** et des outils en ligne de commande.',
        },
        {
          type: 'tip',
          body: 'Linux est partout : serveurs, Raspberry Pi, Steam Deck, téléphones Android, box internet, et même une machine à café. D’après ton cours, les 500 superordinateurs du classement TOP500 de juin 2026 utilisent Linux.',
        },
        {
          type: 'choice',
          id: 'c1-1',
          question: 'Qui partage la mémoire et le processeur entre les programmes ?',
          options: ['Bash', 'Le noyau Linux', 'Le terminal'],
          answer: 1,
          explain: 'C’est le rôle du **noyau** : il partage les ressources et contrôle les accès. Bash, lui, est un programme comme les autres.',
        },
        {
          type: 'choice',
          id: 'c1-2',
          question: 'Que veut dire GNU ?',
          options: ['General New Unix', 'GNU’s Not Unix', 'Great Network Utility'],
          answer: 1,
          explain: 'GNU’s Not Unix, « GNU n’est pas Unix ». C’est un acronyme **récursif** : le nom se contient lui-même.',
        },
        {
          type: 'summary',
          points: [
            'Le **noyau** partage les ressources et contrôle les accès.',
            '**Unix** est la famille, **GNU** a fourni Bash et les outils, **Linux** est le noyau.',
            'Une **distribution** = le noyau + des outils + des applications.',
          ],
        },
      ],
    },
    {
      id: 'l1-2',
      title: 'Options courtes, longues et combinées',
      minutes: 7,
      source: 'CM1, page 18',
      blocks: [
        {
          type: 'text',
          body: 'Tu sais qu’une option commence par un tiret. Il existe en fait plusieurs façons de l’écrire.',
        },
        {
          type: 'table',
          headers: ['Forme', 'Exemple', 'Sens pour ls'],
          rows: [
            ['Courte : un tiret', '`ls -a`', 'Inclure les fichiers cachés'],
            ['Longue : deux tirets', '`ls --all`', 'Pareil que -a'],
            ['Combinées', '`ls -la`', '-l et -a en même temps'],
          ],
        },
        {
          type: 'analogy',
          body: 'C’est comme dire « un café allongé » ou « un café, allongé s’il vous plaît » : la forme change, la demande est la même. `ls -la`, `ls -al` et `ls -l -a` donnent exactement le même résultat.',
        },
        {
          type: 'command',
          cmd: 'ls -la',
          explain: 'Le format long (-l) **et** les fichiers cachés (-a). Les fichiers cachés sont ceux dont le nom commence par un point, comme `.bashrc`. Tu verras aussi `.` (le dossier courant) et `..` (le dossier parent).',
        },
        {
          type: 'tip',
          body: 'Un `--` tout seul veut dire « fin des options ». Par exemple, `ls -- -notes.txt` comprend que `-notes.txt` est un nom de fichier, pas une option.',
        },
        {
          type: 'pitfall',
          body: 'Chaque commande a **ses propres** options. -l veut dire « format long » pour ls, mais autre chose pour d’autres commandes. En cas de doute : `man ls` ou `ls --help`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e1-1',
            prompt: 'Affiche **tous** les fichiers de ton dossier, y compris les cachés, en **format long**.',
            hints: [
              'Il faut deux options : -l (format long) et -a (fichiers cachés).',
              'Tu peux les coller ensemble : -la ou -al.',
              'Tape `ls -la`.',
            ],
            solution: 'ls -la',
            explain: 'Tu vois maintenant `.bashrc`, et aussi `.` et `..`. `ls -al` ou `ls -l -a` marchaient aussi.',
            checks: [
              { kind: 'output', includes: '.bashrc' },
              { kind: 'output', includes: 'alice alice' },
            ],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e1-2',
            prompt: 'Même chose, mais écris l’option des fichiers cachés sous sa forme **longue**.',
            hints: [
              'La forme longue commence par deux tirets.',
              'La forme longue de -a, c’est --all.',
              'Tape `ls -l --all`.',
            ],
            solution: 'ls -l --all',
            explain: '`--all` est le nom long de `-a`. Les noms longs sont plus faciles à lire, les noms courts plus rapides à taper.',
            checks: [
              { kind: 'output', includes: '.bashrc' },
              { kind: 'output', includes: 'alice alice' },
              { kind: 'line', includes: '--all' },
            ],
          },
        },
        {
          type: 'summary',
          points: [
            'Option courte : un tiret, comme `-a`.',
            'Option longue : deux tirets, comme `--all`.',
            'Les options courtes peuvent se coller : `-la` = `-l -a`.',
            'Chaque commande définit ses propres options.',
          ],
        },
      ],
    },
    {
      id: 'l1-3',
      title: 'Se faire aider, et commandes intégrées',
      minutes: 8,
      source: 'CM1, pages 19, 54 et 55',
      blocks: [
        {
          type: 'text',
          body: 'Personne ne connaît toutes les options par cœur. Ce qui compte, c’est de savoir **où chercher**.',
        },
        {
          type: 'table',
          headers: ['Commande', 'À quoi elle sert'],
          rows: [
            ['`man ls`', 'Le manuel de ls. Dans un vrai terminal, on quitte avec q.'],
            ['`info coreutils`', 'La documentation des outils de base.'],
            ['`apropos directory`', 'Chercher les commandes qui parlent de « directory » (dossier).'],
            ['`help cd`', 'L’aide d’une commande intégrée à Bash.'],
            ['`history`', 'La liste de tes commandes déjà tapées.'],
            ['`clear`', 'Effacer l’écran.'],
          ],
        },
        {
          type: 'tip',
          body: 'Dans Racine, `man` affiche une fiche écrite à partir de ton cours, en français. Dans un vrai Linux, le manuel est en anglais et beaucoup plus long.',
        },
        {
          type: 'text',
          title: 'Intégrée ou externe ?',
          body: 'Certaines commandes sont **intégrées** à Bash (builtin) : Bash les exécute lui-même. D’autres sont des **programmes externes**, rangés dans des dossiers comme /usr/bin. Bash les cherche dans les dossiers listés dans la variable **PATH**.',
        },
        {
          type: 'analogy',
          body: 'Une commande intégrée, c’est le serveur qui te sert lui-même un verre d’eau. Une commande externe, c’est un plat qu’il va chercher en cuisine.',
        },
        {
          type: 'table',
          headers: ['', 'Intégrée (builtin)', 'Externe'],
          rows: [
            ['Où elle vit', 'Dans Bash', 'Dans un fichier, par exemple /usr/bin/ls'],
            ['Exemple', '`cd ..`', '`ls -l`'],
            ['Particularité', 'Peut changer l’état du shell, comme le dossier courant', 'Bash la cherche dans les dossiers de PATH'],
          ],
        },
        {
          type: 'tip',
          body: 'C’est pour ça que `cd` est intégrée : un programme externe ne pourrait pas changer le dossier courant de ton shell.',
        },
        {
          type: 'command',
          cmd: 'type cd',
          output: 'cd is a shell builtin',
          explain: '**type** dit comment Bash comprend un nom. Ici : cd est intégrée au shell.',
        },
        {
          type: 'command',
          cmd: 'type ls',
          output: 'ls is /usr/bin/ls',
          explain: 'ls est un programme externe, rangé dans /usr/bin.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e1-3',
            prompt: 'Utilise `type` pour savoir si `pwd` est une commande intégrée à Bash.',
            hints: ['La commande type prend en argument le nom à tester.', 'Ici, le nom à tester est pwd.', 'Tape `type pwd`.'],
            solution: 'type pwd',
            explain: '« pwd is a shell builtin » : pwd est intégrée. (Elle existe aussi en programme externe : `type -a pwd` le montre.)',
            checks: [{ kind: 'output', includes: 'pwd is a shell builtin' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e1-4',
            prompt: 'Ouvre la fiche d’aide de la commande `ls`.',
            hints: ['La commande du manuel s’appelle man.', 'Donne-lui le nom de la commande en argument.', 'Tape `man ls`.'],
            solution: 'man ls',
            explain: 'La fiche montre le nom, la syntaxe, les options et des exemples. `ls --help` affiche aussi une aide.',
            checks: [{ kind: 'output', includes: 'list directory contents' }],
          },
        },
        {
          type: 'summary',
          points: [
            '`man`, `info`, `apropos` et `help` pour trouver de l’aide.',
            'Une commande **intégrée** fait partie de Bash, comme `cd`.',
            'Une commande **externe** est un programme, comme `ls`, rangé dans un dossier de PATH.',
            '`type` dit de quel genre est une commande.',
          ],
        },
      ],
    },
  ],
}
