---
title: Les consignes
slug: guidelines
lang: fr
description: Tout ce à quoi se mesure une contribution au lhexian. Il n’y a pas de seconde liste.
---

## Les consignes

Voici tout ce à quoi une contribution se mesure. Il n’y a pas de seconde liste. Une contribution qui suit les consignes et passe la vérification automatique est fusionnée. Un refus nomme toujours la consigne en cause.

### 1. Un mot suit l’orthographe

- Le lhexian n’emploie pas les lettres c, q et x.
- Un w ne vient qu’après un k (:lhx[kwek]) et dans une poignée de mots du coin (:lhx[awel]).
- Le :lhx[ø]{piece} ne vit que dans :lhx[pjør]. Ailleurs, tu écris eu : :lhx[pyeur].
- Un y se trouve dans une diphtongue (:lhx[nay], :lhx[deyne]) et après l, n et p (:lhx[alyer], :lhx[banyo], :lhx[pyeur]). Partout ailleurs, c’est un j : :lhx[jo], :lhx[badjor].
- Devant un r, tu écris ei et non ey : :lhx[eirbizzem].
- Une question ou une exclamation reçoit un seul signe, devant et à l’envers, et se termine par un simple point : :lhx[¿Kwomo stas.] :lhx[¡Hallo.]

L’explication complète se trouve dans [Son et orthographe](/learn/sound-and-spelling). La vérification automatique connaît ces règles aussi, et elle pardonne moins que la leçon.

### 2. Cela sonne comme du lhexian

Trois règles pratiques :

1. **Tu peux le lire à voix haute.** Qui connaît [Son et orthographe](/learn/sound-and-spelling) prononce ton mot sans que tu sois à côté : :lhx[badjor] se dit :pron[BA-djor] et :lhx[badjorlen] se dit :pron[ba-DJOR-len]. Un mot qui a besoin d’un mode d’emploi n’est pas fini.
2. **Il prend les terminaisons.** Un nom porte un pluriel et un article : :lhx[diros], :lhx[badjorlen]. Un verbe se termine par :lhx[-en]{piece} quand c’est quelque chose que tu fais (:lhx[traverken]) et par :lhx[-on]{piece} quand cela se passe dans la tête ou dans le cœur (:lhx[penkon]).
3. **Ce que tu peux construire, tu le construis.** Quand les parties existent, colle-les ensemble et n’invente pas une nouvelle racine : :lhx[pjørbadjor], c’est :lhx[pjør] plus :lhx[badjor], :lhx[husake], c’est :lhx[husa] avec :lhx[-ke]{piece} derrière, et :lhx[diransa], c’est ce que tu as avec un :lhx[dir]. Comment cela marche, c’est dans [La formation des mots](/learn/word-formation).

### 3. Il n’est pas repris tel quel

Un mot repris tout entier d’une langue existante n’est pas du lhexian. Donne-lui une forme à lui, ou construis-le avec des parties qui existent déjà.

### 4. Il ne heurte rien, et son sens est clair

- Cherche d’abord si l’entrée néerlandaise a déjà un mot lhexian. Si oui, tu proposes une amélioration, pas un mot nouveau.
- Cherche aussi ton mot lhexian. S’il veut déjà dire autre chose, choisis une autre forme. La vérification te prévient quand tu oublies.
- Dis ce qu’il veut dire : une entrée néerlandaise et une classe de mot. Si le mot néerlandais peut partir dans deux sens, ajoute une courte note.

### 5. Une proposition pour la grammaire ou l’orthographe dit quoi, pourquoi et comment

Une proposition dit ce qui change et pourquoi, et donne des phrases d’exemple : comment c’est maintenant et comment ce sera. Un grand changement commence par une proposition dans les :repo-link[Discussions]{page="discussions"}. Se tromper y coûte moins cher.

Qui change une règle change aussi les résultats attendus des tests et la leçon qui explique la règle. Si tu ne peux pas modifier toi-même le code qui applique les règles, quelqu’un d’autre pourra le faire dans une pull request ultérieure. En attendant, la proposition porte l’étiquette `waiting for engine`.

### 6. Ce qui est bienvenu et ce qui ne l’est pas

Toutes les langues ont des mots sales ; le lhexian aussi. Les jurons, les insultes et les mots vulgaires sont des contributions ordinaires et ne reçoivent aucun traitement particulier.

Ne sont pas bienvenus, dans le dictionnaire comme sur le site :

- le porno : du matériel sexuellement explicite qui va au-delà d’un mot et de son sens, et tout ce qui implique des mineurs ;
- le gore ;
- les insultes qui visent des groupes de personnes (origine, religion, orientation, handicap) et les malédictions qui souhaitent une maladie à quelqu’un ;
- les mots ou les phrases d’exemple qui s’en prennent à une personne réelle.

### 7. L’origine reste sur le banc de sable

Le lhexian vient du nord, du sud et de tout près. Sous quels pavillons naviguaient les trois navires, c’est un secret ; ainsi le dit [l’histoire](/story). Ne nomme donc aucune langue comme source d’un mot, même pour plaisanter, et ne spécule pas là-dessus dans une issue, une pull request, du code ou du texte. La vérification automatique y veille.

### 8. Ce que tu apportes, tu le donnes

Qui contribue place sa contribution sous la licence des fichiers qu’elle modifie : CC0 pour la langue et les textes, 0BSD pour le code, et la licence existante pour ce qui se trouve dans `language/third-party/`. Il n’y a pas d’accord séparé et rien à signer. N’apporte que ce qu’il t’appartient de donner.

## Ce qui se passe ensuite

1. **La vérification automatique regarde d’abord.** Elle contrôle l’orthographe, les champs obligatoires, les entrées en double et l’ordre alphabétique, et elle dit à quelle ligne cela coince.
2. **Ensuite, un mainteneur lit ta contribution**, à côté des consignes ci-dessus et à côté de rien d’autre.
3. **Ce qui y satisfait est fusionné.** Le goût n’est pas un motif de refus. Un mainteneur peut trouver ton mot laid ; il entre quand même.
4. **À la prochaine publication du site**, c’est sur le site, dans le dictionnaire et dans les PDF.
