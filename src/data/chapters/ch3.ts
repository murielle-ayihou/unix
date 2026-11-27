import type { Chapter } from '@/types/content'

export const ch3: Chapter = {
  id: 'ch3',
  num: 3,
  title: 'Les droits d’accès',
  subtitle: 'Qui peut lire, écrire ou exécuter ce fichier ?',
  icon: 'ShieldCheck',
  stage: 1,
  lessons: [
    {
      id: 'l3-1',
      title: 'Utilisateurs, groupes et propriétaires',
      minutes: 7,
      source: 'CM1, page 42',
      blocks: [
        {
          type: 'text',
          body: 'Sur un système Linux, plusieurs personnes partagent la même machine. Chaque fichier a un **propriétaire** (un utilisateur) et un **groupe**.',
        },
        {
          type: 'analogy',
          body: 'Imagine un casier à la fac. Il t’appartient : tu en es la **propriétaire**. Ton groupe de TD a peut-être une clé pour regarder dedans : c’est le **groupe**. Et les autres étudiants n’ont peut-être aucun droit : ce sont les **autres**.',
        },
        {
          type: 'table',
          headers: ['Commande', 'Ce qu’elle montre'],
          rows: [
            ['`whoami`', 'Ton nom d’utilisateur'],
            ['`id`', 'Ton identité et tous tes groupes'],
            ['`ls -l`', 'Le propriétaire, le groupe et les droits de chaque fichier'],
            ['`ls -ld .`', 'Les détails du dossier lui-même, pas de son contenu'],
          ],
        },
        {
          type: 'command',
          cmd: 'id',
          output: 'uid=1000(alice) gid=1000(alice) groups=1000(alice),1001(students)',
          explain: '**uid** : ton numéro d’utilisateur. **gid** : ton groupe principal. **groups** : tous tes groupes. Ici, Alice fait aussi partie du groupe students.',
        },
        {
          type: 'command',
          cmd: 'ls -ld .',
          explain: 'Avec **-d**, ls montre le dossier **lui-même** (ici `.`, le dossier courant), au lieu de lister ce qu’il contient.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e3-1',
            prompt: 'Affiche les détails du dossier `documents` **lui-même**, pas de son contenu.',
            hints: ['Il faut ls avec deux options : le format long, et celle qui montre le dossier lui-même.', 'Ces options sont -l et -d. Tu peux les coller : -ld.', 'Tape `ls -ld documents`.'],
            solution: 'ls -ld documents',
            explain: 'Une seule ligne, qui commence par d : c’est un dossier. Tu vois son propriétaire (alice), son groupe (alice) et ses droits.',
            checks: [
              { kind: 'output', includes: 'drwx' },
              { kind: 'output', includes: 'documents' },
              { kind: 'output', excludes: 'cv.txt' },
            ],
          },
        },
        {
          type: 'summary',
          points: ['Chaque fichier a un **propriétaire** et un **groupe**.', '`whoami` et `id` : qui suis-je ?', '`ls -l` montre les droits, `ls -ld` ceux d’un dossier.'],
        },
      ],
    },
    {
      id: 'l3-2',
      title: 'Lire les droits',
      minutes: 9,
      source: 'CM1, pages 43 et 44',
      blocks: [
        {
          type: 'text',
          body: 'Quand tu fais `ls -l`, chaque ligne commence par 10 caractères, comme `-rwxr-xr--`. C’est la carte d’identité des droits du fichier.',
        },
        {
          type: 'tree',
          title: 'Décomposer -rwxr-xr--',
          lines:
            '  -    rwx    r-x    r--\n  │     │      │      │\n  │     │      │      └── o : les autres (others)\n  │     │      └───────── g : le groupe (group)\n  │     └──────────────── u : le propriétaire (user)\n  └────────────────────── le type : - fichier, d dossier, l lien',
          caption: 'Lis de gauche à droite : d’abord le type, puis trois paquets de trois lettres. Ici : le propriétaire peut tout faire (rwx), le groupe peut lire et exécuter (r-x), les autres peuvent seulement lire (r--). Un tiret veut dire « droit absent ».',
        },
        {
          type: 'table',
          title: 'Ce que permettent r, w et x',
          headers: ['Lettre', 'Sur un fichier', 'Sur un dossier'],
          rows: [
            ['**r** (read)', 'Lire le contenu', 'Lister les noms qu’il contient'],
            ['**w** (write)', 'Modifier le contenu', 'Ajouter ou supprimer des éléments'],
            ['**x** (execute)', 'L’exécuter comme un programme', 'Le traverser : y entrer et atteindre ce qu’il contient'],
          ],
        },
        {
          type: 'pitfall',
          body: 'Sur un **dossier**, x ne veut pas dire « exécuter » mais « **traverser** ». Sans x sur un dossier, tu ne peux pas y entrer avec cd, ni ouvrir les fichiers qu’il contient, même si tu vois leurs noms.',
        },
        {
          type: 'table',
          title: 'Les classes',
          headers: ['Lettre', 'S’applique à'],
          rows: [
            ['**u**', 'Le propriétaire du fichier (user)'],
            ['**g**', 'Les membres du groupe du fichier'],
            ['**o**', 'Les autres utilisateurs (others)'],
            ['**a**', 'Les trois à la fois, avec chmod (all)'],
          ],
        },
        {
          type: 'choice',
          id: 'c3-1',
          question: 'Dans `-rw-r-----`, que peut faire le groupe ?',
          options: ['Lire et écrire', 'Seulement lire', 'Rien du tout'],
          answer: 1,
          explain: 'Le deuxième paquet de trois lettres est `r--` : le groupe peut seulement lire.',
        },
        {
          type: 'choice',
          id: 'c3-2',
          question: 'Sur un dossier, quelle lettre permet de le traverser ?',
          options: ['r', 'w', 'x'],
          answer: 2,
          explain: '**x** sur un dossier = traverser. r permet seulement de lister les noms.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e3-2',
            prompt: 'Affiche les droits du fichier `run.sh`. Le propriétaire peut-il l’exécuter ?',
            hints: ['Les droits s’affichent avec le format long de ls.', 'Donne le nom du fichier en argument.', 'Tape `ls -l run.sh`.'],
            solution: 'ls -l run.sh',
            explain: '`-rw-r--r--` : le propriétaire a rw-, sans x. Il ne peut donc pas l’exécuter directement. On corrige ça dans la leçon suivante.',
            checks: [{ kind: 'output', includes: '-rw-r--r--' }],
          },
        },
        {
          type: 'summary',
          points: ['10 caractères : le type, puis u, g, o.', 'r = lire, w = écrire, x = exécuter (fichier) ou traverser (dossier).', 'Un tiret = droit absent.'],
        },
      ],
    },
    {
      id: 'l3-3',
      title: 'Changer les droits avec chmod',
      minutes: 12,
      source: 'CM1, pages 45 à 47',
      blocks: [
        {
          type: 'text',
          body: '**chmod** (change mode) change les droits. Seul le propriétaire du fichier, ou l’administrateur, peut le faire. Il y a deux façons d’écrire les droits : en lettres ou en chiffres.',
        },
        {
          type: 'text',
          title: 'La forme en lettres',
          body: 'On écrit : **qui** (u, g, o, a), puis **quoi faire** (+ ajouter, - retirer, = fixer exactement), puis **quels droits** (r, w, x).',
        },
        {
          type: 'command',
          cmd: 'chmod u+x script.sh',
          tips: {
            chmod: 'La commande : changer les droits.',
            'u+x': 'Le mode : u (propriétaire), + (ajouter), x (exécuter). Sans espace !',
            'script.sh': 'Le fichier concerné.',
          },
          explain: 'Ajoute le droit d’exécuter au propriétaire.',
        },
        {
          type: 'command',
          cmd: 'chmod go-w notes.txt',
          explain: 'Retire (-) le droit d’écrire (w) au groupe (g) et aux autres (o).',
        },
        {
          type: 'command',
          cmd: 'chmod u=rw,g=r,o= notes.txt',
          explain: 'Fixe exactement : propriétaire rw, groupe r, autres rien. Les virgules séparent les classes, **sans espace**.',
        },
        {
          type: 'text',
          title: 'La forme en chiffres',
          body: 'Chaque droit vaut un nombre : **r = 4**, **w = 2**, **x = 1**. Pour chaque classe, on additionne. On écrit trois chiffres : propriétaire, groupe, autres, dans cet ordre.',
        },
        {
          type: 'table',
          headers: ['Classe', 'Droits', 'Calcul', 'Chiffre'],
          rows: [
            ['Propriétaire', 'rwx', '4 + 2 + 1', '**7**'],
            ['Groupe', 'rw-', '4 + 2 + 0', '**6**'],
            ['Autres', 'r--', '4 + 0 + 0', '**4**'],
          ],
        },
        {
          type: 'command',
          cmd: 'chmod 764 notes.txt',
          explain: '7 pour le propriétaire (rwx), 6 pour le groupe (rw-), 4 pour les autres (r--).',
        },
        {
          type: 'tip',
          body: 'Les chiffres à connaître : **7** = rwx, **6** = rw-, **5** = r-x, **4** = r--, **0** = ---.',
        },
        {
          type: 'choice',
          id: 'c3-3',
          question: 'Que donne `640` pour un fichier ?',
          options: ['Propriétaire rw-, groupe r--, autres ---', 'Propriétaire rwx, groupe r--, autres ---', 'Propriétaire rw-, groupe rw-, autres ---'],
          answer: 0,
          explain: '6 = 4 + 2 = rw-. 4 = r--. 0 = ---.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e3-3',
            prompt: 'Donne le droit d’**exécution** au **propriétaire** de `run.sh`, sans toucher aux autres droits.',
            hints: ['Utilise la forme en lettres : qui, quoi faire, quel droit.', 'Qui = u, quoi faire = +, quel droit = x.', 'Tape `chmod u+x run.sh`.'],
            solution: 'chmod u+x run.sh',
            explain: 'Vérifie avec `ls -l run.sh` : `-rwxr--r--`. Le propriétaire a maintenant x. Les autres droits n’ont pas bougé.',
            checks: [{ kind: 'mode', path: '~/run.sh', mode: 'rwxr--r--' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e3-4',
            prompt: 'Mets les droits de `names.txt` à : propriétaire **rw-**, groupe **r--**, autres **rien**. Utilise la forme en **chiffres**.',
            hints: ['rw- = 4 + 2. r-- = 4. --- = 0.', 'Le mode en chiffres est donc 640.', 'Tape `chmod 640 names.txt`.'],
            solution: 'chmod 640 names.txt',
            explain: '6 (rw-), 4 (r--), 0 (---). `chmod u=rw,g=r,o= names.txt` donne exactement le même résultat.',
            checks: [
              { kind: 'mode', path: '~/names.txt', mode: 'rw-r-----' },
              { kind: 'line', includes: '640' },
            ],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e3-5',
            prompt: 'Essaie d’ajouter le droit de lecture aux autres sur `/etc/shadow`, un fichier qui appartient à root. Que se passe-t-il ?',
            hints: ['Utilise chmod, comme d’habitude.', 'Les autres = o, ajouter = +, lire = r.', 'Tape `chmod o+r /etc/shadow`.'],
            solution: 'chmod o+r /etc/shadow',
            explain: '« Operation not permitted » : seul le propriétaire (ici root) peut changer les droits. Heureusement, sinon n’importe qui pourrait s’ouvrir tous les fichiers !',
            checks: [
              { kind: 'used', name: 'chmod' },
              { kind: 'errors', includes: 'Operation not permitted' },
            ],
          },
        },
        {
          type: 'pitfall',
          body: 'Pas d’espace dans le mode : `chmod u+x run.sh`, et non `chmod u + x run.sh`.',
        },
        {
          type: 'summary',
          points: [
            'Lettres : qui (u g o a) + quoi (+ - =) + droits (r w x).',
            'Chiffres : r = 4, w = 2, x = 1, on additionne pour u, g, o.',
            'Seul le propriétaire peut faire chmod.',
          ],
        },
      ],
    },
    {
      id: 'l3-4',
      title: '« Je vois le nom, mais je ne peux pas le lire »',
      minutes: 7,
      source: 'CM1, pages 48 et 49',
      blocks: [
        {
          type: 'text',
          body: 'Voici un cas classique, tiré de ton cours. Un serveur contient ce dossier partagé :',
        },
        {
          type: 'tree',
          lines: 'drwxr-----  alice  students  shared/\n-rw-r-----  alice  students  shared/notes.txt',
          caption: 'Bob fait partie du groupe **students**. Il peut voir le nom notes.txt, mais il ne peut pas l’ouvrir. Pourquoi ?',
        },
        {
          type: 'choice',
          id: 'c3-4',
          question: 'Pourquoi Bob ne peut-il pas ouvrir shared/notes.txt ?',
          options: [
            'Le fichier notes.txt n’a pas le droit r pour le groupe',
            'Le dossier shared n’a pas le droit x pour le groupe',
            'Bob n’est pas dans le groupe students',
          ],
          answer: 1,
          explain: 'Regarde le dossier : `drwxr-----`. Le groupe a **r** (il peut lister les noms) mais pas **x** (il ne peut pas traverser le dossier). Sans x, impossible d’atteindre le fichier, même si le fichier lui-même autorise la lecture au groupe.',
        },
        {
          type: 'text',
          body: 'La solution, si l’équipe doit pouvoir y accéder : la propriétaire ajoute au groupe le droit de traverser, avec `chmod g+x shared`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e3-6',
            prompt: 'Tu es Alice, la propriétaire. Ton dossier `shared` a le même problème. Donne au groupe le droit de **traverser** le dossier `shared`.',
            hints: ['Traverser un dossier, c’est le droit x.', 'Pour le groupe : g. Pour ajouter : +.', 'Tape `chmod g+x shared`.'],
            solution: 'chmod g+x shared',
            explain: 'Vérifie avec `ls -ld shared` : `drwxr-x---`. Les membres du groupe students peuvent maintenant entrer dans shared et lire notes.txt.',
            checks: [{ kind: 'mode', path: '~/shared', mode: 'rwxr-x---' }],
          },
        },
        {
          type: 'summary',
          points: [
            'Pour ouvrir un fichier, il faut **x sur chaque dossier** du chemin, puis **r** sur le fichier.',
            'Résumé du CM1 : repérer la configuration, les logiciels, les données et les journaux.',
            'Lister et lire des fichiers, en mettant des guillemets autour des noms avec espaces.',
            'Vérifier les droits du propriétaire, du groupe et des autres.',
          ],
        },
      ],
    },
  ],
}
