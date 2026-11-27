import type { Chapter } from '@/types/content'

export const ch2: Chapter = {
  id: 'ch2',
  num: 2,
  title: 'Fichiers et dossiers',
  subtitle: 'L’arbre, les chemins, créer, lire, guillemets et motifs',
  icon: 'FolderTree',
  stage: 1,
  lessons: [
    {
      id: 'l2-1',
      title: 'Un seul arbre de dossiers',
      minutes: 8,
      source: 'CM1, pages 21 à 25',
      blocks: [
        {
          type: 'text',
          body: 'Un **dossier** (directory) contient des noms de fichiers et d’autres dossiers. Sous Linux, tout est rangé dans **un seul grand arbre**, qui part d’un point unique : la **racine**, notée `/`.',
        },
        {
          type: 'analogy',
          body: 'Pense à un arbre généalogique : tout en haut, l’ancêtre commun `/`. En dessous, ses enfants `home` et `etc`. Puis les petits-enfants. Pour trouver quelqu’un, tu suis les branches depuis le haut.',
        },
        {
          type: 'tree',
          lines: '/\n├── home/\n│   └── alice/\n│       └── notes.txt\n└── etc/',
          caption: 'Le chemin `/home/alice/notes.txt` suit les branches : on part de `/`, on entre dans `home`, puis dans `alice`, et on trouve `notes.txt`.\n\nLe dossier personnel d’Alice est /home/alice. À l’université, le chemin peut être différent.',
        },
        {
          type: 'table',
          title: 'Les dossiers à connaître',
          headers: ['Dossier', 'Ce qu’on y trouve'],
          rows: [
            ['`/home/alice`', 'Les fichiers personnels d’Alice'],
            ['`/root`', 'Le dossier personnel de l’administrateur'],
            ['`/etc`', 'La configuration du système'],
            ['`/var`', 'Les données qui changent : journaux, caches, état des applications'],
            ['`/var/log`', 'Les fichiers journaux (logs)'],
            ['`/var/lib`', 'L’état durable des applications'],
            ['`/usr`', 'La plupart des outils et bibliothèques de la distribution'],
            ['`/usr/local`', 'Les logiciels installés par l’administrateur'],
            ['`/opt`', 'Les logiciels additionnels'],
            ['`/tmp`', 'Les fichiers temporaires'],
            ['`/run`', 'L’état du système, effacé au démarrage'],
            ['`/dev`', 'Les interfaces des appareils'],
            ['`/proc`, `/sys`', 'Des vues sur les processus, le noyau et les appareils'],
          ],
        },
        {
          type: 'pitfall',
          body: '`/` est la **racine** du système de fichiers. Mais **root** est aussi le nom du compte administrateur, dont le dossier personnel est `/root`. Même mot, deux choses différentes.',
        },
        {
          type: 'tip',
          body: '**Monter** (mount) un disque, c’est le rendre visible à un endroit de l’arbre. Une clé USB, vue comme l’appareil /dev/sdb1, peut apparaître dans /media : ses fichiers s’affichent à ce **point de montage**.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-1',
            prompt: 'Affiche le contenu du dossier qui contient les **journaux** du système (les logs).',
            hints: ['Les journaux sont rangés dans /var/log.', 'Utilise ls, avec le chemin en argument.', 'Tape `ls /var/log`.'],
            solution: 'ls /var/log',
            explain: 'Tu vois `syslog` (le journal général), `auth.log` (les connexions) et `web.log`. Tu n’as pas eu besoin d’aller dans le dossier : il suffit de donner son chemin à ls.',
            checks: [{ kind: 'output', includes: 'syslog' }],
          },
        },
        {
          type: 'choice',
          id: 'c2-1',
          question: 'Où se trouve la configuration du système ?',
          options: ['/home', '/etc', '/tmp'],
          answer: 1,
          explain: '**/etc** contient la configuration. /home contient les dossiers personnels, /tmp les fichiers temporaires.',
        },
        {
          type: 'summary',
          points: [
            'Tout part de la racine `/`.',
            'Fichiers personnels dans `/home`, configuration dans `/etc`, journaux dans `/var/log`.',
            '`/` est la racine, `root` est l’administrateur.',
          ],
        },
      ],
    },
    {
      id: 'l2-2',
      title: 'Chemins absolus et relatifs',
      minutes: 9,
      source: 'CM1, pages 26 et 27',
      blocks: [
        {
          type: 'text',
          body: 'Pour désigner un fichier, il faut dire **où** il est : c’est son **chemin**. Il y a deux façons de l’écrire.',
        },
        {
          type: 'analogy',
          body: 'Pour expliquer où tu habites, tu peux donner l’adresse complète : « 12 rue de Paris, Rennes ». Elle marche depuis n’importe où : c’est un chemin **absolu**.\n\nTu peux aussi dire « c’est la deuxième rue à gauche ». Ça ne marche que si on part du bon endroit : c’est un chemin **relatif**.',
        },
        {
          type: 'table',
          title: 'Les raccourcis',
          headers: ['Notation', 'Sens'],
          rows: [
            ['`.`', 'Le dossier courant, là où tu es'],
            ['`..`', 'Le dossier parent, un niveau au-dessus'],
            ['`/`', 'La racine'],
            ['`~`', 'Ton dossier personnel (Bash le remplace par le vrai chemin)'],
            ['`$HOME`', 'Une variable qui contient le chemin de ton dossier personnel'],
            ['`$PWD`', 'Une variable qui contient le chemin du dossier courant'],
          ],
        },
        {
          type: 'table',
          title: 'Exemples, quand tu es dans /home/alice',
          headers: ['Chemin', 'Comment le lire'],
          rows: [
            ['`/home/alice/notes.txt`', 'Absolu : on part de /'],
            ['`notes.txt`', 'Relatif : on part du dossier courant'],
            ['`./notes.txt`', 'Le même chemin relatif'],
            ['`../bob/notes.txt`', 'On remonte au parent (/home), puis on entre dans bob'],
          ],
        },
        {
          type: 'tip',
          body: 'Le secret : un chemin **absolu commence toujours par /**. Tout le reste est relatif au dossier où tu te trouves.',
        },
        {
          type: 'choice',
          id: 'c2-2',
          question: 'Tu es dans /home/alice/documents. Que désigne `../notes.txt` ?',
          options: ['/home/alice/documents/notes.txt', '/home/alice/notes.txt', '/home/notes.txt'],
          answer: 1,
          explain: '`..` remonte d’un niveau : de documents vers /home/alice. Puis on prend notes.txt.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-2',
            cwd: '~/documents',
            prompt: 'Tu es dans le dossier `documents`. **Sans changer de dossier**, affiche le fichier `names.txt`, qui se trouve dans le dossier **parent**.',
            hints: ['Le dossier parent s’écrit ..', 'Le chemin relatif vers le fichier est ../names.txt', 'Tape `cat ../names.txt`.'],
            solution: 'cat ../names.txt',
            explain: '`..` remonte dans /home/alice, puis on lit names.txt. `cat ~/names.txt` ou `cat /home/alice/names.txt` marchaient aussi.',
            checks: [
              { kind: 'output', includes: 'Linus' },
              { kind: 'cwd', path: '~/documents' },
            ],
          },
        },
        {
          type: 'pitfall',
          body: 'Un chemin dit **où chercher**. Mais ce sont les **droits** qui décident si tu as le droit d’y accéder. On en parle au chapitre 3.',
        },
        {
          type: 'summary',
          points: [
            'Absolu = commence par `/`, marche depuis partout.',
            'Relatif = part du dossier courant.',
            '`.` = ici, `..` = le parent, `~` = chez toi.',
          ],
        },
      ],
    },
    {
      id: 'l2-3',
      title: 'Se déplacer et lister',
      minutes: 8,
      source: 'CM1, pages 28 et 29',
      blocks: [
        {
          type: 'analogy',
          body: '`cd`, c’est marcher dans un bâtiment. Tu entres dans une pièce (`cd documents`), tu ressors dans le couloir (`cd ..`), ou tu rentres directement chez toi (`cd`).',
        },
        {
          type: 'table',
          headers: ['Commande', 'Effet'],
          rows: [
            ['`pwd`', 'Affiche le dossier courant'],
            ['`cd /home/alice`', 'Va dans /home/alice'],
            ['`cd ..`', 'Remonte dans le dossier parent'],
            ['`cd` ou `cd ~`', 'Revient dans ton dossier personnel'],
          ],
        },
        {
          type: 'command',
          cmd: 'cd documents',
          explain: '**cd** (change directory) change de dossier. Ici avec un chemin relatif : documents est dans le dossier courant. Après, `pwd` affichera /home/alice/documents.',
        },
        {
          type: 'table',
          title: 'Les façons de lister',
          headers: ['Commande', 'Ce qu’elle montre'],
          rows: [
            ['`ls`', 'Le contenu du dossier courant'],
            ['`ls -l`', 'Avec les détails : droits, propriétaire, taille, date'],
            ['`ls -a`', 'Avec les fichiers cachés, qui commencent par un point (comme .bashrc)'],
            ['`ls -la /home/alice`', 'Tout le contenu de /home/alice, en détail'],
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-3',
            prompt: 'Va dans le dossier `/var/log`.',
            hints: ['La commande pour changer de dossier, c’est cd.', 'Donne-lui le chemin absolu du dossier.', 'Tape `cd /var/log`.'],
            solution: 'cd /var/log',
            explain: 'Regarde l’invite : elle affiche maintenant `/var/log`. Tu peux vérifier avec `pwd`.',
            checks: [{ kind: 'cwd', path: '/var/log' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-4',
            cwd: '/var/log',
            prompt: 'Tu es dans /var/log. Reviens dans ton dossier personnel avec la commande **la plus courte possible**.',
            hints: ['Pas besoin de chemin.', 'cd tout seul a un effet particulier.', 'Tape `cd`.'],
            solution: 'cd',
            explain: '`cd` sans argument ramène chez toi. `cd ~` et `cd /home/alice` marchaient aussi, mais sont plus longs.',
            checks: [{ kind: 'cwd', path: '~' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-5',
            cwd: '~/documents',
            prompt: 'Tu es dans `documents`. Remonte dans le dossier parent.',
            hints: ['Le dossier parent a un nom spécial de deux caractères.', 'C’est .. (deux points).', 'Tape `cd ..`.'],
            solution: 'cd ..',
            explain: 'Tu es revenue dans /home/alice. `cd ..` remonte toujours d’un seul niveau. Pour deux niveaux : `cd ../..`.',
            checks: [{ kind: 'cwd', path: '~' }],
          },
        },
        {
          type: 'summary',
          points: ['`cd chemin` pour aller quelque part, `cd ..` pour remonter, `cd` pour rentrer.', '`ls -l` pour les détails, `ls -a` pour les fichiers cachés.'],
        },
      ],
    },
    {
      id: 'l2-4',
      title: 'Créer, copier, déplacer, supprimer',
      minutes: 10,
      source: 'CM1, pages 30 et 31',
      blocks: [
        {
          type: 'table',
          headers: ['Commande', 'Effet'],
          rows: [
            ['`mkdir practice`', 'Crée le dossier practice (make directory)'],
            ['`rmdir practice`', 'Supprime practice, **seulement s’il est vide**'],
            ['`rm -r practice`', 'Supprime practice **et tout son contenu**'],
            ['`touch notes.txt`', 'Crée un fichier vide, ou met à jour sa date s’il existe'],
            ['`cp notes.txt notes-copy.txt`', 'Copie : l’original reste'],
            ['`mv notes-copy.txt archive.txt`', 'Déplace ou renomme : l’original disparaît'],
            ['`rm archive.txt`', 'Supprime le fichier'],
          ],
        },
        {
          type: 'analogy',
          body: '**cp**, c’est photocopier une feuille : tu as deux feuilles. **mv**, c’est déplacer la feuille dans un autre classeur, ou changer son étiquette : il n’y a toujours qu’une seule feuille.',
        },
        {
          type: 'pitfall',
          body: 'Dans le shell, **supprimer est définitif**. Il n’y a pas de corbeille. Relis toujours ta commande `rm` avant d’appuyer sur Entrée.',
        },
        {
          type: 'tip',
          body: 'Avec `cp` et `mv` : si la destination est un **dossier qui existe**, le fichier va **dedans** en gardant son nom. Sinon, la destination est le nouveau nom.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-6',
            prompt: 'Crée un dossier `practice`, puis crée **dedans** un fichier vide `todo.txt`.',
            hints: [
              'Il faut deux commandes : mkdir pour le dossier, touch pour le fichier.',
              'Pour le fichier, donne son chemin : practice/todo.txt',
              'Tape `mkdir practice`, puis `touch practice/todo.txt`.',
            ],
            solution: 'mkdir practice\ntouch practice/todo.txt',
            explain: 'Ouvre « Voir les dossiers » : practice contient bien todo.txt. Tu aurais aussi pu faire `cd practice` puis `touch todo.txt`.',
            checks: [
              { kind: 'exists', path: '~/practice', type: 'dir' },
              { kind: 'exists', path: '~/practice/todo.txt', type: 'file' },
            ],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-7',
            prompt: 'Fais une **copie** de `names.txt` appelée `names-backup.txt`. Puis **renomme** cette copie en `old-names.txt`.',
            hints: ['Copier, c’est cp. Renommer, c’est mv.', 'Les deux commandes prennent : la source, puis la destination.', '`cp names.txt names-backup.txt`, puis `mv names-backup.txt old-names.txt`.'],
            solution: 'cp names.txt names-backup.txt\nmv names-backup.txt old-names.txt',
            explain: 'names.txt est toujours là (cp garde l’original). names-backup.txt a disparu (mv l’a renommé en old-names.txt).',
            checks: [
              { kind: 'exists', path: '~/old-names.txt', type: 'file' },
              { kind: 'missing', path: '~/names-backup.txt' },
              { kind: 'exists', path: '~/names.txt', type: 'file' },
            ],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-8',
            setup: ['mkdir trash', 'touch trash/a trash/b'],
            prompt: 'Le dossier `trash` contient deux fichiers. Supprime le dossier **et son contenu**, en une seule commande.',
            hints: ['rmdir refusera : le dossier n’est pas vide.', 'rm sait supprimer un dossier avec une option.', 'Tape `rm -r trash`.'],
            solution: 'rm -r trash',
            explain: '-r veut dire « récursif » : rm entre dans le dossier, supprime tout, puis supprime le dossier lui-même.',
            checks: [{ kind: 'missing', path: '~/trash' }],
          },
        },
        {
          type: 'summary',
          points: [
            '`mkdir` crée un dossier, `touch` crée un fichier vide.',
            '`cp` copie (2 exemplaires), `mv` déplace ou renomme (1 exemplaire).',
            '`rmdir` pour un dossier vide, `rm -r` pour un dossier plein.',
            'Pas de corbeille : `rm` est définitif.',
          ],
        },
      ],
    },
    {
      id: 'l2-5',
      title: 'Lire un fichier',
      minutes: 9,
      source: 'CM1, pages 32 à 34',
      blocks: [
        {
          type: 'table',
          headers: ['Commande', 'Résultat'],
          rows: [
            ['`cat notes.txt`', 'Affiche tout le fichier'],
            ['`less notes.txt`', 'Le parcourt en avant et en arrière, q pour quitter'],
            ['`more notes.txt`', 'Le parcourt page par page'],
            ['`head -n 5 notes.txt`', 'Affiche les 5 premières lignes'],
            ['`tail -n 5 notes.txt`', 'Affiche les 5 dernières lignes'],
            ['`diff old.txt new.txt`', 'Montre les différences entre deux fichiers'],
          ],
        },
        {
          type: 'tip',
          body: 'Pourquoi « less » ? Mark Nudelman cherchait des erreurs dans de gros fichiers journaux et voulait relire les lignes **avant** l’erreur. Le programme more ne savait pas revenir en arrière. Il a créé un nouveau programme et l’a appelé **less**, comme un clin d’œil.',
        },
        {
          type: 'text',
          title: 'Mettre des fichiers bout à bout',
          body: '`cat` veut dire **concatenate** : mettre bout à bout. Avec plusieurs fichiers, il les affiche dans l’ordre des arguments.',
        },
        {
          type: 'command',
          cmd: 'cat first.txt second.txt',
          explain: 'Affiche first.txt, puis second.txt.',
        },
        {
          type: 'text',
          body: 'Sans nom de fichier, `cat` lit ce que tu tapes au clavier : c’est l’**entrée standard**. Un `-` tout seul veut dire « lis le clavier à cet endroit ». Pour terminer, appuie sur **Ctrl+D** sur une ligne vide.',
        },
        {
          type: 'command',
          cmd: 'cat first.txt - second.txt',
          explain: 'cat affiche first.txt, puis attend ce que tu tapes, puis affiche second.txt.\n\nEssaie : tape une phrase, Entrée, puis Ctrl+D. Sur téléphone, utilise le bouton Ctrl+D sous le terminal.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-9',
            prompt: 'Affiche **seulement les 3 premières lignes** de `notes.txt`.',
            hints: ['La commande qui affiche le début d’un fichier, c’est head.', 'L’option pour choisir le nombre de lignes, c’est -n.', 'Tape `head -n 3 notes.txt`.'],
            solution: 'head -n 3 notes.txt',
            explain: 'head (la tête) affiche le début. Sans -n, il affiche 10 lignes.',
            checks: [{ kind: 'output', equals: 'Unix est une famille de systèmes.\nLinux est un noyau.\nBash est un shell.\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-10',
            prompt: 'Affiche **la dernière ligne** du fichier `app.log`.',
            hints: ['La commande qui affiche la fin, c’est tail.', 'Tu veux une seule ligne : -n 1.', 'Tape `tail -n 1 app.log`.'],
            solution: 'tail -n 1 app.log',
            explain: 'tail (la queue) affiche la fin. Très utile pour voir les dernières lignes d’un journal.',
            checks: [{ kind: 'output', equals: '10:03 ERROR DISK_FULL\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-11',
            prompt: 'Compare les fichiers `old.txt` et `new.txt` pour voir ce qui a changé.',
            hints: ['La commande qui compare deux fichiers, c’est diff.', 'Donne les deux fichiers en arguments, l’ancien d’abord.', 'Tape `diff old.txt new.txt`.'],
            solution: 'diff old.txt new.txt',
            explain: '`2c2` : la ligne 2 a changé (c = change). `<` montre la ligne de old.txt, `>` celle de new.txt. `3a4` : une ligne a été ajoutée (a = add) après la ligne 3.',
            checks: [
              { kind: 'used', name: 'diff' },
              { kind: 'output', includes: '> kiwi' },
            ],
          },
        },
        {
          type: 'summary',
          points: [
            '`cat` affiche tout et met les fichiers bout à bout.',
            '`head -n N` le début, `tail -n N` la fin.',
            '`less` pour parcourir un long fichier.',
            '`diff` compare deux fichiers.',
            'Sans fichier, cat lit le clavier. Ctrl+D termine.',
          ],
        },
      ],
    },
    {
      id: 'l2-6',
      title: 'Espaces, guillemets et motifs',
      minutes: 12,
      source: 'CM1, pages 35 à 40 et 56',
      blocks: [
        {
          type: 'text',
          body: 'Bash coupe ta ligne aux **espaces** pour trouver les arguments. Alors, que se passe-t-il avec un fichier qui s’appelle `meeting notes.txt` ?',
        },
        {
          type: 'table',
          headers: ['Ce que tu tapes', 'Ce que cat reçoit'],
          rows: [
            ['`cat meeting notes.txt`', 'Deux noms : meeting et notes.txt. Erreur !'],
            ['`cat "meeting notes.txt"`', 'Un seul nom : meeting notes.txt'],
          ],
        },
        {
          type: 'analogy',
          body: 'Les guillemets, c’est comme un sac : tout ce qui est dedans voyage ensemble, comme un seul objet. Et le sac lui-même n’est pas donné à la commande : les guillemets ne font pas partie du nom.',
        },
        {
          type: 'table',
          title: 'Trois façons de protéger un espace',
          headers: ['Méthode', 'Ce que tu tapes'],
          rows: [
            ['Guillemets simples', "`cat 'meeting notes.txt'`"],
            ['Guillemets doubles', '`cat "meeting notes.txt"`'],
            ['Backslash', '`cat meeting\\ notes.txt`'],
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-12',
            prompt: 'Affiche le fichier `meeting notes.txt` avec `cat`, en utilisant des **guillemets**.',
            hints: ['Sans guillemets, cat reçoit deux noms.', 'Mets tout le nom entre guillemets doubles " ou simples \'.', 'Tape `cat "meeting notes.txt"`.'],
            solution: 'cat "meeting notes.txt"',
            explain: 'Les guillemets gardent le nom en un seul morceau. cat reçoit exactement : meeting notes.txt.',
            checks: [{ kind: 'output', includes: 'Réunion du lundi' }],
          },
        },
        {
          type: 'text',
          title: 'Les motifs',
          body: 'Un **motif** (pattern) désigne plusieurs fichiers d’un coup. C’est **Bash** qui cherche les noms qui correspondent, puis il les donne à la commande.',
        },
        {
          type: 'table',
          headers: ['Motif', 'Correspond à'],
          rows: [
            ['`*`', 'Zéro, un ou plusieurs caractères'],
            ['`?`', 'Exactement un caractère'],
            ['`[abc]`', 'Un seul caractère parmi a, b ou c'],
          ],
        },
        {
          type: 'command',
          cmd: 'cat *.txt',
          explain: 'Bash remplace `*.txt` par tous les noms qui finissent par .txt, puis cat les affiche tous. L’espace dans « meeting notes.txt » reste intact.',
        },
        {
          type: 'text',
          body: 'Entre guillemets, l’étoile n’est plus un motif. `cat \'*.txt\'` cherche un fichier qui s’appelle vraiment « *.txt ». Il n’existe pas, donc cat affiche une erreur.',
        },
        {
          type: 'tip',
          body: 'Pour **voir** les arguments que reçoit une commande, utilise `printf \'<%s>\\n\'`. Il affiche chaque argument entre < et >, un par ligne.',
        },
        {
          type: 'command',
          cmd: "printf '<%s>\\n' *.txt",
          explain: 'Chaque nom de fichier .txt s’affiche entre < >. Compare avec `printf \'<%s>\\n\' \'*.txt\'`, qui n’affiche qu’un seul argument : <*.txt>.',
        },
        {
          type: 'text',
          title: 'Simples ou doubles ?',
          body: '**Guillemets simples** : tout reste tel quel, même `$HOME`.\n**Guillemets doubles** : Bash remplace quand même les variables comme `$HOME`.\nLes deux protègent les espaces et l’étoile.',
        },
        {
          type: 'table',
          headers: ['Ce que tu tapes', 'Ce que tu vois'],
          rows: [
            ["`echo '$HOME'`", '$HOME'],
            ['`echo "$HOME"`', '/home/alice'],
          ],
        },
        {
          type: 'tip',
          body: 'Avec des guillemets doubles, on combine les deux : `cat "$HOME/meeting notes.txt"` utilise la variable **et** protège l’espace.',
        },
        {
          type: 'choice',
          id: 'c2-3',
          question: "Quel nom de fichier `cat '*.txt'` essaie-t-il d’ouvrir ?",
          options: ['Tous les fichiers .txt', 'Le nom littéral *.txt', 'Aucun : c’est une erreur de syntaxe'],
          answer: 1,
          explain: 'Les guillemets empêchent Bash de remplacer l’étoile. cat reçoit le texte `*.txt` tel quel.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-13',
            prompt: 'Avec `ls`, affiche seulement les fichiers de ton dossier dont le nom **finit par .txt**.',
            hints: ['Il faut un motif avec une étoile.', 'L’étoile remplace le début du nom, puis on écrit la fin : .txt', 'Tape `ls *.txt`.'],
            solution: 'ls *.txt',
            explain: 'Bash a remplacé `*.txt` par la liste des noms qui correspondent, avant même de lancer ls.',
            checks: [
              { kind: 'output', includes: 'names.txt' },
              { kind: 'output', excludes: 'app.log' },
              { kind: 'output', excludes: 'documents' },
            ],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-14',
            prompt: 'Affiche le texte `$HOME` **tel quel**, sans qu’il soit remplacé par ton chemin.',
            hints: ['La commande pour afficher un texte, c’est echo.', 'Quels guillemets gardent tout tel quel ?', "Tape `echo '$HOME'`."],
            solution: "echo '$HOME'",
            explain: 'Les guillemets simples empêchent Bash de remplacer la variable. Avec des doubles, tu aurais vu /home/alice.',
            checks: [{ kind: 'output', equals: '$HOME\n' }],
          },
        },
        {
          type: 'summary',
          points: [
            'Un nom avec espace : guillemets simples, doubles, ou backslash.',
            '`*`, `?` et `[abc]` : c’est **Bash** qui cherche les noms.',
            'Entre guillemets, l’étoile reste une simple étoile.',
            'Simples : tout reste tel quel. Doubles : les variables sont remplacées.',
          ],
        },
      ],
    },
    {
      id: 'l2-7',
      title: 'Pour aller plus loin : chemins, comptage et liens',
      minutes: 8,
      source: 'CM1, pages 52 et 53',
      advanced: true,
      blocks: [
        {
          type: 'table',
          headers: ['Commande', 'Résultat'],
          rows: [
            ['`dirname /home/alice/notes.txt`', '/home/alice'],
            ['`basename /home/alice/notes.txt`', 'notes.txt'],
            ['`wc -w notes.txt`', 'Le nombre de mots'],
            ['`wc -l notes.txt`', 'Le nombre de lignes (en fait, de retours à la ligne)'],
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-15',
            prompt: 'Compte le nombre de **lignes** du fichier `notes.txt`.',
            hints: ['La commande qui compte, c’est wc (word count).', 'L’option pour les lignes, c’est -l.', 'Tape `wc -l notes.txt`.'],
            solution: 'wc -l notes.txt',
            explain: '12 lignes. Sans option, wc affiche trois nombres : les lignes, les mots et les octets.',
            checks: [{ kind: 'output', equals: '12 notes.txt\n' }],
          },
        },
        {
          type: 'table',
          title: 'Liens physiques et symboliques',
          headers: ['', 'Lien physique', 'Lien symbolique'],
          rows: [
            ['Commande', '`ln notes.txt other.txt`', '`ln -s notes.txt shortcut`'],
            ['Ce que c’est', 'Un autre nom pour le même fichier', 'Un raccourci qui contient le chemin de la cible'],
            ['Si on supprime l’original', 'L’autre nom reste utilisable', 'Le lien devient « cassé »'],
            ['Limites', 'Même système de fichiers, pas de lien vers un dossier', 'Peut viser un dossier ou un autre disque'],
          ],
        },
        {
          type: 'analogy',
          body: 'Un lien physique, c’est une personne qui a deux prénoms : c’est la même personne. Un lien symbolique, c’est un post-it « voir le classeur bleu » : si on jette le classeur, le post-it ne mène plus nulle part.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e2-16',
            prompt: 'Crée un **lien symbolique** nommé `raccourci` qui pointe vers `notes.txt`.',
            hints: ['La commande des liens, c’est ln.', 'L’option pour un lien symbolique, c’est -s. D’abord la cible, puis le nom du lien.', 'Tape `ln -s notes.txt raccourci`.'],
            solution: 'ln -s notes.txt raccourci',
            explain: 'Fais `ls -l raccourci` : tu verras `raccourci -> notes.txt`. La ligne commence par l, comme lien.',
            checks: [
              { kind: 'content', path: '~/raccourci', includes: 'Unix' },
              { kind: 'line', includes: '-s' },
            ],
          },
        },
        {
          type: 'summary',
          points: ['`dirname` garde le dossier, `basename` garde le nom.', '`wc -l` compte les lignes, `wc -w` les mots.', '`ln` = deuxième nom, `ln -s` = raccourci.'],
        },
      ],
    },
  ],
}
