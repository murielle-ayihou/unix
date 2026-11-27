// Explications en français des messages d'erreur, affichées sous l'erreur.

const RULES: { re: RegExp; fr: (m: RegExpMatchArray) => string }[] = [
  { re: /^bash: ([^:]+): command not found/, fr: (m) => `« ${m[1]} » n'est pas une commande connue. Vérifie l'orthographe, ou cette commande n'est pas encore dans le simulateur.` },
  { re: /^bash: cd: ([^:]+): No such file or directory/, fr: (m) => `Le dossier « ${m[1]} » n'existe pas à partir d'ici. Regarde avec ls ce qu'il y a dans le dossier courant.` },
  { re: /^bash: cd: ([^:]+): Not a directory/, fr: (m) => `« ${m[1]} » est un fichier, pas un dossier. On ne peut entrer que dans un dossier.` },
  { re: /^bash: cd: ([^:]+): Permission denied/, fr: () => `Il te manque le droit x (traverser) sur ce dossier.` },
  { re: /^bash: cd: too many arguments/, fr: () => `cd attend un seul chemin. Si le nom contient un espace, mets-le entre guillemets.` },
  { re: /cannot access '([^']+)': No such file or directory/, fr: (m) => `« ${m[1]} » n'existe pas. Vérifie le nom et le dossier où tu te trouves (pwd).` },
  { re: /: ([^:]+): No such file or directory/, fr: (m) => `« ${m[1]} » n'existe pas. Vérifie le nom et le dossier où tu te trouves (pwd).` },
  { re: /No such file or directory/, fr: () => `Ce fichier ou dossier n'existe pas à cet endroit.` },
  { re: /Is a directory/, fr: () => `C'est un dossier, pas un fichier. Pour un dossier, il faut une autre commande ou une option (par exemple rm -r).` },
  { re: /Directory not empty/, fr: () => `rmdir ne supprime que les dossiers vides. Pour supprimer un dossier et son contenu : rm -r.` },
  { re: /File exists/, fr: () => `Un fichier ou un dossier porte déjà ce nom.` },
  { re: /Operation not permitted/, fr: () => `Seul le propriétaire du fichier peut changer ses droits.` },
  { re: /Permission denied/, fr: () => `Tu n'as pas le droit nécessaire. Regarde les droits avec ls -l (r = lire, w = écrire, x = exécuter ou traverser).` },
  { re: /Not a directory/, fr: () => `Un des éléments du chemin est un fichier, pas un dossier.` },
  { re: /invalid option -- '(.)'/, fr: (m) => `L'option -${m[1]} n'existe pas pour cette commande, ou elle n'est pas dans ton cours. Regarde la fiche avec man.` },
  { re: /unrecognized option '([^']+)'/, fr: (m) => `L'option ${m[1]} n'existe pas pour cette commande.` },
  { re: /option requires an argument -- '(.)'/, fr: (m) => `L'option -${m[1]} doit être suivie d'une valeur, par exemple -${m[1]} 5.` },
  { re: /missing (file |destination file )?operand/, fr: () => `Il manque un argument : la commande ne sait pas sur quel fichier travailler.` },
  { re: /missing operand/, fr: () => `Il manque un argument après la commande.` },
  { re: /invalid mode: '([^']+)'/, fr: (m) => `« ${m[1]} » n'est pas un mode valide. Exemples : u+x, go-w, 764. Pas d'espace dans le mode.` },
  { re: /-r not specified; omitting directory/, fr: () => `cp ne copie pas un dossier sans option. Dans ton cours, cp sert pour les fichiers.` },
  { re: /target '([^']+)' is not a directory/, fr: () => `Avec plusieurs fichiers à copier, le dernier argument doit être un dossier.` },
  { re: /syntax error near unexpected token `newline'/, fr: () => `La ligne s'arrête trop tôt. Souvent : une redirection > ou < sans nom de fichier après.` },
  { re: /syntax error near unexpected token/, fr: () => `Bash ne comprend pas la ligne à cet endroit. Vérifie les symboles | ; & > <.` },
  { re: /unexpected EOF while looking for matching/, fr: () => `Un guillemet n'est pas refermé.` },
  { re: /ambiguous redirect/, fr: () => `Après > ou <, il faut un seul nom de fichier. Mets-le entre guillemets s'il contient un espace.` },
  { re: /invalid number of lines/, fr: () => `Après -n, il faut un nombre entier, par exemple -n 5.` },
  { re: /unknown predicate `([^']+)'/, fr: (m) => `find ne connaît pas le critère ${m[1]}. Les critères du cours : -name, -iname, -type, -user, -size, -mtime.` },
  { re: /paths must precede expression/, fr: () => `Avec find, le dossier de départ vient en premier, puis les critères. Et mets les motifs entre guillemets : -name '*.txt'.` },
  { re: /missing argument to `-exec'/, fr: () => `-exec doit se terminer par \\; (ou +). Exemple : -exec wc -l {} \\;` },
  { re: /no such job/, fr: () => `Ce numéro de tâche n'existe pas. Tape jobs pour voir la liste.` },
  { re: /kill: \(\d+\) - Operation not permitted/, fr: () => `Ce processus ne t'appartient pas : tu ne peux pas l'arrêter.` },
  { re: /kill: \(\d+\) - No such process/, fr: () => `Aucun processus n'a ce PID. Vérifie avec ps.` },
  { re: /invalid time interval/, fr: () => `sleep attend un nombre de secondes, par exemple sleep 10.` },
  { re: /No targets specified and no makefile found/, fr: () => `make cherche un fichier Makefile dans le dossier courant. Va d'abord dans le bon dossier avec cd.` },
  { re: /cannot find or open/, fr: () => `L'archive n'est pas là. Vérifie le nom avec ls, et que tu es dans le bon dossier.` },
  { re: /unable to resolve host address/, fr: () => `Dans Racine, seule l'adresse du TP marche : https://nunix.univ-rennes.fr/tp-files.zip` },
  { re: /the delimiter must be a single character/, fr: () => `Après -d, un seul caractère, entre guillemets s'il s'agit d'un espace : -d ' '` },
  { re: /unsupported option \(BSD syntax\)|unknown user-defined format specifier/, fr: () => `Vérifie l'option de ps. Formes du cours : ps -ef, ps -eo pid,comm,%mem --sort=-%mem` },
  { re: /No manual entry for (.+)/, fr: (m) => `Pas de fiche pour « ${m[1]} » dans ton cours.` },
]

export function explainError(text: string): string | null {
  const line = text.split('\n').find((l) => l.trim()) ?? ''
  for (const r of RULES) {
    const m = line.match(r.re)
    if (m) return r.fr(m)
  }
  return null
}
