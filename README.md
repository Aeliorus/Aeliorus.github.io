# Little Tracker

Application de suivi de bébé : **dodo, repas, cacas, remarques**, avec chronos, statistiques, archives et un scénario de la journée.
C'est une appli web installable (PWA) en HTML / CSS / JavaScript pur, sans serveur : **toutes les données restent sur le téléphone**.

> Ce fichier est tenu à jour à chaque modification de l'appli (voir « Journal des modifications » en bas).
> Version actuelle du cache de l'appli : `little-tracker-v26` (fichier `sw.js`).

---

## 1. Installer l'application

L'appli est hébergée gratuitement sur GitHub Pages : **https://aeliorus.github.io/** (dépôt `Aeliorus.github.io`).

### Option A : installation depuis Chrome (la plus simple)
1. Sur le téléphone Android, ouvrir `https://aeliorus.github.io/` dans Chrome.
2. Menu ⋮ → **Ajouter à l'écran d'accueil** (ou **Installer l'application**).
3. L'icône (le bras avec le pouce levé) apparaît sur l'écran d'accueil. Le mode hors connexion est actif après la première ouverture.

Inconvénient : une barre d'adresse Chrome peut s'afficher en haut de l'appli.

### Option B : APK installable (sans barre Chrome)
L'APK est un « emballage » du site, généré par **PWABuilder** (https://www.pwabuilder.com) :
1. Sur PWABuilder, saisir l'adresse du site, puis **Package for stores → Android**.
2. Nom de paquet utilisé : `io.github.aeliorus.twa`.
3. Télécharger le paquet : il contient l'APK, le fichier de clé `signing.keystore` et `signing-key-info.txt`.
4. Installer l'APK sur le téléphone (autoriser l'installation depuis cette source).

**Pour que la barre Chrome disparaisse**, le site doit prouver qu'il appartient à l'APK :
- Le fichier `.well-known/assetlinks.json` du dépôt GitHub doit contenir l'**empreinte SHA-256** de la clé qui a signé l'APK (une ligne par clé utilisée). Le fichier `.nojekyll` doit exister à la racine du dépôt, sinon GitHub ignore le dossier `.well-known`.
- Quand on recrée l'APK : **réutiliser le même `signing.keystore`** (mots de passe dans `signing-key-info.txt`) et **augmenter le numéro de version**. Si la clé change, ajouter sa nouvelle empreinte dans `assetlinks.json`.
- Google garde ce fichier en cache environ 1 heure : après modification, attendre, puis fermer l'appli, vider son cache (pas ses données) ou réinstaller l'APK.

