// Fichiers du TP, en « version Racine ». Les vrais fichiers de tes profs peuvent être différents :
// ce qui compte ici, c'est de pratiquer les commandes et les redirections.

export const README_TP = `Fichiers du TP1-2 (version Racine)

prog1.c : lit l'entrée standard jusqu'au caractère %, puis écrit ce texte
          en MAJUSCULES sur la sortie standard.
prog2.c : lit un entier i, puis un texte découpé en parties par %,
          et écrit la i-ème partie.
d1      : un texte terminé par %, pour prog1.
d2      : un texte en trois parties, pour prog2.

Ces programmes ont été écrits pour Racine. Ceux de ton TP peuvent faire
autre chose : le but est de s'entraîner aux redirections.
`

export const PROG1_C = `/* prog1.c (version Racine)
 * Lit l'entrée standard jusqu'au caractère %
 * et recopie le texte lu en MAJUSCULES sur la sortie standard.
 */
#include <stdio.h>
#include <ctype.h>

int main(void) {
    int c;
    while ((c = getchar()) != EOF && c != '%') {
        putchar(toupper(c));
    }
    return 0;
}
`

export const PROG2_C = `/* prog2.c (version Racine)
 * Entrée : un entier i, puis une suite de caractères découpée par % :
 *     2
 *     premiere partie%deuxieme partie%troisieme partie%
 * Sortie : la i-ème partie (les parties sont numérotées à partir de 1).
 */
#include <stdio.h>

int main(void) {
    int i, c, part = 1;
    if (scanf("%d", &i) != 1) return 1;
    getchar();                        /* saute le retour à la ligne */
    while ((c = getchar()) != EOF) {
        if (c == '%') {
            if (part == i) break;
            part++;
        } else if (part == i) {
            putchar(c);
        }
    }
    putchar('\\n');
    return 0;
}
`

export const MAKEFILE = `all: prog1 prog2

prog1: prog1.c
\tcc -Wall -o prog1 prog1.c

prog2: prog2.c
\tcc -Wall -o prog2 prog2.c
`

export const D1 = `bonjour tout le monde
ceci est le fichier d1%
`

export const D2 = `premiere partie%deuxieme partie%troisieme partie%
`
