import type { Chapter } from '@/types/content'

export const ch5: Chapter = {
  id: 'ch5',
  num: 5,
  title: 'Trouver des fichiers et du texte',
  subtitle: 'find pour les fichiers, grep pour les lignes',
  icon: 'Search',
  stage: 2,
  lessons: [
    {
      id: 'l5-1',
      title: 'find : chercher des fichiers',
      minutes: 10,
      source: 'CM2, pages 12 à 15',
      blocks: [
        {
          type: 'analogy',
          body: 'Tu as perdu tes clés quelque part dans la maison. Tu pars d’une pièce, et tu fouilles cette pièce **et toutes les pièces qui en partent**, en vérifiant chaque objet avec une liste de critères : « petit, en métal, avec un porte-clés rouge ».\n\n**find** fait exactement ça avec les dossiers.',
        },
        {
          type: 'command',
          cmd: "find . -type f -name '*.txt'",
          tips: {
            find: 'La commande : chercher des fichiers.',
            '.': 'Le dossier de départ : ici, le dossier courant. find visite aussi tous ses sous-dossiers.',
            '-type': 'Critère : le type d’élément.',
            f: 'f = fichier ordinaire (regular file).',
            '-name': 'Critère : le nom.',
            "'*.txt'": 'Le motif du nom, entre guillemets pour que find le reçoive tel quel.',
          },
          explain: 'Lis-la comme une phrase : « Cherche à partir d’ici les fichiers ordinaires dont le nom finit par .txt ».',
        },
        {
          type: 'pitfall',
          body: 'Mets **toujours** le motif entre guillemets : `-name \'*.txt\'`. Sans guillemets, c’est le **shell** qui remplace *.txt par les noms du dossier courant, avant même que find démarre. find ne reçoit alors plus le motif.',
        },
        {
          type: 'table',
          title: 'Les critères',
          headers: ['Critère', 'Garde les éléments…'],
          rows: [
            ["`-iname '*.txt'`", 'dont le nom correspond, sans tenir compte des majuscules'],
            ['`-user alice`', 'qui appartiennent à alice'],
            ['`-type d` / `-type l`', 'qui sont des dossiers / des liens symboliques'],
            ['`-size +100M`', 'qui font plus de 100 Mio (- = moins de)'],
            ['`-mtime -2`', 'modifiés il y a moins de 48 heures. `-mtime 0` = dans les dernières 24 heures'],
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e5-1',
            prompt: 'Cherche, à partir de ton dossier courant, tous les **fichiers ordinaires** dont le nom finit par **.txt**.',
            hints: ['find, puis le dossier de départ (.), puis les critères.', 'Les critères : -type f et -name avec le motif entre guillemets.', "Tape `find . -type f -name '*.txt'`."],
            solution: "find . -type f -name '*.txt'",
            explain: 'find a aussi trouvé `./documents/cv.txt` : il descend dans les sous-dossiers, contrairement à `ls *.txt`.',
            checks: [{ kind: 'output', includes: './documents/cv.txt' }, { kind: 'output', includes: './names.txt' }, { kind: 'output', excludes: 'app.log' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e5-2',
            prompt: 'Cherche tous les **dossiers** à partir de ton dossier courant.',
            hints: ['Un seul critère suffit : le type.', 'Le type dossier s’écrit d (directory).', 'Tape `find . -type d`.'],
            solution: 'find . -type d',
            explain: 'Le premier résultat est `.` lui-même : find teste aussi le dossier de départ.',
            checks: [{ kind: 'output', equals: '.\n./documents\n./photos\n./shared\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e5-3',
            setup: ['touch rapport.txt', 'touch documents/brouillon.txt'],
            prompt: 'Deux fichiers viennent d’être créés quelque part dans ton dossier. Retrouve les **fichiers modifiés dans les dernières 24 heures**.',
            hints: ['Le critère de date de modification, c’est -mtime.', '-mtime 0 veut dire : modifié il y a moins d’un jour. Ajoute -type f pour n’avoir que des fichiers.', 'Tape `find . -type f -mtime 0`.'],
            solution: 'find . -type f -mtime 0',
            explain: 'Les deux nouveaux fichiers apparaissent, et pas les anciens. C’est exactement la question 5 de la partie 6 de ton TP.',
            checks: [{ kind: 'output', includes: 'rapport.txt' }, { kind: 'output', includes: 'brouillon.txt' }, { kind: 'output', excludes: 'names.txt' }],
          },
        },
        {
          type: 'choice',
          id: 'c5-1',
          question: "Pourquoi écrit-on `-name '*.c'` avec des guillemets ?",
          options: ['Parce que find l’exige toujours', 'Pour que le shell transmette le motif à find sans le remplacer', 'Pour chercher un fichier qui s’appelle vraiment *.c'],
          answer: 1,
          explain: 'C’est la réponse du point de contrôle de ton cours : les guillemets empêchent le shell de remplacer le motif, donc find le reçoit intact et l’applique dans tous les dossiers.',
        },
        {
          type: 'summary',
          points: ['`find DÉPART CRITÈRES` cherche dans le dossier et tous ses sous-dossiers.', '`-type f`, `-name`, `-iname`, `-user`, `-size`, `-mtime`.', 'Le motif de -name toujours entre guillemets.'],
        },
      ],
    },
    {
      id: 'l5-2',
      title: 'Combiner les critères et agir sur les résultats',
      minutes: 10,
      source: 'CM2, pages 45 et 46',
      advanced: true,
      blocks: [
        {
          type: 'table',
          headers: ['Écriture', 'Sens'],
          rows: [
            ['Deux critères côte à côte', 'ET : les deux doivent être vrais (-a le rend explicite)'],
            ['`-o`', 'OU'],
            ['`-not`', 'NON'],
            ['`\\(` et `\\)`', 'Des parenthèses pour grouper. Le \\ empêche le shell de les interpréter'],
          ],
        },
        {
          type: 'command',
          cmd: "find . -not \\( -name '*.obj' -o -name '*.map' \\)",
          explain: 'Garde tout ce qui n’est **ni** un .obj **ni** un .map.',
        },
        {
          type: 'text',
          title: 'Lancer une commande sur chaque résultat',
          body: '`-exec` lance une commande pour chaque élément trouvé. `{}` est remplacé par le chemin trouvé. `\\;` termine la commande (le \\ empêche le shell de prendre le ; pour lui).',
        },
        {
          type: 'command',
          cmd: "find . -type f -name '*.txt' -exec wc -l {} \\;",
          tips: { '-exec': 'Lance la commande qui suit, pour chaque résultat.', '{}': 'Remplacé à chaque fois par le chemin trouvé.', '\\;': 'Fin de la commande de -exec.' },
          explain: 'Compte les lignes de chaque fichier .txt trouvé.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e5-4',
            prompt: 'Cherche dans `/home` les éléments qui **appartiennent à alice** et dont le nom finit par **.txt**.',
            hints: ['Deux critères côte à côte = ET.', 'Les critères : -user alice et -name avec le motif entre guillemets.', "Tape `find /home -user alice -name '*.txt'`."],
            solution: "find /home -user alice -name '*.txt'",
            explain: 'Remarque le message « Permission denied » pour /home/bob : find n’a pas le droit d’y entrer. On apprendra à cacher ces messages au chapitre 6.',
            checks: [{ kind: 'output', includes: '/home/alice/names.txt' }, { kind: 'line', includes: '-user' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e5-5',
            prompt: 'Dans le dossier `documents`, compte les lignes de **chaque fichier .txt**, avec find et -exec.',
            hints: ['find documents -type f -name ..., puis -exec.', 'La commande à lancer est wc -l {} et elle se termine par \\;', "Tape `find documents -type f -name '*.txt' -exec wc -l {} \\;`."],
            solution: "find documents -type f -name '*.txt' -exec wc -l {} \\;",
            explain: 'wc a été lancé deux fois : une fois par fichier trouvé.',
            checks: [{ kind: 'output', includes: '1 documents/cv.txt' }, { kind: 'output', includes: '1 documents/cours.txt' }],
          },
        },
        {
          type: 'summary',
          points: ['Côte à côte = ET, `-o` = OU, `-not` = NON, `\\( \\)` pour grouper.', "`-exec commande {} \\;` agit sur chaque résultat."],
        },
      ],
    },
    {
      id: 'l5-3',
      title: 'grep : trouver les lignes utiles',
      minutes: 10,
      source: 'CM2, pages 16 à 18',
      blocks: [
        {
          type: 'text',
          body: 'find trouve des **fichiers**. grep trouve des **lignes** à l’intérieur des fichiers. Ton cours prend l’exemple d’un petit journal, `app.log` :',
        },
        {
          type: 'tree',
          lines: '10:00 INFO STARTED\n10:01 ERROR DISK_FULL\n10:02 ERROR TIMEOUT\n10:03 ERROR DISK_FULL',
          caption: 'Chaque ligne a trois champs : l’heure (1), la gravité (2) et le code de l’événement (3).',
        },
        {
          type: 'command',
          cmd: "grep ' ERROR ' app.log",
          explain: 'Affiche les lignes qui contiennent « ERROR » entouré d’espaces. Les guillemets gardent les espaces dans le motif.',
        },
        {
          type: 'table',
          headers: ['Commande', 'Effet'],
          rows: [
            ["`grep ' ERROR ' app.log`", 'Les lignes qui correspondent'],
            ["`grep -r ' ERROR ' .`", 'Cherche dans un dossier et ses sous-dossiers (récursif)'],
            ["`grep -n 'DISK_FULL' app.log`", 'Ajoute le numéro de chaque ligne'],
          ],
        },
        {
          type: 'tip',
          body: 'Statut de sortie de grep : **0** = trouvé, **1** = rien trouvé, **2** = erreur (par exemple un fichier absent). Tu le vois avec `echo $?` juste après.\n\nLe nom vient de l’éditeur ed et de sa commande **g/re/p** : global, regular expression, print.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e5-6',
            prompt: 'Affiche les lignes de `app.log` qui contiennent **DISK_FULL**, avec leur **numéro de ligne**.',
            hints: ['C’est grep, avec une option pour les numéros.', 'L’option des numéros de ligne, c’est -n.', "Tape `grep -n 'DISK_FULL' app.log`."],
            solution: "grep -n 'DISK_FULL' app.log",
            explain: 'Les lignes 2 et 4. Le numéro est suivi de deux-points, puis de la ligne.',
            checks: [{ kind: 'output', equals: '2:10:01 ERROR DISK_FULL\n4:10:03 ERROR DISK_FULL\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e5-7',
            prompt: 'Cherche le mot **ERROR** dans **tous les fichiers** du dossier `/var/log` et de ses sous-dossiers.',
            hints: ['Il faut l’option récursive de grep.', 'C’est -r, puis le motif, puis le dossier.', "Tape `grep -r 'ERROR' /var/log`."],
            solution: "grep -r 'ERROR' /var/log",
            explain: 'Chaque ligne commence par le nom du fichier. Les fichiers que tu n’as pas le droit de lire donnent « Permission denied ».',
            checks: [{ kind: 'output', includes: '/var/log/web.log:10:01 ERROR DISK_FULL' }],
          },
        },
        {
          type: 'summary',
          points: ['grep affiche les lignes qui contiennent un motif.', '`-r` pour un dossier entier, `-n` pour les numéros.', 'Statut : 0 trouvé, 1 rien, 2 erreur.'],
        },
      ],
    },
    {
      id: 'l5-4',
      title: 'Les motifs de grep, et qui les interprète',
      minutes: 9,
      source: 'CM2, pages 19 et 20',
      blocks: [
        {
          type: 'text',
          body: 'Le motif de grep est une **expression régulière**. Elle ressemble aux motifs du shell, mais les symboles ne veulent pas dire la même chose.',
        },
        {
          type: 'table',
          headers: ['Expression', 'Sens dans grep'],
          rows: [
            ['`.`', 'N’importe quel caractère, exactement un'],
            ['`m*`', 'Zéro, une ou plusieurs fois la lettre m'],
            ['`[1-3]`', 'Un chiffre entre 1 et 3'],
          ],
        },
        {
          type: 'pitfall',
          body: 'Dans grep, **`*` répète ce qui est juste avant**. Pour dire « n’importe quoi », on écrit `.*` (n’importe quel caractère, répété). Dans le shell, `*` tout seul voulait déjà dire « n’importe quoi ».',
        },
        {
          type: 'command',
          cmd: "grep 'L.*s' names.txt",
          explain: 'Les lignes avec un L, puis n’importe quoi, puis un s : ici, Linus.',
        },
        {
          type: 'table',
          title: 'Qui interprète le motif ?',
          headers: ['Commande', 'Qui lit le motif', 'Quel genre de motif'],
          rows: [
            ["`printf '%s\\n' *.log`", 'Le **shell**', 'Motif de noms de fichiers'],
            ["`grep 'DISK.*' app.log`", '**grep**', 'Expression régulière'],
            ["`find . -name '*.log'`", '**find**', 'Motif de noms, entre guillemets'],
          ],
        },
        {
          type: 'choice',
          id: 'c5-2',
          question: "Dans `grep 'ab*c' fichier`, quelle ligne correspond ?",
          options: ['abbbc', 'axyzc', 'a*c seulement'],
          answer: 0,
          explain: '`b*` veut dire « zéro, un ou plusieurs b ». abbbc correspond, ac aussi. axyzc non : il faudrait `a.*c`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e5-8',
            prompt: 'Affiche les lignes d’erreur de `app.log` qui ont eu lieu à **10:01 ou 10:02**, avec un seul motif utilisant des crochets.',
            hints: ['Les heures sont 10:01 et 10:02. Seul le dernier chiffre change.', 'Un chiffre entre 1 et 2 s’écrit [1-2].', "Tape `grep '10:0[1-2]' app.log`."],
            solution: "grep '10:0[1-2]' app.log",
            explain: '`[1-2]` correspond à un seul caractère : 1 ou 2.',
            checks: [{ kind: 'output', equals: '10:01 ERROR DISK_FULL\n10:02 ERROR TIMEOUT\n' }],
          },
        },
        {
          type: 'summary',
          points: ['Dans grep : `.` = un caractère, `*` = répète ce qui précède, `[1-3]` = un caractère parmi.', '`.*` = n’importe quoi.', 'Le shell, grep et find interprètent chacun leurs propres motifs.'],
        },
      ],
    },
  ],
}