**À garder en lieu sûr :** `signing.keystore` et `signing-key-info.txt` (sans eux, impossible de mettre l'APK à jour avec la même signature). Ne jamais les publier.

---

## 2. Mettre l'application à jour

1. Sur le dépôt GitHub : **Add file → Upload files**, déposer les fichiers modifiés (en général `app.js`, `styles.css`, `sw.js`, et ce `README.md`), puis **Commit changes**.
2. Attendre 1 à 3 minutes que GitHub Pages publie.
3. Sur le téléphone : fermer complètement l'appli puis la rouvrir (deux fois la première fois). Depuis la version `v8`, l'appli vérifie le serveur à chaque ouverture et se recharge d'elle-même une fois la nouvelle version installée.
4. Si l'ancienne version persiste : Réglages Android → Applications → Little Tracker → Stockage → **Vider le cache**.
   **Ne jamais choisir « Effacer les données »** : cela supprime toutes les entrées.

Changer le logo = remplacer les trois fichiers du dossier `icons/` sur GitHub (l'APK doit être recréé pour que l'icône de l'écran d'accueil change).

---

## 3. Fonctions principales

### Écran d'accueil
- **Cadre « moment idéal »** : deux barres (dodo, repas) dans un seul cadre cliquable ; un toucher ouvre le scénario de la journée (§ 5).
- **Quatre cartes** : Dodo, Repas, Caca, Remarques. Chaque carte montre la dernière entrée ; « +N entrées » déplie la liste de la carte (les autres cartes gardent leur taille).
- **Compteurs du jour** en haut, boutons Statistiques, Archives (disquette) et Paramètres (engrenage).
- **Copier les données** : demande d'abord à quoi sert la copie : **« Les lire »** (texte lisible, comme avant) **« Un autre téléphone »** (texte codé avec les entrées de l'accueil, à coller dans Little Tracker sur l'autre téléphone, voir « Transfert entre téléphones ») ou **« Pour un tableur (Excel) »** (voir « Export pour tableur »). **Tout archiver** : retire toutes les entrées de l'accueil (elles restent dans les Archives).
- Sur chaque entrée : ✎ pour modifier, **glisser vers la droite** pour la retirer de l'accueil, **Reprendre** pour relancer un chrono (voir règles).
- L'écran est conçu pour tenir sans défiler sur un téléphone d'environ 800 px de haut.

### Dodo
- Chrono avec : temps mesuré, heure de début, **« Couché depuis XX min »** (temps depuis le début du chrono, quel que soit le type de sommeil), **« Dodo cumulés depuis XX »** (seulement après un transfert réussi, voir § 4), réglage du timer et de l'heure de départ (boutons −5 −1 +1 +5 min), pause / reprise.
- **Type de sommeil** en grille de 2 colonnes : 🛏️ Couché, 🤗 Portage, 🤱 Au sein, 🚼 Poussette, 🤲 Bras (modifiable après coup).
- **Compte à rebours** optionnel avant le lancement du chrono (§ 4).
- **Style des boutons de la page du chrono dodo** (le même que la page Transfert) : fond très sombre, seuls le contour et le texte sont en couleur. Les couleurs sont **adoucies** comme sur la page Transfert : boutons, temps, statut et heure de début ; le compte à rebours reste rouge mais adouci.
  - En violet : Lancer / Arrêter, Lancer maintenant, les panneaux de réglage et leurs boutons −5 −1 +1 +5.
  - En gris : Pause, Compte à rebours, Annuler, Transfert.
  - Le type de sommeil choisi a un contour violet épais et un fond un peu moins sombre ; les autres ont un contour fin gris.
  - « ‹ Menu » et « Abandonner » restent de simples liens texte. La carte Dodo de l'accueil n'est pas concernée.
- **Transfert** optionnel (réglage « Transfert Dodo ») : suivi des tentatives pour passer bébé des bras au berceau (§ 4).

### Repas
- Chrono avec les mêmes réglages que le dodo.
- **Biberon** : volume saisi à la main ou par boutons (en-cas 20 / 40 / 60 / 80 ml, biberons 100 à 200 ml, ajustements −10 −5 +5 +10). En onces : 0,5 à 2 oz et 3 à 8 oz, ajustements de 0,5 et 1 oz.
- **Allaitement** : choix du sein (gauche / droit) et volume bu saisi à la main (boutons −20 / +20 ml, ou ±0,5 oz). Le volume est facultatif.
- **Diversification** (3e mode, sans chrono) : une ligne par aliment (deux par défaut, bouton « + Ajouter un aliment »), avec une quantité libre facultative, une liste de propositions sous le champ et les 3 derniers repas proposés en tête. Bouton **Valider le repas** placé juste sous « Noter une remarque », et non en bas de l'écran, pour que le clavier du téléphone ne le cache pas.
- Accès rapide « Noter une remarque » sans quitter le chrono.
- Panneaux rétractables (un seul ouvert à la fois) : Timer, Heure de départ, Volume.

### Caca
- Choix de la **taille** (petit, moyen, gros, très gros) et, si le réglage est actif, de la **consistance** (liquide, purée, solide), puis bouton **Valider**. Possibilité de signaler une **anomalie** (couleur, sang, autre avec précision).

### Remarques
- Six boutons disposés « comme un dé » : régurgitation, pleurs pendant le repas, grimaces ou dos cambré, hoquet, toux, réveil en pleurs. Un appui enregistre à l'heure actuelle.

### Statistiques
- Barres des 7 derniers jours (sommeil, lait, cacas) ; toucher un jour affiche le détail sur 24 h.
- Répartition par heure sur 3 semaines, durée / volume selon l'heure de début.

### Archives
- Toutes les entrées, filtrables par type et triables (récentes ou anciennes d'abord). Chaque entrée peut être supprimée définitivement ici.

### Autres
- Deux langues : français et anglais (réglage). Par défaut, l'appli démarre en **anglais**.
- Bouton « précédent » d'Android : voir § 4.

---

## 4. Règles et comportements (tout ce qui a été demandé et n'est écrit nulle part dans l'appli)

### Chronos
- **Dodo et repas sont indépendants** et peuvent tourner en même temps. Lancer l'un pendant que l'autre tourne ouvre une alerte : *arrêter l'autre et lancer celui-ci* / *garder les deux* / *annuler*.
- **Heure de départ (+ / −)** : reculer l'heure de départ (−) **allonge** le temps mesuré de la même durée ; l'avancer (+) le **raccourcit**. L'heure de départ ne peut pas dépasser « maintenant » et le temps ne peut pas devenir négatif.
- **Timer (+ / −)** : change seulement le temps affiché, l'heure de départ ne bouge pas.
- **Reprendre** : une entrée terminée depuis **moins de 20 minutes** peut être reprise (le chrono repart avec son temps).
- **Préremplissage du type de sommeil** : de **19h30 à 6h00**, un nouveau dodo démarre sur « Couché » (modifiable).
- **Écran allumé** : l'écran ne se met pas en veille pendant un chrono (dodo ou repas) ni pendant un compte à rebours, tant que l'appli est au premier plan.
- **Atténuation (« écran de veille »)** : après **10 s** sans toucher, pendant un chrono repas et pendant le compte à rebours du dodo, tout s'assombrit sauf le temps qui s'écoule (la luminosité réelle du téléphone ne peut pas être changée par une page web). Un toucher rétablit tout. La page Transfert ne s'assombrit pas.
- **Panneaux** : le panneau Volume (repas) et le panneau Type (dodo) restent ouverts et verrouillés avant le lancement.

### Transfert Dodo (réglage, désactivé par défaut)
- Sur le chrono dodo, un bouton **« Transfert »**, visible avant comme pendant le dodo. Pendant un dodo, il enregistre d'abord le dodo en cours (copié comme d'habitude), puis ouvre la page Transfert. Avant, ou pendant le compte à rebours, il ouvre directement la page (le compte à rebours est abandonné).
- **Page Transfert** :
  - un chrono jaune (adouci) au centre, lancé à l'ouverture : d'abord « Dans les bras », puis « Dans le berceau » ;
  - l'heure de début du chrono en dessous ;
  - le compteur **« Tentative de transfert # »** : il commence à 1, se corrige avec −1 / +1 et ne descend pas sous 1.
- **« Transfert vers son berceau »** : le chrono bras s'arrête et le chrono berceau démarre. Quatre boutons apparaissent :
  - **Réussi** : la tentative est enregistrée (durée berceau 0), puis le chrono dodo normal s'ouvre, lancé en **Couché** depuis l'heure où bébé a été posé.
  - **Pleurs niveau 1 / niveau 2** (un bouton coupé en deux) : note le pleur et son heure, sans changer d'écran (message de confirmation). On peut en noter plusieurs.
  - **Tentative suivante** : la tentative est enregistrée comme **ratée**, un nouveau chrono bras repart de zéro et le compteur passe à +1.
  - **Raté** : la tentative est enregistrée comme ratée, puis retour à l'accueil.
- Dans la phase « bras », sous « Transfert vers son berceau », un bouton gris **Annuler** abandonne la tentative en cours sans rien enregistrer, termine le transfert et revient à l'accueil. Les tentatives précédentes, déjà enregistrées, restent.
- Quitter la page (« ‹ Menu » ou précédent) ne l'arrête pas : la carte Dodo de l'accueil affiche « Transfert en cours · tentative N » avec le temps, et un appui ramène à la page.
- **Données** : chaque tentative est un **dodo de type 🤲 Bras** qui couvre le temps bras + berceau, avec :
  - l'heure de début ;
  - le numéro de tentative ;
  - les durées bras et berceau ;
  - les pleurs (`1HHMM` / `2HHMM`) ;
  - le résultat.

  Texte copié : `Transfert · 14 déc. · 21:05 · tentative 2 · bras 12min · berceau 3min · pleurs 12107, 22109 · raté`. Sur l'accueil et dans les Archives, le dodo porte l'étiquette « Transfert #2 · raté ».
- Une tentative compte comme un dodo partout : barre « moment idéal » (« Bébé dort » pendant le transfert), frise, statistiques. Conséquence : une tentative ratée de 35 min ou moins déclenche la **règle de la sieste courte** (jalons −15 min).
- Le transfert est inclus dans « Copier les données » et dans le transfert entre téléphones. Une tentative ne peut pas être « reprise ». Si on la modifie, le formulaire est celui d'un dodo : les durées bras / berceau enregistrées ne suivent pas.
- **« Dodo cumulés depuis XX »** sur le chrono dodo, seulement s'il a été lancé par un **Réussi**. C'est la somme des durées de tous les dodos de la série, plus le temps du dodo en cours.
  - La série commence à la première tentative de transfert.
  - Elle remonte aussi aux dodos précédents s'ils sont « collés » : un dodo qui se termine à moins d'1 min du début du suivant, de proche en proche. C'est le cas du dodo enregistré en appuyant sur « Transfert ».
  - La phrase disparaît si ce dodo est arrêté puis « repris ».
- Sur la page Transfert, l'écran reste allumé et **ne s'assombrit pas**. Les couleurs des boutons et du chrono sont volontairement adoucies : moins vives que dans le reste de l'appli.

### Compte à rebours avant le dodo
- Bouton « ⏳ Compte à rebours · N min » à côté de « Lancer le chrono » (réglable dans les paramètres, 15 min par défaut, de 1 à 180).
- Le chrono affiché en **rouge clair** pour le distinguer du chrono dodo.
- **Limite technique** : une page web ne peut pas s'exécuter quand le téléphone est verrouillé ou l'appli en arrière-plan. L'appli enregistre l'heure de fin ; à la réouverture (ou si elle est au premier plan), elle lance le dodo avec **cette heure de fin comme heure de départ** : la durée enregistrée est donc exacte. Rien ne sonne ni ne démarre pendant que l'appli est cachée. Au premier plan, le téléphone vibre à la fin.
- Un vrai déclenchement en arrière-plan avec sonnerie demanderait une appli Android native (non faite).

### Repas
- **Pas d'estimation automatique de volume à l'allaitement** (les anciennes estimations ont été supprimées à l'ouverture de l'appli).
- **Sein non présélectionné** : on choisit gauche ou droit soi-même.
- **Arrêter un allaitement sans avoir choisi de sein** ouvre une fenêtre qui oblige à choisir (gauche / droit) avant d'enregistrer ; « Retour » ramène au chrono qui continue. Même contrôle si on choisit « arrêter l'autre chrono » pendant un allaitement sans sein.
- **Type de repas par défaut** (réglage) : le chrono s'ouvre sur biberon ou allaitement ; modifiable à tout moment dans le chrono. Un repas déjà ouvert mais pas lancé suit le nouveau réglage.
- **Changement de mode** (biberon, allaitement, diversification) : le volume repart à zéro. **Avant le lancement du chrono**, le volume saisi dans chaque mode est gardé en mémoire et revient quand on rebascule ; **une fois le chrono lancé**, cette mémoire est oubliée (rebasculer remet à zéro). Le réglage « type de repas par défaut » appliqué à un repas ouvert mais pas lancé suit la même règle.
- Changer l'unité (ml / oz) convertit le volume saisi dans un chrono repas en cours, y compris celui gardé en mémoire (en onces, arrondi à 0,5 : un aller-retour ml → oz → ml peut donc décaler légèrement la valeur, par exemple 120 → 4 oz → 118 ml).

### Diversification alimentaire
- 3e mode de repas, après biberon et allaitement, proposé **seulement avant le lancement** d'un chrono repas (une fois un biberon ou un allaitement lancé, il disparaît).
- **Pas de chrono** : l'heure du repas est l'heure où l'on touche **Valider le repas** ; elle se corrige ensuite dans la fenêtre de modification.
- **Aliments** : une ligne par aliment, deux lignes par défaut, bouton « + Ajouter un aliment » pour en ajouter. Chaque ligne a un champ **quantité** libre et facultatif (ex. « 3 c. à soupe »).
- **Propositions** : en tapant, une liste d'au plus 6 aliments s'affiche sous le champ et s'affine à chaque caractère (sans tenir compte des accents ; ceux qui commencent par le texte tapé d'abord). La liste contient environ 200 aliments (légumes, fruits, féculents, légumineuses, viandes, poissons, œufs, laitages, huiles, fruits à coque, herbes et épices), plus les aliments déjà saisis auparavant. Toucher une proposition la reprend et passe au champ quantité.
- **Aucune obligation** : un aliment absent de la liste se saisit librement ; on passe au champ suivant (touche Entrée) ou on valide tel quel. Les lignes vides sont ignorées ; il faut au moins un aliment pour valider.
- **Derniers repas** : les 3 derniers repas **différents** (mêmes aliments dans le même ordre = même repas) sont proposés en tête ; un toucher remplit les lignes (aliments et quantités). Dès qu'un aliment est saisi, ils se replient en une ligne « Derniers repas ▸ » qu'on peut rouvrir.
- **À part** : un repas de diversification n'entre ni dans la barre des repas, ni dans la frise du jour, ni dans le jalon RGO, ni dans les graphiques de repas (il apparaît dans la carte Repas, l'archive et le texte copié). Il ne peut pas être « repris ».
- **Texte copié** : `Diversification · date · heure · aliment (quantité), aliment, …`.
- Changer de mode (biberon / allaitement / diversification) avant le lancement garde les saisies de chaque mode.

