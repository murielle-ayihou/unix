import type { Chapter } from '@/types/content'

export const ch4: Chapter = {
  id: 'ch4',
  num: 4,
  title: 'Processus et ressources',
  subtitle: 'Programmes en cours, mémoire, disque, tâches',
  icon: 'Activity',
  stage: 2,
  lessons: [
    {
      id: 'l4-1',
      title: 'Un ordinateur lent : quelle ressource ?',
      minutes: 7,
      source: 'CM2, pages 2 et 5',
      blocks: [
        {
          type: 'text',
          body: 'Ton cours commence par une question : un ordinateur est lent, est-ce qu’ajouter de la RAM va aider ? La réponse : **d’abord, regarder quelle ressource est sous pression**.',
        },
        {
          type: 'analogy',
          body: 'Pense à une cuisine. Le **processeur** (CPU), c’est le cuisinier : s’il a trop de plats en même temps, tout ralentit. La **RAM**, c’est le plan de travail : s’il est trop petit, on passe son temps à ranger et sortir des choses. Le **disque**, c’est le placard : s’il est plein, on ne peut plus rien stocker.\n\nAgrandir le plan de travail ne libère pas de place dans le placard. De la même façon, **ajouter de la RAM ne libère pas un disque plein**.',
        },
        {
          type: 'table',
          headers: ['Ressource', 'La question', 'Première observation'],
          rows: [
            ['**CPU** (processeur)', 'Le processeur est-il occupé par des calculs ?', '`top`, `ps`'],
            ['**RAM** (mémoire vive)', 'La mémoire manque-t-elle ?', '`free -h`'],
            ['**Disque**', 'Peut-on encore stocker des données ?', '`df -h .`'],
          ],
        },
        {
          type: 'command',
          cmd: 'free -h',
          explain: 'L’option **-h** (human) affiche des tailles lisibles : Gi, Mi. Regarde surtout la colonne **available** : la mémoire encore disponible.',
        },
        {
          type: 'tip',
          body: 'Une grosse colonne **buff/cache** est normale : Linux se sert de la mémoire libre comme cache, et la rend dès qu’un programme en a besoin. Ton cours conseille aussi de regarder les journaux avant d’accuser la mémoire de tous les ralentissements.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e4-1',
            prompt: 'Affiche la place disponible sur le disque qui contient ton dossier personnel, avec des tailles **lisibles**.',
            hints: ['La commande pour la place disque, c’est df (disk free).', 'L’option des tailles lisibles est -h. Ton dossier personnel s’écrit "$HOME" ou ~ ou .', 'Tape `df -h "$HOME"`.'],
            solution: 'df -h "$HOME"',
            explain: 'La colonne **Use%** montre le pourcentage utilisé, et **Avail** la place restante. `df -h .` marchait aussi, puisque tu es dans ton dossier personnel.',
            checks: [{ kind: 'used', name: 'df' }, { kind: 'output', includes: 'Use%' }, { kind: 'output', includes: 'G ' }],
          },
        },
        {
          type: 'choice',
          id: 'c4-1',
          question: '`df -h` montre que le disque est rempli à 100 %. Ajouter de la RAM va-t-il régler le problème ?',
          options: ['Oui, la RAM libère de la place', 'Non, la RAM et le disque sont deux ressources différentes'],
          answer: 1,
          explain: 'La RAM est la mémoire de travail, le disque est le stockage. Un disque plein se règle en libérant ou en ajoutant de l’espace disque.',
        },
        {
          type: 'summary',
          points: ['Trois ressources : CPU, RAM, disque.', '`top` et `ps` pour le CPU, `free -h` pour la RAM, `df -h` pour le disque.', 'On vérifie quelle ressource manque avant d’agir.'],
        },
      ],
    },
    {
      id: 'l4-2',
      title: 'Les processus',
      minutes: 10,
      source: 'CM2, pages 6 à 8',
      blocks: [
        {
          type: 'text',
          body: 'Un **processus**, c’est un programme en train de tourner. Le même programme peut tourner plusieurs fois en même temps : chaque exécution est un processus différent, avec son propre numéro, le **PID** (process identifier).',
        },
        {
          type: 'analogy',
          body: 'Un programme, c’est une recette écrite dans un livre. Un processus, c’est un plat **en train d’être préparé** avec cette recette. Deux cuisiniers peuvent préparer la même recette en même temps : ce sont deux processus.',
        },
        {
          type: 'command',
          cmd: 'sleep 10',
          explain: '**sleep** attend 10 secondes. Pendant ce temps, c’est un processus au **premier plan** (foreground) : le shell attend qu’il finisse avant de réafficher l’invite.\n\nEssaie-le, puis appuie sur **Ctrl+C** : ça demande au programme de s’arrêter.',
        },
        {
          type: 'command',
          cmd: 'ps -ef',
          explain: '**ps** affiche les processus. Seul, il ne montre que ceux de ton terminal. **-e** veut dire « tous les processus », **-f** « format complet ».',
        },
        {
          type: 'table',
          title: 'Les colonnes de ps',
          headers: ['Colonne', 'Sens'],
          rows: [
            ['**PID**', 'Le numéro du processus'],
            ['**TTY**', 'Le terminal associé, s’il y en a un (? = aucun)'],
            ['**TIME**', 'Le temps de processeur déjà utilisé'],
            ['**CMD**', 'La commande'],
          ],
        },
        {
          type: 'text',
          title: 'Choisir les colonnes et trier',
          body: 'Avec **-o**, tu choisis les colonnes. Avec **--sort**, tu tries. Un **-** devant le nom de colonne trie du plus grand au plus petit.',
        },
        {
          type: 'command',
          cmd: 'ps -eo pid,comm,%cpu,%mem --sort=-%mem',
          tips: { '-eo': '-e : tous les processus. -o : je choisis les colonnes.', 'pid,comm,%cpu,%mem': 'Les colonnes : numéro, nom, % de processeur, % de mémoire. Séparées par des virgules, sans espace.', '--sort=-%mem': 'Trier par mémoire, du plus grand au plus petit (le - devant).' },
          explain: 'Le processus qui prend le plus de mémoire apparaît en premier. Ici, c’est le navigateur.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e4-2',
            prompt: 'Affiche **tous** les processus du système, en **format complet**.',
            hints: ['La commande, c’est ps.', 'Il faut deux options : -e (tous) et -f (format complet). Tu peux les coller.', 'Tape `ps -ef`.'],
            solution: 'ps -ef',
            explain: 'Le processus numéro 1 est systemd (lancé par /sbin/init) : c’est le premier programme démarré par le noyau. La colonne PPID donne le numéro du processus parent.',
            checks: [{ kind: 'output', includes: '/sbin/init' }, { kind: 'output', includes: 'PPID' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e4-3',
            prompt: 'Affiche le PID, le nom et le pourcentage de **processeur** de tous les processus, **triés du plus gourmand au moins gourmand** en processeur.',
            hints: ['ps -eo pour choisir les colonnes : pid,comm,%cpu', 'Pour trier par processeur, du plus grand au plus petit : --sort=-%cpu', 'Tape `ps -eo pid,comm,%cpu --sort=-%cpu`.'],
            solution: 'ps -eo pid,comm,%cpu --sort=-%cpu',
            explain: 'firefox est en tête. Sans le - devant %cpu, l’ordre aurait été inversé.',
            checks: [{ kind: 'output', includes: '%CPU' }, { kind: 'line', includes: '-%cpu' }, { kind: 'output', includes: 'firefox' }],
          },
        },
        {
          type: 'summary',
          points: ['Un processus = un programme en cours, avec un PID.', '`ps -ef` : tous les processus, en détail.', '`ps -eo colonnes --sort=-colonne` : choisir et trier.', 'Ctrl+C arrête le programme au premier plan.'],
        },
      ],
    },
    {
      id: 'l4-3',
      title: 'Qui prend la place sur le disque ?',
      minutes: 7,
      source: 'CM2, pages 9 et 10',
      blocks: [
        {
          type: 'table',
          headers: ['Outil', 'Ce qu’il regarde', 'La question'],
          rows: [
            ['`df`', 'Un système de fichiers entier', 'Combien de place reste-t-il ?'],
            ['`du`', 'Un dossier et ses sous-dossiers', 'Quels dossiers prennent de la place ?'],
            ['`find`', 'Chaque fichier', 'Quels fichiers correspondent à mes critères ?'],
          ],
        },
        {
          type: 'tip',
          body: 'La méthode du cours : **commencer large, puis zoomer**. D’abord `df` pour voir si le disque est plein, puis `du` pour trouver le dossier coupable, puis `find` pour trouver le fichier précis.',
        },
        {
          type: 'command',
          cmd: 'du -h --max-depth=1 "$HOME"',
          tips: { du: 'disk usage : la place utilisée.', '-h': 'Tailles lisibles.', '--max-depth=1': 'Ne descendre que d’un niveau : un total par sous-dossier.', '"$HOME"': 'Le dossier à mesurer : ton dossier personnel.' },
          explain: 'Une ligne par sous-dossier, plus le total de ton dossier personnel en dernier.',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e4-4',
            prompt: 'Affiche la place prise par chaque sous-dossier de ton dossier personnel, **un seul niveau** de profondeur, en tailles lisibles.',
            hints: ['C’est du, avec -h.', 'Pour limiter à un niveau : --max-depth=1', 'Tape `du -h --max-depth=1 "$HOME"` (ou `du -h --max-depth=1 .`).'],
            solution: 'du -h --max-depth=1 "$HOME"',
            explain: 'Ici les dossiers sont tout petits (quelques K). Sur une vraie machine, c’est comme ça qu’on repère un dossier de plusieurs Go.',
            checks: [{ kind: 'used', name: 'du' }, { kind: 'output', includes: 'documents' }, { kind: 'output', excludes: 'cv.txt' }],
          },
        },
        {
          type: 'summary',
          points: ['`df` : la place du disque.', '`du` : la place des dossiers.', '`find` : les fichiers précis.', 'On commence large, puis on zoome.'],
        },
      ],
    },
    {
      id: 'l4-4',
      title: 'Premier plan, arrière-plan et signaux',
      minutes: 12,
      source: 'CM2, pages 47 à 50',
      advanced: true,
      blocks: [
        {
          type: 'analogy',
          body: 'Au restaurant, si tu attends ton plat à table sans rien faire d’autre, c’est le **premier plan**. Si tu commandes à emporter et que tu continues tes courses en attendant, c’est l’**arrière-plan**.',
        },
        {
          type: 'table',
          headers: ['Commande', 'Effet'],
          rows: [
            ['`sleep 60 &`', 'Le **&** lance la commande en arrière-plan : le shell rend la main tout de suite'],
            ['`jobs`', 'Liste les tâches (jobs) de ce shell'],
            ['`fg %1`', 'Ramène la tâche 1 au premier plan'],
            ['Ctrl+Z', 'Suspend (met en pause) la tâche au premier plan'],
            ['`bg %1`', 'Relance la tâche 1, suspendue, en arrière-plan'],
            ['`kill %1` ou `kill PID`', 'Demande à la tâche ou au processus de s’arrêter'],
          ],
        },
        {
          type: 'pitfall',
          body: 'Ne confonds pas : le **numéro de tâche** [1] appartient à ton shell, on l’écrit avec un % (`%1`). Le **PID** identifie le processus dans tout le système (`4300`).',
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e4-5',
            prompt: 'Lance `sleep 300` en **arrière-plan**, puis affiche la liste des tâches.',
            hints: ['Pour l’arrière-plan, ajoute & à la fin de la commande.', 'La liste des tâches s’affiche avec jobs.', 'Tape `sleep 300 &`, puis `jobs`.'],
            solution: 'sleep 300 &\njobs',
            explain: '[1] est le numéro de tâche, le grand nombre affiché juste après est le PID. jobs montre « Running » : la tâche tourne pendant que tu continues à taper.',
            checks: [{ kind: 'used', name: 'jobs' }, { kind: 'output', includes: 'Running' }, { kind: 'output', includes: 'sleep 300' }],
          },
        },
        {
          type: 'exercise',
          exercise: {
            id: 'e4-6',
            setup: ['sleep 300 &'],
            prompt: 'Une tâche `sleep 300` tourne déjà en arrière-plan (vérifie avec `jobs`). **Arrête-la** avec son numéro de tâche.',
            hints: ['La commande qui envoie un signal d’arrêt, c’est kill.', 'Un numéro de tâche s’écrit avec un % devant.', 'Tape `kill %1`.'],
            solution: 'kill %1',
            explain: '« Terminated » : la tâche a reçu le signal SIGTERM et s’est arrêtée. `kill` suivi du PID marchait aussi.',
            checks: [{ kind: 'output', includes: 'Terminated' }],
          },
        },
        {
          type: 'text',
          title: 'Enchaîner : ; et &',
          body: '`;` lance la commande suivante **après** que la précédente est finie. `&` lance une commande **sans attendre**.\n\nDans `sleep 10 & date`, date s’affiche tout de suite, pendant que sleep tourne encore.',
        },
        {
          type: 'table',
          title: 'Les signaux',
          headers: ['Action', 'Sens'],
          rows: [
            ['`kill PID`', 'Envoie SIGTERM : « arrête-toi, s’il te plaît »'],
            ['Ctrl+C', 'Envoie SIGINT au programme au premier plan : interruption'],
            ['Ctrl+\\', 'Envoie SIGQUIT au programme au premier plan'],
            ['Ctrl+Z', 'Envoie SIGTSTP : suspension'],
            ['Ctrl+D', 'Fin de la saisie au clavier (ce n’est pas un signal)'],
          ],
        },
        {
          type: 'choice',
          id: 'c4-2',
          question: 'Tu as lancé `sleep 100` sans &, et tu veux le mettre en pause pour récupérer l’invite. Que fais-tu ?',
          options: ['Ctrl+C', 'Ctrl+Z', 'Ctrl+D'],
          answer: 1,
          explain: 'Ctrl+Z **suspend** la tâche (elle n’est pas perdue). Ctrl+C l’aurait arrêtée pour de bon. Ensuite, `bg %1` la relance en arrière-plan.',
        },
        {
          type: 'summary',
          points: ['`&` = arrière-plan. `jobs` = la liste.', '`fg %1` = premier plan, `bg %1` = arrière-plan, Ctrl+Z = pause.', '`kill %1` ou `kill PID` = arrêter.', '`;` attend, `&` n’attend pas.'],
        },
      ],
    },
  ],
}
