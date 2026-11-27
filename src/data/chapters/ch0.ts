import type { Chapter } from '@/types/content'

export const ch0: Chapter = {
  id: 'ch0',
  num: 0,
  title: 'Partir de zéro',
  subtitle: 'Le terminal, une commande, et tes premiers réflexes',
  icon: 'Sprout',
  stage: 1,
  lessons: [
    {
      id: 'l0-1',
      title: 'Le terminal, c’est quoi ?',
      minutes: 6,
      source: 'CM1, pages 14 à 16',
      blocks: [
        {
          type: 'text',
          body: 'Jusqu’ici, tu utilises ton ordinateur en **cliquant** ou en **touchant** l’écran. C’est une interface graphique.\n\nLe terminal, c’est une autre façon de parler à l’ordinateur : tu **écris** ce que tu veux, et il te répond par écrit.',
        },
        {
          type: 'analogy',
          body: 'Imagine un restaurant. Tu écris ta commande sur un papier. Le serveur lit le papier et va en cuisine. La cuisine prépare le plat, et le serveur te l’apporte.\n\nDans l’ordinateur : le **papier**, c’est le terminal, la fenêtre où tu écris. Le **serveur**, c’est le shell (Bash), qui lit ta ligne. La **cuisine**, c’est le système, qui fait le travail. Et le **plat**, c’est le résultat qui s’affiche.',
        },
        {
          type: 'table',
          title: 'Les trois mots à connaître',
          headers: ['Nom', 'Son rôle'],
          rows: [
            ['**Terminal** (émulateur de terminal)', 'Une fenêtre où tu tapes au clavier et où le texte s’affiche.'],
            ['**Bash**, le shell', 'Il lit ta ligne et lance les commandes.'],
            ['**ls**, une commande', 'Elle liste le contenu d’un dossier.'],
          ],
        },
        {
          type: 'text',
          body: 'Le chemin complet : tu tapes `ls`, Bash lance `ls`, et le terminal affiche ce que `ls` a trouvé.',
        },
        {
          type: 'tip',
          body: 'Le mot **TTY**, que tu croiseras parfois, vient de « teletypewriter » : les premiers terminaux imprimaient sur du papier. Unix a gardé ce nom, même pour les terminaux dans une fenêtre.',
        },
        {
          type: 'choice',
          id: 'c0-1',
          question: 'Qui lit la ligne que tu tapes et lance la commande ?',
          options: ['Le terminal', 'Bash, le shell', 'La commande ls'],
          answer: 1,
          explain: 'Le terminal est seulement la fenêtre. C’est **Bash**, le shell, qui lit ta ligne et lance la commande.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e0-1',
            prompt: 'Tape ta toute première commande : `ls`, puis appuie sur **Entrée**.',
            hints: [
              'Clique dans la fenêtre sombre pour pouvoir écrire.',
              'Écris les deux lettres l et s, en minuscules.',
              'Tape `ls` puis appuie sur Entrée.',
            ],
            solution: 'ls',
            explain: 'Tu viens de demander à Bash de **lister** (list) le contenu du dossier où tu te trouves. Chaque nom affiché est un fichier ou un dossier.',
            checks: [{ kind: 'used', name: 'ls' }, { kind: 'status', code: 0 }],
          },
        },
        {
          type: 'summary',
          points: [
            'Le **terminal** est la fenêtre où tu écris.',
            '**Bash** est le shell : il lit ta ligne et lance la commande.',
            'Une **commande** fait une action précise, comme `ls` qui liste un dossier.',
          ],
        },
      ],
    },
    {
      id: 'l0-2',
      title: 'Lire une commande : commande, option, argument',
      minutes: 8,
      source: 'CM1, pages 17 et 18',
      blocks: [
        {
          type: 'analogy',
          body: 'Quand tu dis « **Imprime** ce document **en couleur** », il y a trois morceaux : l’action (imprime), une précision sur la façon de faire (en couleur), et la chose sur laquelle agir (ce document).\n\nUne commande Unix se construit exactement pareil.',
        },
        {
          type: 'command',
          cmd: 'ls -l /home/alice',
          tips: {
            ls: 'La commande : lister le contenu d’un dossier.',
            '-l': 'L’option : afficher en format long, avec les détails.',
            '/home/alice': 'L’argument : le dossier à lister.',
          },
          explain: 'Survole ou touche chaque morceau pour voir son rôle.\n\n**ls** est la commande. **-l** est une option : elle change la façon dont ls affiche. **/home/alice** est l’argument (ton cours dit aussi « opérande ») : le dossier à lister.\n\nPour Bash, **-l** et **/home/alice** sont tous les deux des arguments donnés à ls.',
        },
        {
          type: 'table',
          title: 'Les trois morceaux',
          headers: ['Morceau', 'Son rôle', 'Comment le reconnaître'],
          rows: [
            ['Commande', 'Ce qu’on fait', 'C’est toujours le premier mot'],
            ['Option', 'Comment on le fait', 'Elle commence par un tiret -'],
            ['Argument', 'Sur quoi on le fait', 'Le reste : souvent un fichier ou un dossier'],
          ],
        },
        {
          type: 'pitfall',
          body: 'Les **espaces** sont obligatoires entre les morceaux. `ls-l` ne marche pas : Bash cherche une commande qui s’appellerait « ls-l ». Il faut écrire `ls -l`.',
        },
        {
          type: 'text',
          title: 'Une option peut avoir une valeur',
          body: 'Certaines options attendent une précision juste après elles. Dans `head -n 5 notes.txt`, **-n** est l’option (le nombre de lignes), **5** est sa valeur, et **notes.txt** est l’argument.',
        },
        {
          type: 'command',
          cmd: 'head -n 5 notes.txt',
          tips: { head: 'La commande : afficher le début d’un fichier.', '-n': 'L’option : choisir le nombre de lignes.', '5': 'La valeur de l’option -n.', 'notes.txt': 'L’argument : le fichier à lire.' },
          explain: 'Essaie-la : tu verras les 5 premières lignes du fichier notes.txt.',
        },
        {
          type: 'choice',
          id: 'c0-2',
          question: 'Dans `cp notes.txt copie.txt`, combien y a-t-il d’arguments ?',
          options: ['Un seul', 'Deux', 'Trois'],
          answer: 1,
          explain: '**cp** est la commande. Il n’y a pas d’option. **notes.txt** et **copie.txt** sont les deux arguments : la source et la destination.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e0-2',
            prompt: 'Affiche le contenu du dossier `documents` en **format long**, avec les détails.',
            hints: [
              'La commande pour lister, c’est ls.',
              'L’option du format long, c’est -l. L’argument, c’est le nom du dossier.',
              'Tape `ls -l documents`.',
            ],
            solution: 'ls -l documents',
            explain: '**ls** liste, **-l** demande les détails, **documents** est le dossier à lister. Chaque ligne montre les droits, le propriétaire, le groupe, la taille, la date et le nom.',
            checks: [
              { kind: 'output', includes: 'cv.txt' },
              { kind: 'output', includes: 'alice alice' },
            ],
          },
        },
        {
          type: 'summary',
          points: [
            'La **commande** est le premier mot.',
            'Une **option** commence par un tiret et change la façon de faire.',
            'Un **argument** dit sur quoi la commande travaille.',
            'Les **espaces** séparent les morceaux.',
          ],
        },
      ],
    },
    {
      id: 'l0-3',
      title: 'Tes premiers réflexes',
      minutes: 7,
      source: 'CM1, pages 19 et 28',
      blocks: [
        {
          type: 'text',
          body: 'Avant de te déplacer dans les dossiers, voici deux réflexes pour ne jamais être perdue : savoir **où tu es**, et voir **ce qu’il y a autour**.',
        },
        {
          type: 'command',
          cmd: 'pwd',
          output: '/home/alice',
          explain: '**pwd** (print working directory) affiche le dossier où tu te trouves. Ici, /home/alice : c’est ton dossier personnel.',
        },
        {
          type: 'command',
          cmd: 'ls',
          explain: '**ls** te montre ce qu’il y a dans ce dossier.',
        },
        {
          type: 'tip',
          body: 'La touche **Tab** complète un nom à ta place. Tape `cat no` puis Tab : Bash écrit `notes.txt` tout seul. Si plusieurs noms sont possibles, Bash te montre la liste.\n\nLa **flèche du haut** rappelle ta commande précédente. Pratique pour corriger une faute sans tout retaper.\n\n`clear` efface l’écran. Tes fichiers ne bougent pas, seul l’affichage est nettoyé.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e0-3',
            prompt: 'Affiche le dossier où tu te trouves.',
            hints: [
              'Cette commande a trois lettres : elle « imprime » le dossier courant.',
              'pwd veut dire print working directory.',
              'Tape `pwd`.',
            ],
            solution: 'pwd',
            explain: 'Tu es dans /home/alice, ton dossier personnel. Au démarrage, le terminal t’y place toujours.',
            checks: [
              { kind: 'used', name: 'pwd' },
              { kind: 'output', equals: '/home/alice\n' },
            ],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e0-4',
            prompt: 'Affiche le fichier `meeting notes.txt` avec `cat`, en utilisant la touche **Tab** pour ne pas taper tout le nom.',
            hints: [
              'Tape cat, un espace, puis le début du nom : mee',
              'Appuie sur Tab (sur téléphone : le bouton Tab sous le terminal).',
              'La commande complète est `cat meeting\\ notes.txt`.',
            ],
            solution: 'cat meeting\\ notes.txt',
            explain: 'Tab a écrit `meeting\\ notes.txt`. Le **\\** devant l’espace dit à Bash que l’espace fait partie du nom. On en reparle au chapitre 2.',
            checks: [{ kind: 'output', includes: 'Réunion du lundi' }],
          },
        },
        {
          type: 'summary',
          points: [
            '`pwd` : où suis-je ?',
            '`ls` : qu’y a-t-il ici ?',
            '**Tab** complète les noms, la **flèche du haut** rappelle la commande précédente.',
            '`clear` efface l’écran, pas les fichiers.',
          ],
        },
      ],
    },
  ],
}