### Cacas
- La taille et la consistance se choisissent **avant** de valider ; toucher une seconde fois un choix le retire. Taille et consistance sont facultatives.
- La consistance peut être désactivée (réglage) : les consistances déjà saisies sont conservées.

### Modifier une entrée
- Durée en heures / minutes / secondes avec boutons ±1 et ±5 min.
- Dans les paramètres, un nombre tapé hors des limites (par exemple 999 min) est ignoré ; en quittant le champ, il reprend la dernière valeur valide.
- Réglage **« La durée modifie l'heure de fin »** (actif par défaut). S'il est désactivé, seule la durée change ; si début + durée ne correspondent plus à l'heure de fin, une fenêtre propose *Continuer la modification* ou *Enregistrer tel quel*.
- Le type de sommeil, la taille, la consistance, le sein, le volume, l'unité et le type de remarque se modifient aussi.

### Supprimer, archiver
- **« Tout archiver »** et **« Effacer »** (par carte) retirent les entrées **de l'accueil seulement** : elles restent dans les **Archives**, qui alimentent aussi les statistiques et la frise.
- **Glisser une entrée vers la droite** la retire de l'accueil (même règle).
- **La suppression définitive se fait dans les Archives** (bouton ×), entrée par entrée.

### Statistiques
- Les allaitements dont le volume a été saisi comptent dans les volumes ; les autres ne comptent pas en millilitres.
- Les repas de diversification ne figurent pas dans les graphiques de repas.
- Les volumes en onces sont convertis en ml (1 oz = 29,5735 ml).

