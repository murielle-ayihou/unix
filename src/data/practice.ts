// TD et TP guidés : mêmes blocs que les leçons, méthode d'abord, puis application.
import type { Chapter } from '@/types/content'

const TD2_SETUP = [
  'mkdir practice practice/user1 practice/user2',
  "echo 'contenu de f1' > practice/user1/f1",
  "echo 'contenu de f2' > practice/user1/f2",
  "echo 'contenu de f3' > practice/user1/f3",
  "echo 'contenu de f4' > practice/user2/f4",
  'cd practice/user2',
]

export const TP_URL = 'https://nunix.univ-rennes.fr/tp-files.zip'

const TP_BASE = ['mkdir NUnix', 'mkdir NUnix/tp1', 'cd NUnix', `wget ${TP_URL}`, 'unzip tp-files.zip', 'cd']
const TP_EXPORT = [...TP_BASE, 'export tpfiles=/home/alice/NUnix/files']
const TP_COPIED = [...TP_EXPORT, 'cp "$tpfiles"/* NUnix/tp1', 'cd NUnix/tp1']
const TP_BUILT = [...TP_COPIED, 'make']

export const tdChapter: Chapter = {
  id: 'td',
  num: 0,
  title: 'TD1 · Langages de commande',
  subtitle: 'Les exercices de ta fiche de TD, pas à pas',
  icon: 'ClipboardList',
  stage: 2,
  lessons: [
    {
      id: 'td-1',
      title: 'Exercice 1 : caractères spéciaux',
      minutes: 12,
      source: 'TD1, exercice 1',
      blocks: [
        {
          type: 'text',
          title: 'L’énoncé',
          body: 'Lister les entrées de `/usr/bin` dont le nom :\n- commence par m ;\n- commence par m et comporte exactement trois caractères ;\n- commence par m et comporte au moins trois caractères ;\n- commence par m et comporte une extension (un suffixe après un point).',
        },
        {
          type: 'text',
          title: 'La méthode',
          body: 'On utilise **ls** avec un **motif** que le shell remplace par les noms qui correspondent. Rappel des trois symboles :\n- `*` = zéro, un ou plusieurs caractères ;\n- `?` = exactement un caractère ;\n- `[abc]` = un caractère parmi a, b, c.\n\nAstuce : on traduit la phrase en motif, morceau par morceau. « commence par m » = `m` au début, puis `*` pour la suite.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-1a',
            prompt: 'Question 1 : liste les entrées de `/usr/bin` dont le nom **commence par m**.',
            hints: ['Le chemin, puis le motif : /usr/bin/ suivi du motif.', 'Commence par m, puis n’importe quoi : m*', 'Tape `ls /usr/bin/m*`.'],
            solution: 'ls /usr/bin/m*',
            explain: 'Le shell remplace `/usr/bin/m*` par tous les chemins qui correspondent, puis ls les affiche. `ls -d /usr/bin/m*` est encore plus sûr : -d évite que ls liste le contenu d’un éventuel dossier.',
            checks: [{ kind: 'words', includes: ['/usr/bin/man', '/usr/bin/m4', '/usr/bin/mount.nfs'], excludes: ['/usr/bin/ls'] }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-1b',
            prompt: 'Question 2 : ceux qui commencent par m et ont **exactement trois caractères**.',
            hints: ['Trois caractères = m, puis exactement deux autres caractères.', 'Un caractère exactement, c’est ?', 'Tape `ls /usr/bin/m??`.'],
            solution: 'ls /usr/bin/m??',
            explain: 'm, puis ?, puis ? : exactement trois caractères. `m4` (deux caractères) et `make` (quatre) ne sont pas affichés.',
            checks: [{ kind: 'words', includes: ['/usr/bin/man', '/usr/bin/mtr', '/usr/bin/mpv'], excludes: ['/usr/bin/m4', '/usr/bin/make'] }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-1c',
            prompt: 'Question 3 : ceux qui commencent par m et ont **au moins trois caractères**.',
            hints: ['Au moins trois = m, puis deux caractères obligatoires, puis peut-être d’autres.', 'Deux caractères obligatoires : ??. Peut-être d’autres : *.', 'Tape `ls /usr/bin/m??*`.'],
            solution: 'ls /usr/bin/m??*',
            explain: 'Les deux ? obligent la présence de deux caractères après m, et l’étoile autorise la suite. `m4` et `mc` disparaissent, `make` et `man` restent.',
            checks: [{ kind: 'words', includes: ['/usr/bin/man', '/usr/bin/make', '/usr/bin/mkdir'], excludes: ['/usr/bin/m4', '/usr/bin/mc'] }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-1d',
            prompt: 'Question 4 : ceux qui commencent par m et ont une **extension**, c’est-à-dire un suffixe après un point.',
            hints: ['Il faut un point quelque part après le m.', 'm, n’importe quoi, un point, n’importe quoi : m*.*', 'Tape `ls /usr/bin/m*.*`.'],
            solution: 'ls /usr/bin/m*.*',
            explain: 'Le point ici est un caractère normal (dans un motif du shell, le point n’a rien de spécial). Pour exiger au moins un caractère après le point : `m*.?*`.',
            checks: [{ kind: 'words', includes: ['/usr/bin/mount.nfs', '/usr/bin/mcheck.py', '/usr/bin/mtrace.pl'], excludes: ['/usr/bin/make', '/usr/bin/man'] }],
          },
        },
        {
          type: 'summary',
          points: ['`m*` : commence par m.', '`m??` : exactement trois caractères.', '`m??*` : au moins trois caractères.', '`m*.*` : avec une extension.'],
        },
      ],
    },
    {
      id: 'td-2',
      title: 'Exercice 2 : redirections',
      minutes: 15,
      source: 'TD1, exercice 2',
      blocks: [
        {
          type: 'text',
          title: 'L’énoncé',
          body: 'On considère l’arborescence suivante. Le répertoire courant est **user2**.',
        },
        {
          type: 'tree',
          lines: 'practice/\n├── user1/\n│   ├── f1\n│   ├── f2\n│   └── f3\n└── user2/\n    └── f4',
          caption: 'Lis-le comme un arbre : practice contient deux dossiers, user1 (avec f1, f2, f3) et user2 (avec f4). Tu es dans **user2** : f4 est juste à côté de toi, et f1 est dans le dossier « voisin » user1.',
        },
        {
          type: 'text',
          title: 'La méthode',
          body: '1. Pour atteindre user1 depuis user2 : on **remonte** dans practice avec `..`, puis on **descend** dans user1. Donc f1 = `../user1/f1`.\n2. Avec **cat** et les redirections :\n- `cat > fichier` : ce que tu tapes au clavier va dans le fichier (Ctrl+D pour finir) ;\n- `cat a b > c` : a puis b, mis bout à bout dans c ;\n- `>>` : ajouter à la fin.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-2a',
            setup: TD2_SETUP,
            prompt: 'Échauffement : depuis user2, affiche le fichier **f1** de user1, avec un **chemin relatif**.',
            hints: ['Il faut remonter d’un niveau, vers practice.', 'Puis descendre dans user1 : ../user1/f1', 'Tape `cat ../user1/f1`.'],
            solution: 'cat ../user1/f1',
            explain: '`..` remonte de user2 vers practice, puis `user1/f1` descend vers le fichier.',
            checks: [{ kind: 'output', equals: 'contenu de f1\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-2b',
            setup: TD2_SETUP,
            prompt: 'Question 1 : crée **f5** contenant la ligne `5 2 3 -1`, en utilisant **cat**.',
            hints: ['cat sans fichier lit le clavier. Redirige sa sortie vers f5.', 'Tape cat > f5, Entrée, puis la ligne 5 2 3 -1, Entrée, puis Ctrl+D.', '`cat > f5`, puis tape `5 2 3 -1`, Entrée, et Ctrl+D (bouton en bas du terminal sur téléphone).'],
            solution: 'cat > f5',
            explain: 'cat a lu le clavier et a tout écrit dans f5. `echo \'5 2 3 -1\' > f5` donne le même fichier, mais l’énoncé demande cat.',
            checks: [{ kind: 'content', path: '~/practice/user2/f5', equals: '5 2 3 -1\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-2c',
            setup: [...TD2_SETUP, "echo '5 2 3 -1' > f5"],
            prompt: 'Question 2 : crée **f6** contenant **f5 suivi de f4**.',
            hints: ['cat met les fichiers bout à bout, dans l’ordre des arguments.', 'cat f5 f4, puis redirige vers f6.', 'Tape `cat f5 f4 > f6`.'],
            solution: 'cat f5 f4 > f6',
            explain: 'f6 contient d’abord la ligne de f5, puis celle de f4.',
            checks: [{ kind: 'content', path: '~/practice/user2/f6', equals: '5 2 3 -1\ncontenu de f4\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-2d',
            setup: [...TD2_SETUP, "echo '5 2 3 -1' > f5", 'cat f5 f4 > f6'],
            prompt: 'Question 3 : **ajoute** le fichier f1 de user1 **à la fin** de f6.',
            hints: ['Ajouter à la fin, c’est >>.', 'Le chemin de f1 depuis user2 : ../user1/f1', 'Tape `cat ../user1/f1 >> f6`.'],
            solution: 'cat ../user1/f1 >> f6',
            explain: 'Avec `>`, tu aurais effacé le contenu de f6. Avec `>>`, la ligne de f1 s’ajoute à la fin.',
            checks: [{ kind: 'content', path: '~/practice/user2/f6', equals: '5 2 3 -1\ncontenu de f4\ncontenu de f1\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-2e',
            setup: TD2_SETUP,
            prompt: 'Question 4 : copie le fichier **f2 de user1** dans un nouveau fichier **f7 de user2**, avec cat.',
            hints: ['Tu es dans user2 : f7 sera créé ici.', 'cat lit ../user1/f2 et on redirige vers f7.', 'Tape `cat ../user1/f2 > f7`.'],
            solution: 'cat ../user1/f2 > f7',
            explain: 'C’est une copie faite avec cat et une redirection. `cp ../user1/f2 f7` donnerait le même résultat.',
            checks: [{ kind: 'content', path: '~/practice/user2/f7', equals: 'contenu de f2\n' }],
          },
        },
        {
          type: 'summary',
          points: ['Depuis user2, f1 = `../user1/f1`.', '`cat > f5` : du clavier vers un fichier (Ctrl+D pour finir).', '`cat f5 f4 > f6` : mettre bout à bout.', '`>>` : ajouter à la fin.'],
        },
      ],
    },
    {
      id: 'td-6',
      title: 'Exercice 6 : lire des commandes find',
      minutes: 15,
      source: 'TD, exercice 6 (fiche du CM)',
      blocks: [
        {
          type: 'text',
          title: 'L’énoncé',
          body: 'Expliquer chaque commande. Repérer les visites de dossiers inutiles ou les motifs ambigus.',
        },
        {
          type: 'text',
          title: 'La méthode',
          body: 'Pour lire une commande find, on la découpe toujours en trois : **où** on commence, **quels critères**, **quelle action**. Puis on se demande : find visite-t-il des endroits inutiles ? Le motif est-il protégé par des guillemets ?',
        },
        {
          type: 'command',
          cmd: "find /var/log -exec grep 'www.univ-rennes1.fr' {} \\;",
          explain: '**Où** : /var/log et tous ses sous-dossiers. **Critères** : aucun. **Action** : lancer grep sur chaque élément trouvé.\n\n**Problème** : sans `-type f`, grep est aussi lancé sur les **dossiers** (dont /var/log lui-même), ce qui produit des erreurs « Is a directory ». Et grep est relancé une fois par fichier.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-6a',
            prompt: 'Améliore cette commande : ne lance grep **que sur les fichiers ordinaires**, et **fais taire** les messages d’erreur.',
            hints: ['Ajoute le critère -type f avant -exec.', 'Ajoute 2>/dev/null à la fin pour les erreurs.', "Tape `find /var/log -type f -exec grep 'www.univ-rennes1.fr' {} \\; 2>/dev/null`."],
            solution: "find /var/log -type f -exec grep 'www.univ-rennes1.fr' {} \\; 2>/dev/null",
            explain: 'On trouve la ligne du journal web. `grep -r \'www.univ-rennes1.fr\' /var/log 2>/dev/null` fait la même chose en une seule commande grep.',
            checks: [{ kind: 'output', includes: 'www.univ-rennes1.fr' }, { kind: 'line', includes: '-type f' }, { kind: 'line', includes: '/dev/null' }],
          },
        },
        {
          type: 'command',
          cmd: "find . -name 'rc.conf' -exec chmod o+r {} \\;",
          explain: '**Où** : le dossier courant et tous ses sous-dossiers. **Critère** : le nom est exactement rc.conf. **Action** : donner le droit de lecture aux autres (o+r) sur chaque fichier trouvé.\n\nLe motif est bien protégé par des guillemets. Attention : c’est une commande qui **modifie** des droits partout dans l’arborescence.',
        },
        {
          type: 'command',
          cmd: "find /usr/local -type f -name '*.html'",
          explain: '**Où** : /usr/local. **Critères** : fichiers ordinaires dont le nom finit par .html. **Action** : aucune indiquée, donc find **affiche** les chemins (comme -print). Cette commande est correcte : motif entre guillemets, et -type f évite les dossiers.',
        },
        {
          type: 'choice',
          id: 'c-td6-1',
          question: "Pourquoi `find . -name *.html` (sans guillemets) est-il ambigu ?",
          options: [
            'find ne comprend pas l’étoile',
            'Le shell peut remplacer *.html par les fichiers du dossier courant avant que find démarre',
            'Il faut toujours -type f avec -name',
          ],
          answer: 1,
          explain: 'S’il y a des .html dans le dossier courant, le shell les met à la place du motif. find reçoit alors des noms précis, ou même plusieurs arguments, et la recherche n’est plus la bonne.',
        },
        {
          type: 'text',
          title: 'Deuxième partie : qui gère la redirection ?',
          body: 'Analyser cette commande avant de la lancer :',
        },
        {
          type: 'command',
          cmd: "find . -name 'tp2' -exec {} < f_in > {}.out \\;",
          explain: 'Le piège : les redirections `< f_in` et `> {}.out` sont lues par le **shell**, avant que find ne démarre. Elles ne font pas partie de ce que -exec lance.',
        },
        {
          type: 'choice',
          id: 'c-td6-2',
          question: 'Quel programme ouvre `f_in` et `{}.out` ?',
          options: ['find', 'Le programme tp2 trouvé', 'Le shell (Bash), une seule fois, pour find'],
          answer: 2,
          explain: 'Bash ouvre f_in comme entrée de **find**, et crée {}.out comme sortie de **find**, avant même de le lancer.',
        },
        {
          type: 'choice',
          id: 'c-td6-3',
          question: 'find remplace-t-il `{}` dans le nom `{}.out` ?',
          options: ['Oui, il crée un .out par programme', 'Non, un fichier appelé littéralement {}.out est créé'],
          answer: 1,
          explain: 'find ne voit jamais ce nom : le shell l’a déjà utilisé. Le fichier s’appelle vraiment `{}.out`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'td1-6b',
            setup: ["echo 'données' > f_in"],
            prompt: 'Vérifie-le : lance la commande `find . -name \'tp2\' -exec {} < f_in > {}.out \\;`, puis affiche le contenu du dossier.',
            hints: ['Tape la commande telle quelle (il n’y a pas de programme tp2 ici, ce n’est pas grave).', 'Puis ls pour voir les fichiers.', "Tape `find . -name 'tp2' -exec {} < f_in > {}.out \\;` puis `ls`."],
            solution: "find . -name 'tp2' -exec {} < f_in > {}.out \\;\nls",
            explain: 'Un fichier nommé `{}.out` est apparu : c’est le shell qui l’a créé. Pour donner à chaque programme son propre fichier, il faut que la redirection soit faite **par un shell lancé pour chaque résultat** : `find . -name \'tp2\' -exec sh -c \'"$1" < f_in > "$1.out"\' sh {} \\;`.',
            checks: [{ kind: 'exists', path: '~/{}.out', type: 'file' }],
          },
        },
        {
          type: 'summary',
          points: ['Lire find : où, quels critères, quelle action.', '`-type f` évite de lancer une commande sur les dossiers.', 'Les redirections sur la ligne de find concernent find, pas les commandes de -exec.'],
        },
      ],
    },
  ],
}

export const tpChapter: Chapter = {
  id: 'tp',
  num: 0,
  title: 'TP1-2 · Commandes et scripts shell',
  subtitle: 'Les manipulations de ton TP, dans le terminal simulé',
  icon: 'FlaskConical',
  stage: 2,
  lessons: [
    {
      id: 'tp-1',
      title: 'Partie 1 : pour commencer',
      minutes: 15,
      source: 'TP1-2, partie 1',
      blocks: [
        {
          type: 'tip',
          body: 'Ce TP utilise des fichiers fournis par tes profs (tp-files.zip). Racine en fournit sa **propre version** : les noms sont les mêmes, mais les programmes prog1 et prog2 peuvent se comporter un peu différemment des vrais. Le but ici est de maîtriser **les commandes**.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-1a',
            prompt: 'Question 1 : lance `pwd`, puis `echo "$HOME"`.',
            hints: ['Deux commandes, l’une après l’autre.', 'pwd affiche le dossier courant, echo "$HOME" affiche la variable HOME.', 'Tape `pwd`, puis `echo "$HOME"`.'],
            solution: 'pwd\necho "$HOME"',
            explain: 'Les deux affichent /home/alice. pwd montre **où tu es**, $HOME contient **ton dossier personnel**. Ils sont identiques parce que le terminal démarre dans ton dossier personnel.',
            checks: [{ kind: 'output', equals: '/home/alice\n' }, { kind: 'line', includes: 'HOME' }],
          },
        },
        {
          type: 'choice',
          id: 'c-tp1-1',
          question: 'Quelle commande permet de revenir dans ton dossier personnel depuis n’importe où ?',
          options: ['cd ..', 'cd', 'pwd'],
          answer: 1,
          explain: '`cd` tout seul (ou `cd ~`, ou `cd "$HOME"`) ramène dans le dossier personnel. `cd ..` ne remonte que d’un niveau.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-1b',
            prompt: 'Questions 2 et 3 : crée un dossier **NUnix** dans ton dossier personnel, vérifie sa création, puis **entre dedans** en complétant son nom avec **Tab**.',
            hints: ['mkdir NUnix pour créer, ls pour vérifier.', 'Pour entrer : cd NU puis Tab, qui complète le nom.', '`mkdir NUnix`, `ls`, puis `cd NUnix`.'],
            solution: 'mkdir NUnix\nls\ncd NUnix',
            explain: 'Tab complète le nom à ta place. Si plusieurs noms commencent pareil, appuie deux fois sur Tab pour voir la liste.',
            checks: [{ kind: 'cwd', path: '~/NUnix' }],
          },
        },
        {
          type: 'tip',
          body: 'Question 4 : les flèches **Haut** et **Bas** parcourent les commandes déjà tapées.\n\nQuestion 5 : dans un vrai terminal Linux, **Ctrl+Shift+C** copie et **Ctrl+Shift+V** colle (ou sélectionner puis clic du milieu). Dans Racine, le collage de ton navigateur marche aussi.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-1c',
            setup: ['mkdir NUnix', 'cd NUnix'],
            prompt: 'Questions 4 et 6 : tu es dans NUnix. Crée un dossier **tp1** dans NUnix, puis réaffiche le **chemin absolu** du dossier courant.',
            hints: ['mkdir tp1 pour créer le dossier.', 'Le chemin absolu du dossier courant : pwd (ou la flèche Haut pour retrouver une ancienne commande).', '`mkdir tp1`, puis `pwd`.'],
            solution: 'mkdir tp1\npwd',
            explain: '/home/alice/NUnix : un chemin absolu commence par /.',
            checks: [{ kind: 'exists', path: '~/NUnix/tp1', type: 'dir' }, { kind: 'output', equals: '/home/alice/NUnix\n' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-1d',
            setup: ['mkdir NUnix', 'mkdir NUnix/tp1', 'cd NUnix'],
            prompt: `Question 7 : dans ~/NUnix, télécharge l’archive avec **wget** (adresse : ${TP_URL}), puis **décompresse**-la avec unzip. Vérifie que files et tp1 sont deux dossiers distincts.`,
            hints: ['wget suivi de l’adresse télécharge le fichier dans le dossier courant.', 'Puis unzip tp-files.zip, puis ls.', `\`wget ${TP_URL}\`, \`unzip tp-files.zip\`, puis \`ls\`.`],
            solution: `wget ${TP_URL}\nunzip tp-files.zip\nls`,
            explain: 'ls montre bien files, tp1 et tp-files.zip côte à côte dans NUnix.',
            checks: [{ kind: 'exists', path: '~/NUnix/files/prog1.c', type: 'file' }, { kind: 'words', includes: ['files', 'tp1'] }],
          },
        },
        {
          type: 'summary',
          points: ['`pwd` = où je suis, `$HOME` = chez moi.', '`cd` seul ramène chez toi.', 'Tab complète, les flèches rappellent l’historique.', '`wget URL` télécharge, `unzip archive.zip` décompresse.'],
        },
      ],
    },
    {
      id: 'tp-2',
      title: 'Partie 2 : la commande man',
      minutes: 15,
      source: 'TP1-2, partie 2',
      blocks: [
        {
          type: 'text',
          body: '`man commande` affiche le manuel. Dans un vrai terminal : **Espace** avance d’une page, **Entrée** d’une ligne, **q** quitte. Pour les commandes internes à Bash, comme cd et history, on utilise `help cd`.',
        },
        {
          type: 'table',
          title: 'Les commandes et options à consulter',
          headers: ['Commande', 'Ce qu’elle fait'],
          rows: [
            ['`man`, `man -k mot`', 'Le manuel ; -k cherche un mot dans les descriptions'],
            ['`cd`, `cd ..`', 'Changer de dossier ; remonter'],
            ['`ls`, `ls -a`, `ls -l`, `ls -al`', 'Lister ; avec les cachés ; en détail ; les deux'],
            ['`pwd`', 'Le dossier courant'],
            ['`mkdir`, `rmdir`', 'Créer, supprimer un dossier vide'],
            ['`cp`, `cp -R`', 'Copier un fichier ; copier un dossier et son contenu'],
            ['`mv`', 'Déplacer ou renommer'],
            ['`rm`, `rm -R`', 'Supprimer un fichier ; un dossier et son contenu'],
            ['`touch`, `echo`, `cat`', 'Créer un fichier vide ; afficher un texte ; afficher un fichier'],
            ['`history`, `history -c`', 'L’historique ; l’effacer'],
            ['`who`', 'Les utilisateurs connectés'],
            ['`passwd`', 'Changer son mot de passe'],
          ],
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-2a',
            prompt: 'Cherche dans les manuels toutes les commandes qui parlent de **directory**, avec l’option de man prévue pour ça.',
            hints: ['L’option qui cherche un mot dans les descriptions, c’est -k.', 'man -k, puis le mot.', 'Tape `man -k directory`.'],
            solution: 'man -k directory',
            explain: '`man -k` fait la même chose que `apropos`.',
            checks: [{ kind: 'output', includes: 'list directory contents' }, { kind: 'line', includes: '-k' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-2b',
            prompt: 'Affiche l’aide de **cd**. Attention : cd est une commande interne à Bash.',
            hints: ['Pour les commandes internes, ce n’est pas man.', 'C’est help.', 'Tape `help cd`.'],
            solution: 'help cd',
            explain: 'help fonctionne pour les commandes intégrées à Bash : cd, history, export…',
            checks: [{ kind: 'used', name: 'help' }, { kind: 'output', includes: 'change the shell working directory' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-2c',
            prompt: 'Fais une copie **complète** du dossier `documents` (avec son contenu) appelée `documents-copie`.',
            hints: ['cp seul refuse de copier un dossier.', 'Il faut l’option -R (récursif).', 'Tape `cp -R documents documents-copie`.'],
            solution: 'cp -R documents documents-copie',
            explain: 'documents-copie contient bien cv.txt et cours.txt.',
            checks: [{ kind: 'exists', path: '~/documents-copie/cv.txt', type: 'file' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-2d',
            setup: ['cp -R documents documents-copie'],
            prompt: 'Supprime le dossier `documents-copie` **et tout son contenu**.',
            hints: ['rm seul refuse les dossiers, et rmdir refuse les dossiers pleins.', 'C’est rm avec -R.', 'Tape `rm -R documents-copie`.'],
            solution: 'rm -R documents-copie',
            explain: '-R et -r font la même chose pour rm.',
            checks: [{ kind: 'missing', path: '~/documents-copie' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-2e',
            prompt: 'Affiche les utilisateurs **connectés**, puis **efface** ton historique de commandes.',
            hints: ['Les connectés : who.', 'Effacer l’historique : history avec l’option -c.', '`who`, puis `history -c`.'],
            solution: 'who\nhistory -c',
            explain: 'Après history -c, `history` ne montre plus que lui-même.',
            checks: [{ kind: 'line', includes: 'history -c' }],
          },
        },
        {
          type: 'summary',
          points: ['`man` pour les programmes, `help` pour les commandes internes.', '`man -k mot` cherche dans les descriptions.', '`cp -R` et `rm -R` pour les dossiers entiers.'],
        },
      ],
    },
    {
      id: 'tp-3',
      title: 'Partie 3 : variables d’environnement',
      minutes: 12,
      source: 'TP1-2, partie 3',
      blocks: [
        {
          type: 'text',
          body: 'On peut mémoriser un chemin dans une **variable d’environnement**, pour s’en servir depuis n’importe quel dossier :\n\n`export nom_variable=chemin_repertoire`',
        },
        {
          type: 'analogy',
          body: 'C’est comme enregistrer une adresse dans les contacts de ton téléphone : au lieu de retaper l’adresse complète, tu tapes juste le nom du contact.',
        },
        {
          type: 'pitfall',
          body: 'Pas d’espace autour du `=` : `export tpfiles=/home/alice/NUnix/files`. Et pour **utiliser** la variable, on met un **$** devant : `$tpfiles`.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-3a',
            setup: [...TP_BASE, 'cd NUnix/files'],
            prompt: 'Question 1 : tu es dans ~/NUnix/files. Trouve son **chemin absolu** avec pwd, puis stocke-le dans une variable d’environnement nommée **tpfiles**.',
            hints: ['pwd affiche le chemin.', 'export tpfiles= suivi du chemin affiché (ou de $(pwd)).', '`pwd`, puis `export tpfiles=/home/alice/NUnix/files`.'],
            solution: 'pwd\nexport tpfiles=/home/alice/NUnix/files',
            explain: '`export tpfiles=$(pwd)` marchait aussi : `$(pwd)` est remplacé par le résultat de pwd.',
            checks: [{ kind: 'var', name: 'tpfiles', equals: '/home/alice/NUnix/files', exported: true }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-3b',
            setup: [...TP_EXPORT, 'cd NUnix'],
            prompt: 'Question 2 : tu es revenue dans ~/NUnix. Utilise **tpfiles** pour lister le contenu de files.',
            hints: ['ls, puis la variable.', 'Une variable s’utilise avec un $ devant.', 'Tape `ls "$tpfiles"`.'],
            solution: 'ls "$tpfiles"',
            explain: 'Bash a remplacé $tpfiles par le chemin avant de lancer ls.',
            checks: [{ kind: 'output', includes: 'prog1.c' }, { kind: 'line', includes: '$tpfiles' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-3c',
            setup: [...TP_EXPORT, 'cd NUnix'],
            prompt: 'Question 3 : utilise **tpfiles** pour afficher le contenu de **prog1.c**.',
            hints: ['cat, puis le chemin du fichier.', 'Le chemin : la variable, puis /prog1.c', 'Tape `cat "$tpfiles/prog1.c"`.'],
            solution: 'cat "$tpfiles/prog1.c"',
            explain: 'Les guillemets doubles laissent Bash remplacer la variable, tout en protégeant le chemin.',
            checks: [{ kind: 'output', includes: '#include <stdio.h>' }, { kind: 'line', includes: '$tpfiles' }],
          },
        },
        {
          type: 'summary',
          points: ['`export nom=valeur` crée une variable d’environnement.', '`$nom` l’utilise.', '`$(commande)` est remplacé par le résultat de la commande.'],
        },
      ],
    },
    {
      id: 'tp-4',
      title: 'Partie 4 : redirections',
      minutes: 18,
      source: 'TP1-2, partie 4',
      blocks: [
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-4a',
            setup: TP_EXPORT,
            prompt: 'Question 1 : copie le **contenu** du dossier désigné par tpfiles dans **~/NUnix/tp1**, avec cp.',
            hints: ['Le contenu d’un dossier : le chemin, puis /*', 'cp "$tpfiles"/* puis la destination.', 'Tape `cp "$tpfiles"/* ~/NUnix/tp1`.'],
            solution: 'cp "$tpfiles"/* ~/NUnix/tp1',
            explain: 'L’étoile est en dehors des guillemets : le shell la remplace bien par tous les fichiers de files.',
            checks: [{ kind: 'exists', path: '~/NUnix/tp1/prog1.c', type: 'file' }, { kind: 'exists', path: '~/NUnix/tp1/d2', type: 'file' }],
          },
        },
        {
          type: 'text',
          title: 'Question 2 : lire prog1.c',
          body: 'Dans un vrai TP, on ouvre prog1.c dans un éditeur. Lancé depuis le terminal, un éditeur graphique bloque le shell. On ajoute donc **&** pour le lancer en arrière-plan : `gedit prog1.c &`. Dans Racine, il n’y a pas d’éditeur : on lit le fichier avec cat.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-4b',
            setup: TP_COPIED,
            prompt: 'Affiche **prog1.c** pour comprendre ce que fait le programme.',
            hints: ['Tu es dans ~/NUnix/tp1.', 'cat suivi du nom du fichier.', 'Tape `cat prog1.c`.'],
            solution: 'cat prog1.c',
            explain: 'Ce prog1 (version Racine) lit son entrée standard jusqu’au caractère **%**, et écrit le texte en **majuscules** sur sa sortie standard.',
            checks: [{ kind: 'output', includes: 'toupper' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-4c',
            setup: TP_COPIED,
            prompt: 'Question 3 : lance **make** pour compiler les programmes fournis.',
            hints: ['make lit le fichier Makefile du dossier courant.', 'Tu es déjà dans tp1, qui contient le Makefile.', 'Tape `make`.'],
            solution: 'make',
            explain: 'make a fabriqué prog1 et prog2. Lance `ls -l` : ils ont le droit x, ce sont des programmes.',
            checks: [{ kind: 'exists', path: '~/NUnix/tp1/prog1', type: 'file' }, { kind: 'exists', path: '~/NUnix/tp1/prog2', type: 'file' }],
          },
        },
        {
          type: 'table',
          title: 'Les quatre façons de lancer ./prog1',
          headers: ['Entrée standard', 'Sortie standard', 'Commande'],
          rows: [
            ['Clavier', 'Écran', '`./prog1`'],
            ['Fichier d1', 'Écran', '`./prog1 < d1`'],
            ['Clavier', 'Fichier res1', '`./prog1 > res1`'],
            ['Fichier d1', 'Fichier res2', '`./prog1 < d1 > res2`'],
          ],
        },
        {
          type: 'tip',
          body: 'Au clavier, prog1 s’arrête quand tu tapes le caractère **%** puis Entrée. Le `./` devant prog1 veut dire « le programme prog1 qui est **ici** » : le shell ne cherche pas les programmes dans le dossier courant tout seul.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-4d',
            setup: TP_BUILT,
            prompt: 'Cas 1 : lance `./prog1` avec le **clavier** en entrée et l’**écran** en sortie. Tape `bonjour%` puis Entrée.',
            hints: ['Aucune redirection.', 'Tape ./prog1, Entrée, puis ton texte terminé par %.', '`./prog1`, puis `bonjour%`.'],
            solution: './prog1',
            explain: 'BONJOUR s’affiche : prog1 a lu le clavier jusqu’au %, et a écrit à l’écran.',
            checks: [{ kind: 'used', name: './prog1' }, { kind: 'status', code: 0 }, { kind: 'line', includes: './prog1' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-4e',
            setup: TP_BUILT,
            prompt: 'Cas 2 : lance `./prog1` avec le **fichier d1** en entrée, et l’écran en sortie.',
            hints: ['L’entrée depuis un fichier : <', './prog1 < d1', 'Tape `./prog1 < d1`.'],
            solution: './prog1 < d1',
            explain: 'Le texte de d1 s’affiche en majuscules. Cette fois, tu n’as rien eu à taper.',
            checks: [{ kind: 'output', includes: 'BONJOUR TOUT LE MONDE' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-4f',
            setup: TP_BUILT,
            prompt: 'Cas 3 : clavier en entrée, et **fichier res1** en sortie. Tape un texte terminé par %, puis affiche res1.',
            hints: ['La sortie vers un fichier : >', '`./prog1 > res1`, tape ton texte avec % à la fin, puis cat res1.', '`./prog1 > res1`, puis `cat res1`.'],
            solution: './prog1 > res1\ncat res1',
            explain: 'Rien ne s’est affiché pendant ./prog1 : la sortie allait dans res1. cat res1 montre le résultat.',
            checks: [{ kind: 'exists', path: '~/NUnix/tp1/res1', type: 'file' }, { kind: 'used', name: 'cat' }, { kind: 'line', includes: 'res1' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-4g',
            setup: TP_BUILT,
            prompt: 'Cas 4 : **fichier d1** en entrée et **fichier res2** en sortie.',
            hints: ['Les deux redirections sur la même ligne.', '< d1 pour l’entrée, > res2 pour la sortie.', 'Tape `./prog1 < d1 > res2`.'],
            solution: './prog1 < d1 > res2',
            explain: 'prog1 n’a jamais su qu’il lisait un fichier et écrivait dans un autre : c’est le shell qui a tout branché.',
            checks: [{ kind: 'content', path: '~/NUnix/tp1/res2', includes: 'BONJOUR TOUT LE MONDE' }],
          },
        },
        {
          type: 'summary',
          points: ['`cp "$var"/* destination` : copier le contenu d’un dossier.', '`make` compile, `./prog` lance un programme du dossier courant.', '`<` et `>` changent l’entrée et la sortie sans changer le programme.'],
        },
      ],
    },
    {
      id: 'tp-6',
      title: 'Partie 6 : extraction des informations système',
      minutes: 25,
      source: 'TP1-2, partie 6',
      blocks: [
        {
          type: 'text',
          body: '**ps** affiche les processus en cours ; `ps -A` sélectionne tous les processus. **find** recherche dans le système de fichiers. `2>/dev/null` élimine les messages d’erreur.',
        },
        {
          type: 'tip',
          body: 'Les colonnes utiles de `ps -o` : **comm** (nom de la commande), **user**, **pid**, **vsz** (mémoire virtuelle, en Kio), **time** (temps de processeur total). Le tri : `--sort=colonne`, avec un `-` devant pour l’ordre décroissant.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-6a',
            prompt: 'Question 1 : crée **aliveprocs.txt** contenant les **noms** de tous les processus en cours (seulement la colonne du nom de commande), puis affiche le fichier.',
            hints: ['ps -A pour tous les processus, -o comm pour la seule colonne du nom.', 'Redirige vers aliveprocs.txt, puis cat.', '`ps -A -o comm > aliveprocs.txt`, puis `cat aliveprocs.txt`.'],
            solution: 'ps -A -o comm > aliveprocs.txt\ncat aliveprocs.txt',
            explain: 'La première ligne, COMMAND, est l’en-tête. `ps -A -o comm=` le supprime (le = vide enlève le titre de la colonne).',
            checks: [{ kind: 'content', path: '~/aliveprocs.txt', includes: 'systemd' }, { kind: 'content', path: '~/aliveprocs.txt', includes: 'firefox' }, { kind: 'used', name: 'cat' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-6b',
            prompt: 'Question 2 : liste les processus **triés par taille de mémoire virtuelle** (vsz). Affiche au moins le PID, le nom et la colonne vsz.',
            hints: ['ps -eo pour choisir les colonnes : pid,comm,vsz', 'Le tri : --sort=vsz', 'Tape `ps -eo pid,comm,vsz --sort=vsz`.'],
            solution: 'ps -eo pid,comm,vsz --sort=vsz',
            explain: 'Du plus petit au plus grand. Avec `--sort=-vsz`, le plus gros (firefox) arrive en premier. La VSZ est en Kio (voir man ps).',
            checks: [{ kind: 'output', includes: 'VSZ' }, { kind: 'line', includes: 'vsz' }, { kind: 'line', includes: 'sort' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-6c',
            prompt: 'Question 3 : liste les processus qui **n’appartiennent pas à root**, **triés par nom**.',
            hints: ['Sélectionner les processus de root : -U root -u root. Inverser la sélection : -N.', 'Ajoute -o user,comm pour voir le propriétaire, et --sort=comm.', 'Tape `ps -U root -u root -N -o user,comm --sort=comm`.'],
            solution: 'ps -U root -u root -N -o user,comm --sort=comm',
            explain: 'Une autre solution sans -N : `ps -eo user,comm --sort=comm | grep -v \'^root\'` (grep -v garde les lignes qui ne commencent pas par root).',
            checks: [{ kind: 'output', includes: 'python3' }, { kind: 'output', includes: 'firefox' }, { kind: 'output', excludes: 'systemd-journal' }, { kind: 'output', excludes: 'kthreadd' }, { kind: 'line', includes: 'sort' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-6d',
            prompt: 'Question 4 : liste les **noms** des processus dans l’ordre de leur **temps CPU total**. Si un nom apparaît plusieurs fois, ne l’affiche qu’une fois.',
            hints: ['ps -eo comm --sort=time donne les noms triés par temps.', 'Les doublons qui se suivent disparaissent avec uniq.', 'Tape `ps -eo comm --sort=time | uniq`.'],
            solution: 'ps -eo comm --sort=time | uniq',
            explain: 'cron apparaissait deux fois : uniq n’en garde qu’un. Attention, uniq ne supprime que les doublons **qui se suivent**.',
            checks: [{ kind: 'occurs', text: 'cron', times: 1 }, { kind: 'output', includes: 'firefox' }, { kind: 'line', includes: 'time' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-6e',
            setup: ['touch compte-rendu.txt', 'echo test > documents/test.txt'],
            prompt: 'Question 5 : affiche les noms des **fichiers ordinaires** de ton dossier personnel **modifiés aujourd’hui**.',
            hints: ['find ~ -type f, puis un critère de date.', '-mtime 0 = modifié dans les dernières 24 heures.', 'Tape `find ~ -type f -mtime 0`.'],
            solution: 'find ~ -type f -mtime 0',
            explain: 'Seuls les fichiers modifiés aujourd’hui apparaissent. Pour n’avoir que les noms sans le chemin : `find ~ -type f -mtime 0 -exec basename {} \\;`.',
            checks: [{ kind: 'output', includes: 'compte-rendu.txt' }, { kind: 'output', includes: 'test.txt' }, { kind: 'output', excludes: 'names.txt' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'tp1-6f',
            prompt: 'Question 6 : crée **read-only.txt** contenant les chemins des **fichiers ordinaires** de **tout le système** qui appartiennent à l’utilisateur qui lance la commande. Fais taire les erreurs.',
            hints: ['find / -type f -user, puis ton nom ($USER ou alice).', 'Ajoute 2>/dev/null pour les erreurs, et > read-only.txt pour le résultat.', 'Tape `find / -type f -user "$USER" 2>/dev/null > read-only.txt`.'],
            solution: 'find / -type f -user "$USER" 2>/dev/null > read-only.txt',
            explain: 'Sans 2>/dev/null, l’écran serait rempli de « Permission denied ». `$USER` contient ton nom d’utilisateur.',
            checks: [
              { kind: 'content', path: '~/read-only.txt', includes: '/home/alice/names.txt' },
              { kind: 'content', path: '~/read-only.txt', includes: '/home/alice/documents/cv.txt' },
              { kind: 'line', includes: '/dev/null' },
            ],
          },
        },
        {
          type: 'summary',
          points: [
            '`ps -A -o comm` : les noms seuls.',
            '`--sort=vsz`, `--sort=comm`, `--sort=time` : trier.',
            '`-U root -u root -N` : tout sauf root.',
            '`find ~ -type f -mtime 0` : modifiés aujourd’hui.',
            '`find / -type f -user "$USER" 2>/dev/null` : mes fichiers, sans les erreurs.',
          ],
        },
      ],
    },
  ],
}

export const practiceChapters = [tdChapter, tpChapter]

export const UPCOMING_PRACTICE = {
  td: [
    { title: 'Exercice 3 : un script avec trois noms de fichiers', stage: 3 },
    { title: 'Exercice 4 : arguments d’un script', stage: 3 },
    { title: 'Exercice 5 : chercher un motif', stage: 3 },
  ],
  tp: [
    { title: 'Partie 5 : scripts shell (select.sh, selmult)', stage: 3 },
    { title: 'Partie 7 : programme d’édition (main.sh)', stage: 3 },
  ],
}