### Barres « moment idéal » (cadre de l'accueil)
Le curseur suit le **temps écoulé depuis la fin du dernier dodo** (barre dodo) ou **du dernier repas** (barre repas).
- **Zones** : grise (trop tôt) jusqu'à la durée optimale min, **verte** entre min et max, **orange** entre max et la limite, **rouge** au-delà. La barre se prolonge après la limite d'un quart de la limite (au moins 10 min) pour que la zone rouge reste visible.
- **Textes** : « Pas encore l'heure », « C'est le moment ! », « Il est temps ! », « Limite dépassée ».
- Les valeurs sont corrigées automatiquement pour respecter **min ≤ max ≤ limite** (les chiffres saisis restent tels quels dans les réglages).
- Pendant un chrono dodo (ou repas), la barre correspondante indique « Bébé dort » (ou « Bébé mange ») et le curseur disparaît ; sans entrée, « Aucun dodo / repas enregistré ».
- **Règle de la sieste courte** (barre dodo) : si le **dernier dodo a duré 35 minutes ou moins**, **chaque jalon (min, max, limite) est raccourci de 15 minutes** et la note orange « ⚡ Éveil raccourci de 15 min » s'affiche (35 min pile compte, 36 min non). Cette règle s'applique aussi à la frise du jour.
- **Jalon RGO** (réglage, désactivé par défaut) sur la barre des repas : un repère à **50 minutes** après la fin du repas ; avant, la mention « 🧍 Tenir bébé droit », une fois dépassé « ✅ TummyTime OK ». Le délai de 50 min est fixe.
- Chaque barre s'active ou se désactive séparément ; si les deux sont désactivées, le cadre (et l'accès à la frise) disparaît.

### Scénario de la journée (frise)
Ouverte par un toucher sur le cadre des barres. Page défilable de haut en bas, avec une colonne Dodo et une colonne Repas.
- **Réel** : couleurs pleines. **Prévu** : plages grisées, en pointillés, avec la mention « prévu ». Une ligne rouge marque l'heure actuelle (la page s'ouvre centrée dessus). Les entrées réelles ne sont **jamais masquées**.
- **Début de la frise** : la **fin du dodo de nuit** (dernier dodo commencé avant 6h00 aujourd'hui et fini après minuit) ; sans dodo de nuit, la première entrée du jour ; sans entrée, l'heure actuelle. La frise s'arrête une heure après l'heure du dodo de nuit.
- **Routine du soir et dodo de nuit** : affichés en bandes sur toute la largeur ; ils **conditionnent tout le reste** : un dodo ou un repas **prévu** qui chevauche la routine ou le dodo de nuit n'est **pas affiché** (et on ne prévoit rien après).
- **Placement des prévisions** : le prochain dodo (ou repas) est placé au **milieu de la zone verte** après la fin du précédent (jamais avant « maintenant »). Le dodo suivant utilise la règle de la sieste courte si le dodo prévu dure 35 min ou moins.
- **Durée prévue** : moyenne des durées des dodos (ou repas) des **14 derniers jours** qui ont commencé à **± 1 heure** de l'heure prévue. Sinon, moyenne générale ; sinon 60 min (dodo) ou 20 min (repas). Les nuits (4 h et plus) et les entrées de moins d'une minute ne comptent pas.
- **Repas pendant un dodo** : un repas prévu qui tombe pendant un dodo (réel en cours ou prévu) est **décalé juste après le dodo**.
- **Aucun repas prévu à partir de « Dernier repas hors routine »** (17h00 par défaut) car le repas fait partie de la routine.
- **Dodo ou repas en cours** : affiché en réel jusqu'à maintenant, puis sa fin estimée (durée moyenne) en grisé ; les prévisions suivantes partent de cette fin estimée.
- Les prévisions n'existent que si la barre correspondante est activée dans les réglages.

### Export pour tableur (Excel)
- Troisième choix de « Copier les données ». Il copie les mêmes entrées (celles de l'accueil), dans le même ordre que « Les lire » : dodos, repas, cacas, remarques, chacun du plus ancien au plus récent. Pas de ligne d'en-tête.
- Une ligne par entrée, champs séparés par « ; », **sans unités** : date jour/mois, heures H:MM sur 24 h, durées en minutes entières.
- Un champ vide est gardé pour que les colonnes restent alignées.
- Les décimales prennent une virgule en français (`3,5`). Le volume est copié sans son unité : ml ou oz selon la saisie.
- Les mots suivent la langue de l'appli.
- Un « ; » tapé dans un texte libre est remplacé par une virgule.
- Formats :
  - `Dodo;15/12;1:20;1:28;8;Au sein` (début ; fin ; durée ; type)
  - `Transfert;15/12;1:28;1;7;0;10129,20132;réussi` (début ; tentative ; min bras ; min berceau ; pleurs séparés par « , » dans une seule case ; résultat). Sans pleurs : `…;7;0;;réussi`.
  - `Allaitement;15/12;21:58;22:11;9;120;droit` (début ; fin ; durée ; volume ; sein)
  - `Biberon;15/12;21:58;22:11;9;120`
  - `Diversification;15/12;13:15;Œuf + riz + patate douce (30 g)` (aliments reliés par « + », quantité entre parenthèses)
  - `Caca;15/12;12:25;Très gros;Liquide;Sang` (taille ; consistance ; anomalie si elle existe)
  - `Remarque;15/12;1:20;Toux`

### Transfert entre téléphones
- Téléphone A : « Copier les données » › « Un autre téléphone », puis envoyer le message (SMS, WhatsApp…). Téléphone B : **Paramètres**, petite **icône d'import** (plateau avec une flèche) en haut à droite, coller **tout** le message (bouton « Coller » ou appui long), puis « Importer ».
- Le message contient une en-tête lisible puis une ligne `LT1:…` : les entrées de l'accueil **seulement** (ni les archives ni les chronos en cours), au format JSON compressé (deflate) puis écrit en lettres et chiffres. `LT0:` = même chose sans compression, pour les navigateurs qui ne savent pas compresser. Taille : environ 80 caractères par entrée.
- Avant d'enregistrer, l'appli affiche un résumé : « N nouvelles entrées, M mises à jour, K déjà présentes ». « Importer » reste grisé s'il n'y a rien de nouveau ou si le code est incomplet.
- Chaque entrée garde son identifiant : réimporter le même message n'ajoute rien, et une entrée modifiée sur l'autre téléphone **remplace** l'ancienne (c'est la version importée qui gagne).
- Une entrée importée va toujours dans les **Archives**. Elle est mise à jour sur l'accueil si elle y est déjà, et ajoutée à l'accueil si elle est nouvelle sur ce téléphone. Une entrée que vous aviez archivée ici est mise à jour dans les Archives mais ne revient pas sur l'accueil.
- Les suppressions ne sont pas transmises. Seuls les champs connus d'une entrée sont repris (le reste est ignoré).
- Les autres copies (une entrée, une carte) restent en texte lisible seulement.

### Bouton « précédent » d'Android
- Chaque page (statistiques, archives, réglages, frise, chrono) et chaque fenêtre (caca, remarque, modification, confirmations) ajoute une étape à l'historique : **précédent** ferme d'abord la fenêtre ouverte, puis revient à la page d'avant ; il ne quitte l'appli que depuis l'accueil. Les boutons « ‹ Menu » / « Retour » de l'appli ne laissent pas d'étapes en trop.
- Après un rechargement automatique de l'appli (mise à jour), un appui supplémentaire peut être nécessaire avant de quitter.

---

## 5. Réglages (valeurs par défaut)

| Réglage | Défaut | Détail |
|---|---|---|
| Langue | English | English / Français |
| Unité de volume | ml | ml / oz |
| Type de repas par défaut | Biberon | Biberon / Allaitement |
| La durée modifie l'heure de fin | Activé | voir « Modifier une entrée » |
| Consistance des cacas | Activé | liquide / purée / solide |
| Compte à rebours avant le dodo | Activé, 15 min | de 1 à 180 min |
| Temps optimal avant la sieste | Activé : 90 / 120 / 150 min | optimale min / optimale max / limite max (1 à 600) |
| Temps optimal avant le repas | Activé : 120 / 180 / 210 min | mêmes champs |
| Routine du soir et dodo de nuit | 18h00 / 19h00 / 17h00 | début de la routine / dodo de nuit / dernier repas hors routine |
| RGO (reflux) | Désactivé | jalon à 50 min sur la barre des repas |
| Transfert Dodo | Désactivé | bouton « Transfert » sur le chrono dodo |

Les valeurs des barres (90 / 120 / 150, 120 / 180 / 210) et les heures de routine sont **arbitraires** : à régler selon l'âge et le rythme de bébé.

---

## 6. Données et vie privée

- Les données sont dans le **stockage local de l'appli** (clés commençant par `ict_`) : `ict_logs` (accueil), `ict_archive` (archives), `ict_timers` (chronos en cours) et les réglages. Rien n'est envoyé sur Internet.
- **Pas de synchronisation automatique** entre deux téléphones, pas de sauvegarde automatique. Transfert manuel possible : « Copier les données » › « Un autre téléphone », puis l'icône d'import des Paramètres sur l'autre. Pour sauvegarder : copier puis coller dans un message ou un document.
- Vider le **cache** ne touche pas aux données ; **effacer les données de l'appli** (ou désinstaller) les supprime.
- Le site GitHub Pages est public (le code), mais il ne contient aucune donnée de bébé.

## 7. Limites connues

- Pas de démarrage ni de sonnerie en arrière-plan (limite des pages web) : voir « Compte à rebours ».
- Pas de synchronisation automatique entre appareils, seulement le transfert manuel par message (synchronisation étudiée : serveur maison, Raspberry Pi, Supabase / Firebase ; non réalisée). Un envoi vers Google Sheets a été discuté mais n'est pas fait.
- Les `aria-label` « Edit » et « Delete » restent en anglais.
- La liste d'aliments proposés existe en français et en anglais ; elle n'est pas modifiable depuis l'appli (les aliments saisis librement sont toutefois repris dans les propositions suivantes).
- Le réglage « type de repas par défaut » ne propose pas la diversification.
- Le mode hors connexion ne peut pas être testé dans le navigateur intégré de développement ; il fonctionne sur le téléphone.

---

## 8. Pour le développeur

### Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | page unique, charge `styles.css` et `app.js` |
| `app.js` | toute la logique (état, textes FR/EN, rendu, événements) |
| `styles.css` | styles (thème sombre) |
| `sw.js` | service worker : mode hors connexion, cache `little-tracker-vN` à **augmenter à chaque modification** |
| `manifest.webmanifest` | nom, icônes, couleurs de l'appli |
| `icons/` | `icon-180.png`, `icon-192.png`, `icon-512.png` |

Deux dossiers existent sur l'ordinateur : `Baby tracker` (travail) et `Baby tracker - pour GitHub` (copie propre à déposer sur GitHub). Ils doivent rester identiques. Les copies des anciennes versions sont dans `Baby tracker\Versions précédentes\` (un sous-dossier par version, par exemple `v19 - 2026-12-14`) : ce dossier ne va pas sur GitHub. Les restes de Netlify ont été déplacés dans `_ancien-netlify`.

### Principes du code
- Rendu par `innerHTML`, actions par attributs `data-a` / `data-v`, champs par `data-i`.
- État dans `state`, sauvegardé dans `localStorage` (clés `KEYS`) ; `set()` sauvegarde et redessine, `upd()` redessine seulement.
- Tous les textes de l'interface sont dans le dictionnaire `STR` (clés `fr` et `en`).
- Réglages numériques : `NUM_FIELDS` ; heures : `TIME_FIELDS`.
- Mise à jour des données d'anciennes versions : fonction `migrate()`.
- Le service worker interroge le serveur à chaque ouverture (`no-cache`) et recharge l'appli une fois après une mise à jour.

### Vérifier une modification
Un banc d'essai a servi à comparer l'ancienne et la nouvelle version sur un scénario de 134 étapes (textes, mise en page, données, texte copié) avec une horloge simulée. Il n'est pas conservé dans le projet.

---

## 9. Journal des modifications

*(Du plus récent au plus ancien ; chaque modification demandée y est ajoutée.)*

- **2026-12-15** — Chrono dodo : « Dodo commencé depuis » devient **« Couché depuis »**, plus **« Dodo cumulés depuis »** après un transfert réussi. Nouveau format de copie **« Pour un tableur (Excel) »** (valeurs séparées par « ; », sans unités).
- **2026-12-15** — Page du chrono dodo : couleurs adoucies comme sur la page Transfert (boutons, temps, statut, heure de début, compte à rebours).
- **2026-12-15** — Page Transfert : couleurs adoucies (boutons, chrono, numéro de tentative) et plus d'assombrissement au bout de 10 s.
- **2026-12-14** — Page du chrono dodo : tous les boutons prennent le style de la page Transfert (fond très sombre, contour et texte nets ; principal en violet, secondaires en gris).
- **2026-12-14** — Diversification : le bouton **Valider le repas** passe sous « Noter une remarque », car le clavier le cachait.
- **2026-12-14** — Transfert Dodo : bouton **Annuler** dans la phase « bras » (la tentative en cours n'est pas enregistrée).
- **2026-12-14** — Réglage **Transfert Dodo** : bouton « Transfert » sur le chrono dodo, page de suivi des tentatives (bras → berceau, pleurs niveau 1 / 2, réussi / tentative suivante / raté), nouveau type de sommeil **Bras**. Atténuation après **10 s** partout (repas, compte à rebours, transfert). Copie de la v19 dans « Versions précédentes ».
- **2026-12-11** — Le transfert entre téléphones ne contient plus que les entrées **non archivées** (accueil), pour un import plus simple. L'ajout des archives, fait un peu plus tôt le même jour, est retiré.
- **2026-12-11** — Le transfert entre téléphones inclut aussi les **archives** ; l'import se fait par une petite **icône en haut de la page Paramètres** (au lieu d'une carte).
- **2026-12-11** — **Transfert entre téléphones** : « Copier les données » propose « Les lire » ou « Un autre téléphone » (code compressé) ; nouvelle fenêtre **Paramètres › Importer des données** avec résumé avant import, sans doublons.
- **2026-11-24** — **Diversification alimentaire** : 3e mode de repas sans chrono, une ligne par aliment avec quantité facultative, propositions d'aliments, 3 derniers repas proposés, export « type · heure · aliments ». Tenu à part de la barre des repas, de la frise et du RGO.
- **2026-11-24** — Biberon ↔ allaitement : volume remis à zéro au changement de mode, saisie de l'autre mode gardée en mémoire jusqu'au lancement du chrono.
- **2026-11-24** — Correction : la saisie manuelle du volume (biberon et allaitement) renvoyait le curseur au début à chaque chiffre. Vérification de tous les champs de saisie. Atténuation plus rapide : 20 s (repas) et 8 s (compte à rebours). Un nombre hors limites dans les paramètres reprend sa valeur valide.
- **2026-11-22** — Création de ce README.
- Type de sommeil **Poussette** ; choix du type de sommeil en grille 2 × 2 avec icônes plus petites.
- Réglage **RGO** : jalon à 50 min sur la barre des repas (« Tenir bébé droit » / « TummyTime OK »).
- Cartes dépliées : les autres cartes gardent leur taille. « Tout supprimer » devient **« Tout archiver »** (les entrées restent dans les Archives).
- **Bouton précédent d'Android** : retour d'un cran dans l'appli, popups compris.
- **Frise du jour** (scénario réel + prévu) avec réglage « Routine du soir et dodo de nuit » ; cadre unique pour les deux barres.
- **Barre des repas** (réglage « Temps optimal avant le repas ») ; **règle de la sieste courte** (≤ 35 min : jalons −15 min) ; cartes de l'accueil resserrées pour tenir sur l'écran.
- **Barre « moment idéal pour le dodo »** (réglage « Temps optimal avant la sieste »).
- **Volume d'allaitement saisi à la main** (±20 ml), sein non présélectionné, fenêtre obligeant à choisir un sein à l'arrêt.
- Réglage **type de repas par défaut** (biberon / allaitement).
- Durée du **compte à rebours** réglable ; réglages **consistance** et **compte à rebours** activables.
- Mise à jour automatique de l'appli (cache `no-cache`, rechargement après mise à jour).
- **Compte à rebours de 15 minutes** avant le dodo (chrono rouge, démarrage rétroactif), écran allumé et atténuation rapide.
- **Consistance des cacas** (liquide / purée / solide) choisie avant validation.
- Suppression de l'**estimation automatique** du volume d'allaitement ; boutons du chrono remontés et regroupés pour mieux remplir l'écran ; accessibilité de l'accueil et du chrono repas.
- Nettoyage complet du code (textes centralisés, doublons fusionnés, CSS rangé).
- Types de sommeil **Couché / Portage / Au sein**, préremplissage 19h30–6h00, écran allumé pendant le dodo, heure de départ couplée au temps mesuré.
- Logo (bras avec le pouce levé), hébergement GitHub Pages, APK PWABuilder, retrait de la barre Chrome.
- Pages Paramètres, Archives (tri, filtres) et Statistiques séparées ; panneaux rétractables des chronos ; atténuation du chrono repas ; unités ml / oz ; durée ↔ heure de fin.
- Deux chronos indépendants avec alerte, remarques en « dé », graphes (dodo : heure de début, durée, fréquence ; repas : heure de début, volume, fréquence), volumes de biberon jusqu'à 200 ml, mode hors connexion.
- Version initiale issue du design « Baby Tracker » (Claude Design).
