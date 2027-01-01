# Little Tracker

Application de suivi de bébé : **dodo, repas, couches (pipis et cacas), santé**, avec chronos, statistiques, archives et un scénario de la journée.
C'est une appli web installable (PWA) en HTML / CSS / JavaScript pur, sans serveur : **toutes les données restent sur le téléphone**.

> Ce fichier est tenu à jour à chaque modification de l'appli (voir « Journal des modifications » en bas).
> Version actuelle du cache de l'appli : `little-tracker-v34` (fichier `sw.js`).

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

### Profils et plusieurs enfants
- Sous le titre de l'accueil : **le prénom et l'âge de l'enfant affiché** (👧 / 👦 / 👶). Un toucher ouvre la **liste des enfants** : toucher un prénom pour l'afficher, **✎ Modifier le profil**, **+ Ajouter un enfant**.
- Profil : **prénom** (obligatoire), **date de naissance** (facultative, pas dans le futur), **sexe** (facultatif, servira aux courbes de croissance).
- **Tout est propre à chaque enfant** : entrées, archives, chronos et tous les réglages. Seuls la langue et les guides sont communs.
- Un chrono lancé pour un enfant continue pendant qu'on regarde un autre enfant ; la liste l'indique (« ● chrono en cours »).
- Un nouvel enfant démarre sans entrée et avec les réglages par défaut.
- L'âge s'affiche en jours le premier mois (« 12 jours »), puis en mois et jours jusqu'à 2 ans (« 3 mois et 13 jours »), puis en ans et mois (« 2 ans et 2 mois »).
- **Mise à jour v45** : les données déjà saisies sont rattachées automatiquement au premier enfant (rien n'est perdu), puis une fenêtre « Bienvenue ! Le profil de bébé » propose de remplir son profil ; **Plus tard** la ferme pour de bon (le profil reste modifiable dans les réglages). Sans prénom, l'enfant s'appelle « Bébé ».
- **Supprimer un profil** : dans sa fenêtre de profil, seulement s'il reste un autre enfant ; après confirmation, ses entrées, archives, chronos et réglages sont effacés définitivement.
- Copier les données, l'export Excel et le transfert concernent l'enfant affiché ; un import va dans l'enfant affiché.

### Écran d'accueil
- **Cadre « moment idéal »** : deux barres (dodo, repas) dans un seul cadre cliquable ; un toucher ouvre le scénario de la journée (§ 5).
- **Quatre cartes** : Dodo, Repas, Couche, Santé. Chaque carte montre la dernière entrée ; « +N entrées » déplie la liste de la carte (les autres cartes gardent leur taille).
- **Compteurs du jour** en haut, boutons Statistiques, Archives (disquette) et Paramètres (engrenage).
- **Copier les données** : demande d'abord à quoi sert la copie : **« Les lire »** (texte lisible, comme avant) **« Un autre téléphone »** (texte codé avec les entrées de l'accueil, à coller dans Little Tracker sur l'autre téléphone, voir « Transfert entre téléphones ») ou **« Pour un tableur (Excel) »** (voir « Export pour tableur »). **Tout archiver** : retire toutes les entrées de l'accueil (elles restent dans les Archives).
- Sur chaque entrée : ✎ pour modifier, **glisser vers la droite** pour la retirer de l'accueil, **Reprendre** pour relancer un chrono (voir règles).
- L'écran est conçu pour tenir sans défiler sur un téléphone d'environ 750 px de haut ou plus (testé à 780 px, largeur Pixel 7). Le haut coloré des cartes est compact (pas d'espace vide sous « Lancer le chrono »). Les lignes de cartes gardent leur propre hauteur ; sur un écran plus grand, l'espace en plus est partagé entre les cartes.

### Dodo (dodo et endormissement sur une seule page)
- **Une seule page** pour l'endormissement et le dodo. Le chrono ne s'arrête qu'avec **Stop** : tout ce qui s'est passé entre le lancement et Stop donne **une seule entrée**.
- De haut en bas :
  - « ‹ Menu », 🌙 Dodo, « Abandonner » ;
  - le **statut** (« Prêt », « Endormissement en cours » ou « Dodo en cours ») et le **gros chrono** : la durée de la **ligne en cours** ;
  - pendant le chrono seulement :
    - l'**heure de départ** de la ligne en cours, entre des boutons : **−5 / +5** (gros boutons) et **−1 / +1** (petits boutons, sur les bords) ;
    - **« Dodo total XX min »** : le temps passé en **Dodo** seulement (toutes les lignes 💤 additionnées) ;
    - **« Série commencée depuis »** : le temps écoulé depuis le début du **premier dodo consécutif**. Deux chronos sont consécutifs si la fin de l'un et le début du suivant sont à **5 min ou moins** d'écart. La ligne n'apparaît que s'il y a un dodo juste avant le chrono en cours ;
  - les **types de dodo**, toujours visibles : 🛏️ Couché, 🤗 Portage, 🤱 Au sein, 🤲 Bras (la Poussette a été retirée ; les anciennes entrées « Poussette » gardent leur nom). **Obligatoire** : sans type choisi, « Lancer le chrono » et « Compte à rebours » affichent « Choisissez d'abord un type de dodo » ;
  - un **interrupteur à deux côtés** : **💤 Dodo** / **👀 Endormissement**. Un seul des deux est actif. À l'ouverture de la page, il est sur **Endormissement** ;
  - pendant le chrono, les **lignes d'événements** : pictogramme de l'état (💤 endormi / 👀 réveillé), pictogramme et nom du type, heure de départ (soulignée : un toucher ouvre la fenêtre de la ligne), durée. La liste défile, la ligne en cours est en bas, surlignée, et avance en direct ;
  - les boutons : avant le lancement, **Lancer le chrono** et **⏳ Compte à rebours** ; pendant le chrono, **Stop** (« Arrêter et enregistrer ») seulement. Il n'y a plus de Réveil, Se rendort, Réveil définitif ni de bouton 😪 Endormissement.
- **Couleurs douces** (l'écran est allumé dans la chambre) : fond noir, textes et boutons en **ambre / rouge très sombre** (les fenêtres ouvertes depuis cette page aussi). Le compte à rebours est en rouge sombre.
- **Plein écran** : sur la page Dodo, la barre du haut (heure, batterie) et les boutons Android sont cachés. Le navigateur ne l'autorise qu'après un toucher : il est demandé au toucher qui ouvre la page, et de nouveau au toucher suivant si on en est sorti (le bouton précédent d'Android sort d'abord du plein écran). Quitter la page Dodo rend les barres.
- **Écran qui s'assombrit** : après **10 s** sans toucher pendant le chrono, l'écran devient noir, seul le chrono reste visible, pâle (un peu plus lisible depuis la v44). **Le premier toucher rallume seulement l'écran** (aucun bouton n'est appuyé, même si le doigt est sur un bouton) ; on peut ensuite appuyer sur un bouton.
- Règles détaillées au § 4 « Dodo et endormissement ».
- **Compte à rebours** optionnel avant le lancement du chrono (§ 4).

### Repas
- Chrono avec les mêmes réglages que le dodo.
- **Biberon** : volume saisi à la main ou par boutons (en-cas 20 / 40 / 60 / 80 ml, biberons 100 à 200 ml, ajustements −10 −5 +5 +10). En onces : 0,5 à 2 oz et 3 à 8 oz, ajustements de 0,5 et 1 oz.
- **Allaitement** : choix du sein (gauche / droit) et volume bu (boutons −20 / +20 ml, ou ±0,5 oz). Pendant le chrono, le champ montre le volume **calculé** du sein en cours (§ 4 « Quantité par défaut de l'allaitement ») ; le changer à la main le fige.
- **Changement de sein pendant l'allaitement** : toucher l'autre sein crée une nouvelle ligne, sans arrêter le chrono (comme les positions du dodo). Chaque ligne montre le sein, l'heure de début, la durée et le volume. Chaque sein est **enregistré comme un allaitement à part** (§ 4 « Changement de sein »).
- **Diversification** (3e mode, sans chrono) : une ligne par aliment (deux par défaut, bouton « + Ajouter un aliment »), avec une quantité libre facultative, une liste de propositions sous le champ et les 3 derniers repas proposés en tête. Bouton **Valider le repas** placé juste sous le bouton « 🩺 Santé », et non en bas de l'écran, pour que le clavier du téléphone ne le cache pas.
- Accès rapide **« 🩺 Santé »** sans quitter le chrono.
- Panneaux rétractables (un seul ouvert à la fois) : Timer (biberon seulement), Heure de départ, Volume.

### Couche (anciennement « Caca »)
- Carte **🧷 Couche**. La fenêtre demande d'abord **ce qu'il y a dans la couche** : 💧 **Pipi**, 💩 **Caca** ou 💧💩 **Pipi + caca**. **Rien n'est choisi à l'ouverture** : Valider sans choix affiche « Choisissez pipi, caca ou pipi + caca ».
- Avec **Caca** ou **Pipi + caca** : choix de la **taille** (petit, moyen, gros, très gros) et, si le réglage est actif, de la **consistance** (liquide, purée, solide), et possibilité de signaler une **anomalie** (couleur, sang, autre avec précision). Avec **Pipi** : rien d'autre, il suffit de valider.
- Message après l'enregistrement : « Pipi enregistré 💧 », « Caca enregistré 💩 » ou « Pipi + caca enregistré 💧💩 ». Dans la carte et les archives : « 💧 Pipi », « 💩 Caca · Gros · Purée », « 💧💩 Pipi + caca · Petit ».
- Une couche **Pipi + caca** compte à la fois comme un pipi et comme un caca. Les cacas enregistrés avant la v47 restent des cacas.
- Le contenu se change dans la fenêtre de modification (✎) ; passer à Pipi retire la taille, la consistance et l'anomalie.

### Santé (anciennement « Remarques »)
- Sept boutons, deux par ligne : 💧 **Régurgitation**, 😷 **Toux**, 💉 **Vaccin**, 💊 **Médicament**, 🌡️ **Fièvre**, 🤮 **Vomi**, puis 📏 **Mesure** sur toute la largeur.
- **Régurgitation** et **Toux** : un appui enregistre à l'heure actuelle (la régurgitation concerne le lait, bébé RGO).
- Les cinq autres ouvrent une petite fenêtre, avec **Annuler** / **Enregistrer** (enregistré à l'heure actuelle) :
  - **Vaccin** : choix dans la liste du calendrier vaccinal français (2026), en trois groupes, chacun **trié par l'âge de la 1re dose**. Sous chaque vaccin, **en petit** : un ou deux noms commerciaux (les premiers de la petite fenêtre qui suit) et les âges des doses.
    - **Obligatoires** : Hexavalent (diphtérie, tétanos, polio, coqueluche, Hib, hépatite B) — 2, 4 et 11 mois ; Pneumocoque — 2, 4 et 11 mois ; Méningocoque B — 3, 5 et 12 mois ; Méningocoques ACWY — 6 et 12 mois ; ROR (rougeole, oreillons, rubéole) — 12 mois et 16-18 mois.
    - **Recommandés ou selon la situation** : VRS / bronchiolite (anticorps Beyfortus) — naissance ou avant le 1er hiver ; Hépatite B seule — dès la naissance ; BCG (tuberculose) — dès 1 mois, selon situation ; Rotavirus — 2 à 4 mois (2 ou 3 doses) ; Grippe — dès 6 mois, chaque automne ; Covid-19 — dès 6 mois, selon situation ; Hépatite A et Varicelle — dès 12 mois, selon situation ; Rappel DTCaP — 6 ans.
    - **Ancien calendrier** (tout en bas) : Méningocoque C — 5 et 12 mois, enfants nés avant 2025 (remplacé par les méningocoques ACWY depuis 2025).
    - Le vaccin choisi rappelle en petit les âges de ses doses.
    - Une fois le vaccin choisi (bouton **Changer** pour en prendre un autre) : le **nom du vaccin** (nom commercial, facultatif, ex. Infanrix Hexa, Vaxelis, Hexyon ; Prevenar 20 ; Bexsero ; Nimenrix, MenQuadfi ; Priorix, M-M-RvaxPro ; Rotarix, RotaTeq…) et la **dose** (1re dose, 2e dose, 3e dose, Rappel ; facultative). Un second appui sur un choix le retire. Le vaccin est obligatoire pour enregistrer.
  - **Médicament** : un champ avec une liste de propositions sous le champ (médicaments usuels : Doliprane, Efferalgan, Dafalgan, Paracétamol, Advil, Nurofen, Ibuprofène, Vitamine D, ZymaD, Adrigyl, Vitamine K, Gaviscon nourrisson, Gélopectose, Inexium, Oméprazole, Mopral, Smecta, SRO, Adiaril, Sérum physiologique, Amoxicilline, Clamoxyl, Augmentin, Ventoline, Célestène, probiotique, Calmosine, Dexeryl, Bepanthen, Mitosyl, Fer, Fluor, plus ceux déjà saisis). On peut taper n'importe quel autre nom. Une **quantité** libre facultative (ex. « 2,5 ml »). Les **3 derniers médicaments** différents (nom et quantité) sont proposés en tête, comme pour la diversification. Le nom est obligatoire.
    - **Dernière prise** : sous le bouton 💊 Médicament de la fenêtre Santé, en petit, la dernière prise tous médicaments confondus (« Dernière : Vitamine D, il y a 2 h 00 »). Dans la fenêtre Médicament, dès que le nom est tapé ou choisi, la dernière prise de ce médicament (« Dernière prise de Doliprane : il y a 4 h 10 (15:55) », avec « hier » ou la date si besoin).
    - **Alerte paracétamol** : si le nom est un paracétamol (Doliprane, Dafalgan, Efferalgan, Paracétamol, Dolko, Perfalgan… ou le début d'un de ces noms, 4 lettres au moins ; **tous comptés ensemble**), un cadre orange apparaît quand la dernière prise de paracétamol date de **moins de 6 h** ou qu'il y a **déjà 4 prises sur les dernières 24 h**. Il indique l'heure de la **prochaine prise possible** (6 h après la dernière, et pas avant que la plus ancienne des 4 prises sorte des 24 h ; « demain » si besoin) et la source : notice de Doliprane 2,4 % suspension buvable, base de données publique des médicaments (« peut être renouvelée au bout de 6 heures, sans dépasser 4 prises par jour »). Le bouton devient **Enregistrer quand même** : on peut toujours enregistrer. Seulement pour une nouvelle prise (pas dans la fenêtre de modification). Ce n'est pas un avis médical.
  - **Fièvre** : la **température** en °C, au clavier, facultative (entre 34 et 43 °C ; virgule ou point acceptés, arrondie au dixième).
  - **Vomi** : la **taille** (petit, moyen, gros), comme pour les cacas ; facultative. Le vomi (nourriture digérée ou en partie, maladie…) est distinct de la régurgitation.
  - **Mesure** : **poids** (kg, de 0,5 à 30), **taille** (cm, de 30 à 130) et **tour de tête** (cm, de 20 à 60), chacun facultatif mais **au moins un** ; virgule ou point acceptés. Enregistrée à l'heure actuelle : pour une mesure prise chez le médecin, changer la date avec ✎. Affichage : `📏 Mesure · Poids 6,2 kg · Taille 62 cm · Tour de tête 41 cm`.
- **Anciennes remarques** (pleurs pendant le repas, grimaces ou dos cambré, hoquet, réveil en pleurs) : elles ne sont plus proposées, mais celles déjà enregistrées restent affichées avec leur nom.
- L'entrée affiche son détail : `🌡️ Fièvre · 38,6 °C`, `💉 Vaccin · Pneumocoque · Prevenar 20 · 2e dose`, `💊 Médicament · Doliprane · 2,5 ml`.

### Résumé pour le médecin
- Bouton **🩺 Résumé pour le médecin** sous les onglets des statistiques (après « Croissance »). Page propre à l'enfant affiché ; le bouton précédent ou « ‹ Retour » ramène aux statistiques.
- En haut : « Résumé de Léa (3 mois et 13 jours) » et la période (« Du 26 déc. au 1 janv. (7 jours) »). Choix de la période : **7, 14 ou 30 derniers jours** (aujourd'hui compris).
- Quatre cartes :
  - **🌙 Sommeil** : sommeil par jour, dodos par jour, plus long dodo (avec sa date).
  - **🍼 Repas** : biberons par jour, lait au biberon par jour, quantité moyenne par biberon, tétées par jour, durée moyenne d'une tétée, nombre de repas de diversification, **nouveaux aliments** (mangés pour la toute première fois pendant la période, avec leur date). Puis **allergènes donnés pour la 1re fois** sur la période (« 12 déc. : Gluten (flocons d'avoine) ») et **réactions après un repas** (« 1 janv. 20:37 : crevettes, yaourt — Rougeurs »).
  - **🧷 Couches** : pipis par jour, cacas par jour (une couche pipi + caca compte dans les deux), anomalies avec date et heure.
  - **🩺 Santé** : nombre de régurgitations et de toux, puis les autres événements avec date et heure (fièvres, vomis, médicaments, vaccins). Les mesures de croissance n'y sont pas.
- Une carte sans rien sur la période affiche « Rien de noté sur cette période ». Sans aucune entrée : « Aucune entrée sur cette période ».
- **Moyennes par jour** : calculées sur les jours de la période depuis la toute première entrée de l'enfant (un nouveau-né a moins de jours) ; la page le précise alors (« Moyennes par jour calculées sur 10 jours »).
- **📋 Copier le résumé** copie le même contenu en texte simple (titres, lignes « - … : … », listes « • … »), terminé par « Résumé fait avec Little Tracker. », à coller dans un message.

### Rappels
- **Bandeaux en haut de l'accueil** (au-dessus du cadre « moment idéal »), un par rappel. **Seulement quand l'appli est ouverte** : pas de sonnerie ni de notification appli fermée. Ils apparaissent et disparaissent d'eux-mêmes (vérification chaque seconde), sans recharger.
- **Tous désactivés par défaut** : Réglages › 🔔 Rappels (propres à chaque enfant).
- **💊 Vitamine D** : « Vitamine D : pas encore donnée aujourd'hui. », à partir de l'heure choisie (10:00 par défaut), tant qu'aucun médicament dont le nom contient « vitamine D », « ZymaD », « Adrigyl », « Uvestérol » ou « Stérogyl » n'est noté ce jour-là. Bouton **Noter** : ouvre la fenêtre Médicament remplie avec le nom et la quantité de la dernière vitamine D donnée (« Vitamine D » s'il n'y en a jamais eu) ; il reste à toucher « Enregistrer ».
- **🌡️ Paracétamol** : après une prise de paracétamol, « Paracétamol : prochaine prise possible à partir de 21:55. » (ou « demain 3:45 »), jusqu'à cette heure. Même calcul que l'alerte de la fenêtre Médicament (6 h après la dernière prise ; avec 4 prises en 24 h, pas avant que la plus ancienne sorte des 24 h).
- **🌙 / 🍼 En retard** (bandeau rouge) : « Dodo en retard : éveillé depuis 4h00 (limite 2h30). » ou « Repas en retard : dernier repas il y a 4h50 (limite 3h30). », quand la barre « moment idéal » correspondante dépasse la limite (zone rouge), même si cette barre est masquée dans les réglages. Rien pendant un chrono dodo ou repas, ni sans aucun dodo / repas enregistré.
- **×** ferme un rappel jusqu'à ce qu'il change : la vitamine D jusqu'au lendemain, le paracétamol jusqu'à la prise suivante, le retard jusqu'au prochain dodo ou repas. C'est gardé après fermeture de l'appli.

### Allergènes
- Bouton **🥚 Allergènes** sous les onglets des statistiques (après « Résumé pour le médecin »). Page propre à l'enfant affiché ; le bouton précédent ou « ‹ Retour » ramène aux statistiques.
- En haut : le prénom et « 7 allergènes sur 14 déjà donnés ».
- **Les 14 allergènes à déclarer en Europe**, dans l'ordre officiel : gluten, crustacés, œuf, poisson, arachide, soja, lait, fruits à coque, céleri, moutarde, sésame, sulfites, lupin, mollusques. Pour chacun : « 1re fois le 12 déc. (flocons d'avoine) » et ✓, ou « Pas encore donné » (pastille grisée). En rouge : « Réaction notée après un repas qui en contenait : 1 janv. ».
- **Réactions notées** : la liste des repas avec une réaction (date, heure, aliments — réaction), du plus récent au plus ancien ; sinon « Aucune réaction notée. ».
- Note en bas : reconnaissance d'après le nom de l'aliment, un plat préparé peut en contenir sans être reconnu ; pas un avis médical.

### Croissance (courbes OMS)
- Bouton **📏 Croissance (courbes OMS)** sous les onglets des statistiques. Page propre à l'enfant affiché ; le bouton précédent ou « ‹ Retour » ramène aux statistiques.
- Utilise les mesures notées avec **📏 Mesure** dans Santé (accueil et archives).
- **Courbes OMS** (normes de croissance de l'Organisation mondiale de la santé) **de 0 à 2 ans**, différentes pour les filles et les garçons. Les chiffres viennent des tables officielles OMS (coefficients L, M, S mois par mois), republiées par le CDC américain ; la page l'indique.
- Trois onglets : **Poids**, **Taille**, **Tour de tête**. Pour chacun : la **dernière mesure** (valeur, date, âge, **percentile**), puis la **courbe** : zone colorée du 3e au 97e percentile, médiane (50e) en ligne pleine, 15e et 85e en pointillés, 3e et 97e en traits fins, et les points de l'enfant reliés (le dernier plus gros).
- Puis **Toutes les mesures**, de la plus récente à la plus ancienne, avec date, âge (« à la naissance », « à 2 mois »…) et le percentile de chaque valeur.
- Percentile : part des enfants du même âge et du même sexe qui ont une mesure plus petite. En dessous de 1 : « sous le 1er percentile » ; au-dessus de 99 : « au-dessus du 99e percentile ».
- **Sans date de naissance ou sans sexe** dans le profil : les mesures sont listées **sans courbe ni percentile**, avec un message et un bouton **✎ Compléter le profil**.
- Après 2 ans : les mesures sont listées sans courbe ni percentile (une phrase l'explique).
- Note en bas de page : le carnet de santé français utilise d'autres courbes (2018), les percentiles peuvent un peu différer ; ce n'est pas un avis médical, c'est l'évolution qui compte.

### Carnet de vaccins
- S'ouvre avec le bouton **📒 Carnet de vaccins** en bas de la fenêtre Santé (la fenêtre Vaccin ne change pas). Page propre à l'enfant affiché (prénom et âge en haut).
- Calculé d'après la **date de naissance** et les **vaccins notés dans Santé** (accueil et archives), selon le calendrier vaccinal français 2026.
- Doses planifiées : **VRS** (dose unique, avant le 1er hiver, selon la saison) ; **hexavalent** et **pneumocoque** à 2, 4 et 11 mois ; **rotavirus** à 2 et 3 mois (3e dose à 4 mois si RotaTeq a été noté) ; **méningocoque B** à 3, 5 et 12 mois ; **méningocoques ACWY** à 6 et 12 mois ; **ROR** à 12 mois et entre 16 et 18 mois ; **rappel DTCaP** à 6 ans.
- Rangement : **En retard** (cadre rouge), **À faire** (cadre orange), **Bientôt (30 jours)**, **À venir**, **Fait**, puis **Plus à faire** (grisé). Chaque dose prévue affiche sa date prévue et l'âge (« prévu vers le 19/01/2027 (4 mois) ») ; chaque dose faite, sa date, sa dose et le nom du vaccin.
- **Bientôt** : dans les 30 jours avant l'âge prévu. **À faire** : de l'âge prévu à 1 mois après (pour le ROR 16-18 mois : jusqu'à 1 mois après 18 mois). **En retard** : au-delà.
- Une dose notée **avec son numéro** compte pour ce numéro ; **sans numéro**, elle compte pour la première dose pas encore faite.
- **Plus à faire** : rotavirus non fait après 6 mois, VRS non fait après 1 an (« âge limite dépassé, voir avec le médecin »).
- Les vaccins **selon la situation** (BCG, hépatite B seule, grippe, Covid, hépatite A, varicelle, méningocoque C) apparaissent seulement dans « Fait » quand ils sont notés, avec « selon la situation, voir avec le médecin ».
- Sans date de naissance : seules les doses faites sont listées, avec un bouton pour ajouter la date de naissance.
- Note en bas de page : repère, pas un avis médical ; le médecin peut adapter les dates ; enfant né avant 2025 : calendrier différent (méningocoque C), vérifier avec le carnet de santé.

### Statistiques
- Barres des 7 derniers jours (sommeil, lait, couches) ; toucher un jour affiche le détail sur 24 h.
- Onglet **🧷 Couches** : pour chaque jour, **deux barres côte à côte**, jaune pour les pipis et orange pour les cacas (légende dessous) ; résumé « N couches » et « moy X pipis et Y cacas par jour ». Le détail du jour affiche « 3 pipis · 1 caca », des points jaunes (pipi), orange (caca) ou moitié-moitié (les deux). La répartition sur la journée ne compte que les cacas.
- Répartition par heure sur 3 semaines, durée / volume selon l'heure de début.

### Archives
- Toutes les entrées, filtrables par type et triables (récentes ou anciennes d'abord). Chaque entrée peut être supprimée définitivement ici.

### Guides d'utilisation
- **Un guide animé par écran**, affiché tout seul à la **première ouverture** : Accueil, Dodo, Repas (un guide par mode : biberon, allaitement, diversification), Couche, Santé, Statistiques, Archives, Scénario de la journée, Réglages.
- L'écran s'assombrit sauf l'élément expliqué, entouré d'un halo qui pulse ; une bulle donne l'explication. Boutons **Suivant**, **Précédent**, **Passer** (ferme le guide) et **Terminer** à la dernière étape ; des points montrent la progression.
- À la fin de chaque guide, un **rappel des règles** du module (les mêmes que dans la fenêtre « Toutes les règles »).
- Bouton **?** dans chaque écran (en haut, ou en coin pour les fenêtres Couche et Santé) : relance le guide de cet écran à tout moment.
- Une étape dont l'élément n'est pas affiché (ex. pas encore d'entrée, chrono pas lancé) est sautée, ou montrée au centre si elle est utile quand même.
- Le guide des **Réglages** passe en revue **chaque paramètre** (une étape par paramètre, avec sa valeur par défaut et ses limites) : il ouvre tout seul la catégorie concernée et vide la recherche si besoin.
- Paramètre **Guides d'utilisation** : voir § 4 « Guides ». Lien **📖 Toutes les règles de l'application** : petite fenêtre avec toutes les règles, triées par catégorie (toucher une catégorie la déplie).

### Autres
- Deux langues : français et anglais (réglage). Par défaut, l'appli démarre en **anglais**.
- Bouton « précédent » d'Android : voir § 4.

---

## 4. Règles et comportements (tout ce qui a été demandé et n'est écrit nulle part dans l'appli)

### Chronos
- **Dodo et repas sont indépendants** et peuvent tourner en même temps. Lancer l'un pendant que l'autre tourne ouvre une alerte : *arrêter l'autre et lancer celui-ci* / *garder les deux* / *annuler*.
- **Heure de départ (+ / −)** : reculer l'heure de départ (−) **allonge** le temps mesuré de la même durée ; l'avancer (+) le **raccourcit**. L'heure de départ ne peut pas dépasser « maintenant » et le temps ne peut pas devenir négatif.
- **Timer (+ / −)** (biberon seulement) : change seulement le temps affiché, l'heure de départ ne bouge pas.
- **Allaitement** : pas de Timer ; le gros chrono, « Début » et l'heure de départ suivent le sein en cours (§ « Changement de sein »).
- **Dodo** : pas de Timer, et l'heure de départ suit les règles des lignes (§ « Dodo et endormissement »).
- **Reprendre** : une entrée dont l'**heure de fin** est passée depuis **moins de 20 minutes** peut être reprise (c'est la vraie heure d'arrêt qui compte, pas l'heure de début + la durée : un repas mis en pause reste donc reprenable 20 min après son arrêt). Un repas repart directement avec son temps.
- **Reprendre un dodo ou un endormissement** : une fenêtre s'ouvre, par exemple « Arrêté à 14:37, il y a 12 min ». Elle propose trois choix :
  - **Ajouter les 12 min écoulées** : le temps depuis l'arrêt va à la **dernière position**, comme si le chrono ne s'était jamais arrêté ;
  - **Reprendre sans ce temps** : le chrono repart avec la durée enregistrée ;
  - **Annuler**.
  Les lignes continuent là où elles s'étaient arrêtées : la dernière ligne redevient la ligne en cours, avec son type et son état. Une **ancienne entrée « Endormissement »** (version d'avant) se reprend sur la page Dodo, ses lignes en 👀 Endormissement.
- **Un autre chrono dodo tourne** : le bouton Reprendre reste visible. La fenêtre prévient « ⚠️ Le dodo en cours (depuis 14:40) sera abandonné, sans être enregistré », et reprendre l'abandonne. Le repas n'est pas concerné. Un repas ne se reprend toujours pas pendant qu'un repas tourne.
- **Plus de copie automatique** : arrêter un chrono, enregistrer un caca, une diversification ou un événement de santé n'écrit plus rien dans le presse-papiers ; le message affiché dit seulement « … enregistré ✓ ».
- **Préremplissage du type de sommeil** : de **19h30 à 6h00**, un nouveau dodo démarre sur « Couché » (modifiable).
- **Écran allumé** : l'écran ne se met pas en veille pendant un chrono (dodo ou repas) ni pendant un compte à rebours, tant que l'appli est au premier plan.
- **Atténuation (« écran de veille »)** : après **10 s** sans toucher, pendant un chrono repas, un chrono dodo et le compte à rebours du dodo, tout s'assombrit sauf le temps qui s'écoule (la luminosité réelle du téléphone ne peut pas être changée par une page web). Un toucher rétablit tout. Sur la **page Dodo**, ce premier toucher ne fait que rallumer : il n'appuie sur aucun bouton. Sur le repas, le toucher passe (il appuie sur le bouton touché).
- **Panneaux** : le panneau Volume (repas) reste ouvert et verrouillé avant le lancement. La page Dodo n'a plus de panneaux.

### Dodo et endormissement
- **Lignes d'événements** : chaque ligne a un **état** (💤 **Dodo** = bébé dort, 👀 **Endormissement** = bébé est réveillé), un **type** et une heure de départ. La première ligne part du type et de l'état choisis avant le lancement.
- **Changer de type** pendant le chrono crée une nouvelle ligne à l'heure du toucher. Toucher le type en cours ne fait rien.
- **Hiérarchie des types** : **Au sein > Bras = Portage > Couché**. Quand une nouvelle ligne **remonte** la hiérarchie (ex. Couché → Bras), bébé se réveille : elle passe en **👀 Endormissement**. Quand elle **descend** (ex. Bras → Couché) ou reste au même niveau (Bras ↔ Portage), **l'état ne change pas** : on peut poser bébé encore en Endormissement pour qu'il finisse de s'endormir seul, puis basculer l'interrupteur sur 💤 Dodo quand il dort.
- **Interrupteur Dodo / Endormissement** pendant le chrono : crée une nouvelle ligne à l'heure du toucher, même type, autre état. Avant le lancement, il choisit seulement l'état de la première ligne.
- **Correction (10 s)** : un changement (type ou interrupteur) fait moins de 10 secondes après le lancement ou après le changement précédent **remplace** ce changement au lieu d'en ajouter un (l'état est recalculé par rapport à la ligne d'avant). S'il revient à la ligne d'avant (même type, même état), les deux se rejoignent.
- **Bouton ↩ « Annuler le dernier changement »** : petit bouton au bout de la ligne en cours. Il apparaît après un changement et reste visible jusqu'au changement suivant (sans limite de temps). Un appui retire le dernier changement : la ligne d'avant (type et état) revient et continue jusqu'à maintenant. On n'annule qu'un changement à la fois. Il n'apparaît pas sur un dodo repris.
- **Le total tombe juste** : la somme des lignes est toujours égale à la durée du chrono.
- **Heure de départ (−5 −1 +1 +5 autour de l'heure)** : déplace le début de la ligne en cours. La ligne d'avant s'allonge ou raccourcit d'autant, et le total ne change pas. Avec une seule ligne, c'est le début du chrono lui-même qui bouge : le total change.
- **Fenêtre d'une ligne** : toucher l'heure (soulignée en pointillés) d'une ligne ouvre une fenêtre pour cette ligne :
  - **Type de dodo** : les 4 types, pour en changer ;
  - **État** : 💤 Dodo / 👀 Endormissement, pour transformer un endormissement en dodo et inversement ;
  - **Heure de départ** (−5 −1 +1 +5 min) : la ligne d'avant s'ajuste. Pour la première ligne, c'est le début du chrono qui bouge ;
  - **Durée** (−5 −1 +1 +5 min, lignes terminées seulement) : la **ligne suivante s'ajuste**, le total ne change pas ;
  - **🗑 Supprimer cette position** (s'il y a au moins 2 lignes) : son temps va **à la ligne d'avant**, **à la ligne suivante** ou est **retiré du total**. Supprimer la ligne en cours fait de la précédente la ligne en cours (avec son état).
  - Deux lignes identiques qui se retrouvent côte à côte ne sont pas fusionnées.
- **Jamais sous 0 min** : si un décalage rendrait une ligne négative, il s'arrête quand elle arrive à 0 min (elle reste). Un début ne peut pas dépasser « maintenant ».
- Les minutes de chaque ligne sont arrondies de façon à ce que leur somme soit égale à la durée arrondie ; une ligne peut donc valoir **0 min**.
- **Enregistrement (Stop)** : **une seule entrée Dodo**, qui garde toutes les lignes avec leur état et leur type (même s'il n'y en a qu'une). Son type (étiquette) est la **dernière** ligne.
- **Temps de dodo** : partout (accueil, archives, statistiques, Excel, prévisions de la frise), la durée d'un dodo est le **total des lignes 💤 Dodo** seulement. Le temps d'endormissement n'en fait pas partie.
- **Affichage** : sur l'accueil et dans les Archives, la durée affichée est le temps de dodo ; les lignes s'affichent dessous avec leurs pictogrammes (`👀🤲 6 min › 💤🤲 4 min › 💤🛏️ 10 min`).
- **Modifier (✎)** : la fenêtre de modification montre une ligne par événement : **état**, type et minutes, modifiables. Sous les lignes : « Durée totale » et « Dodo total ». L'heure de fin suit si le réglage « La durée modifie l'heure de fin » est actif.
- En quittant la page (« ‹ Menu » ou précédent), le chrono continue ; la carte Dodo de l'accueil affiche l'état en cours (« ● Endormissement » ou « ● Dodo ») et un appui ramène à la page.
- **Anciennes données** : un chrono « Endormissement » qui tournait lors de la mise à jour devient un chrono de la page Dodo (lignes en 👀 Endormissement). Un ancien chrono dodo en cours garde ses lignes en 💤 Dodo. Les anciennes entrées (dodo, endormissement) restent comme elles sont ; un ancien endormissement compte 0 min de dodo.

### Compte à rebours avant le dodo
- Bouton « ⏳ Compte à rebours · N min » à côté de « Lancer le chrono » (réglable dans les paramètres, 15 min par défaut, de 1 à 180).
- Le chrono affiché en **rouge clair** pour le distinguer du chrono dodo.
- **Limite technique** : une page web ne peut pas s'exécuter quand le téléphone est verrouillé ou l'appli en arrière-plan. L'appli enregistre l'heure de fin ; à la réouverture (ou si elle est au premier plan), elle lance le dodo avec **cette heure de fin comme heure de départ** : la durée enregistrée est donc exacte. Rien ne sonne ni ne démarre pendant que l'appli est cachée. Au premier plan, le téléphone vibre à la fin.
- Un vrai déclenchement en arrière-plan avec sonnerie demanderait une appli Android native (non faite).

### Repas
- **Anciennes estimations** : les estimations automatiques d'une ancienne version ont été supprimées à l'ouverture de l'appli. La quantité par défaut ci-dessous est une nouvelle règle, sans lien avec elles.
- **Sein non présélectionné** : on choisit gauche ou droit soi-même.
- **Arrêter un allaitement sans avoir choisi de sein** ouvre une fenêtre qui oblige à choisir (gauche / droit) avant d'enregistrer ; « Retour » ramène au chrono qui continue. Même contrôle si on choisit « arrêter l'autre chrono » pendant un allaitement sans sein.
- **Type de repas par défaut** (réglage) : le chrono s'ouvre sur biberon ou allaitement ; modifiable à tout moment dans le chrono. Un repas déjà ouvert mais pas lancé suit le nouveau réglage.
- **Changement de mode** (biberon, allaitement, diversification) : le volume repart à zéro. **Avant le lancement du chrono**, le volume saisi dans chaque mode est gardé en mémoire et revient quand on rebascule ; **une fois le chrono lancé**, cette mémoire est oubliée (rebasculer remet à zéro). Le réglage « type de repas par défaut » appliqué à un repas ouvert mais pas lancé suit la même règle.
- Changer l'unité (ml / oz) convertit le volume saisi dans un chrono repas en cours, y compris celui gardé en mémoire (en onces, arrondi à 0,5 : un aller-retour ml → oz → ml peut donc décaler légèrement la valeur, par exemple 120 → 4 oz → 118 ml).

### Changement de sein pendant l'allaitement
- **Toucher l'autre sein** pendant le chrono commence une nouvelle ligne à partir de maintenant. Avant le lancement (ou tant qu'aucun sein n'est choisi), toucher un sein le choisit seulement.
- **Une ligne par sein**, jamais plus de deux. Revenir sur un sein déjà pris **reprend sa ligne** : elle passe en dernier (c'est la ligne en cours) et continue. Exemple : Gauche 8 min → Droit 6 min → retour à Gauche 5 min donne **Droit 6 min**, puis **Gauche 13 min**.
- **Gros chrono** : tout le temps passé sur le sein en cours (dans l'exemple, il repart de 8:00). **Début** : heure de la première prise de ce sein. **« Allaitement commencé depuis »** : le temps depuis le début de l'allaitement.
- **Heure de départ (+ / −)** : déplace le début du sein en cours (la ligne d'avant s'ajuste, comme pour les positions du dodo).
- **Annuler (↩)** et **10 secondes** : comme pour les positions du dodo. Un changement fait moins de 10 s après le début ou le changement précédent remplace celui-ci. Le bouton ↩ annule le dernier changement.
- **Volume de chaque ligne** : calculé avec la règle ci-dessous, sur **toute la durée de la ligne**. Pour un sein repris, le palier est celui de sa première prise dans cet allaitement. Le volume se met à jour pendant le chrono. « — ml » veut dire que l'écart n'est pas encore connu (aucun allaitement avant sur ce sein : la fenêtre le demandera à l'arrêt).
- **Champ « Volume bu au sein »** : volume du sein en cours. Le changer à la main (champ ou ±20) fige le volume de ce sein. Vider le champ revient au calcul.
- **Fenêtre d'une ligne** (toucher son heure soulignée) :
  - **Heure de départ** (−5 / −1 / +1 / +5 min) ;
  - **Durée** (−5 / −1 / +1 / +5 min), pour les deux lignes. Ligne terminée : la ligne suivante s'ajuste, le total ne change pas. Sein en cours : son heure de début ne bouge pas, il gagne ou perd des minutes (et le total aussi) ; il peut descendre jusqu'à **0 min** : le temps est retiré d'abord depuis le retour sur ce sein, puis de ses prises d'avant (la plus récente d'abord). Exemple : Gauche 8 min → Droit 6 min → retour à Gauche 5 min, la ligne Gauche (13 min) peut descendre à 0 min, Droit ne change pas. Le volume se recalcule s'il n'a pas été tapé à la main ;
  - **Volume** : champ et −20 / +20 (le changer à la main le fige ; vide = calcul) ;
  - **🗑 Supprimer ce sein** (seulement s'il y a deux lignes) : on choisit *À l'autre sein* (son temps passe à l'autre ligne) ou *Retiré du total* (le début de l'allaitement recule d'autant) ;
  - on ne peut pas y changer le sein d'une ligne.
  Le bouton précédent d'Android ferme la fenêtre.
- **Enregistrement** : chaque ligne devient **un allaitement à part** (son sein, son heure de début et de fin, sa durée, son volume). Elles comptent donc pour **deux repas** dans le résumé et les statistiques.
- **Pause** : l'heure réelle de chaque changement est gardée, une pause ne décale donc pas l'heure de début du sein suivant.
- **Passer au biberon** pendant le chrono efface les lignes et les volumes des seins.
- **Reprendre** un de ces allaitements reprend **seulement ce sein** (l'autre reste enregistré à part). Si on reprend alors l'autre sein, c'est une nouvelle ligne, et son écart est compté depuis la ligne enregistrée juste avant (palier « moins de 2h »).

### Quantité par défaut de l'allaitement
- **Quand** : pendant le chrono (volume affiché sur chaque ligne de sein) et à l'enregistrement, si **aucune quantité n'a été tapée à la main** pour ce sein. Une quantité tapée dans le chrono (champ, boutons ±, fenêtre d'une ligne) ou changée dans la fenêtre de modification est toujours gardée.
- **Écart** : temps entre la **fin du dernier allaitement enregistré au même sein** et le **début** de la ligne de ce sein. On ne compte que les **minutes entières** de l'allaitement (3 min 40 s = 3 min).
- **Écart de 5h30 ou plus** : 3 min ou moins → 40 ml ; 4-5 → 60 ; 6-7 → 80 ; 8-9 → 100 ; 10-11 → 120 ; 12-13 → 140 ; 14 min ou plus → 160 ml.
- **Écart de 2h à 5h30** : 3 min ou moins → 20 ml ; 4-5 → 40 ; 6-7 → 60 ; 8-9 → 80 ; 10-11 → 100 ; 12-13 → 120 ; 14 min ou plus → 140 ml ; **16 min ou plus au sein droit seulement → 160 ml** (le sein gauche reste à 140).
- **Écart de moins de 2h** : 5 min ou moins → 20 ml ; 6-7 → 40 ; 8-9 → 60 ; 10-11 → 80 ; 12 min ou plus → 100 ml.
- **Aucun allaitement précédent sur ce sein** : à l'arrêt, après le choix du sein si besoin, une fenêtre demande « Dernier allaitement au sein gauche (ou droit) ? ». S'il y a deux lignes dans ce cas, une fenêtre s'ouvre pour chaque sein concerné, l'une après l'autre.
  - Choix : *Moins de 2h*, *2h à 5h30*, *5h30 ou plus*, ou *Ne rien remplir* (enregistré sans quantité).
  - Le choix est gardé avec l'allaitement.
  - Le bouton précédent d'Android ferme la fenêtre et revient au chrono, qui continue.
- La quantité est toujours enregistrée **en ml**, même si l'appli est réglée en oz. Elle reste modifiable dans la fenêtre de modification.
- **Fenêtre de modification (✎) d'un allaitement** : si le volume n'a **pas été tapé à la main** (il vient de la règle, ou il est vide), il est **recalculé** dès qu'on change la **durée** (champs ou boutons ±), l'**heure de début**, l'**heure de fin** (qui change la durée) ou le **sein**. Le calcul utilise l'écart avec le dernier allaitement enregistré sur ce sein avant la nouvelle heure de début. Le choix fait dans la fenêtre « Dernier allaitement au sein … ? » ne vaut que pour son sein. Si l'écart n'est pas connu, le volume ne change pas. Un volume tapé à la main (champ, ou changement d'unité) n'est **jamais** recalculé.
- **Allaitement repris** : une quantité remplie automatiquement est **recalculée** avec la durée finale. Une quantité tapée à la main est gardée.

### Diversification alimentaire
- 3e mode de repas, après biberon et allaitement, proposé **seulement avant le lancement** d'un chrono repas (une fois un biberon ou un allaitement lancé, il disparaît).
- **Pas de chrono** : l'heure du repas est l'heure où l'on touche **Valider le repas** ; elle se corrige ensuite dans la fenêtre de modification.
- **Aliments** : une ligne par aliment, deux lignes par défaut, bouton « + Ajouter un aliment » pour en ajouter. Chaque ligne a un champ **quantité** libre et facultatif (ex. « 3 c. à soupe »).
- **Propositions** : en tapant, une liste d'au plus 6 aliments s'affiche sous le champ et s'affine à chaque caractère (sans tenir compte des accents ; ceux qui commencent par le texte tapé d'abord). La liste contient environ 200 aliments (légumes, fruits, féculents, légumineuses, viandes, poissons, œufs, laitages, huiles, fruits à coque, herbes et épices), plus les aliments déjà saisis auparavant. Toucher une proposition la reprend et passe au champ quantité.
- **Aucune obligation** : un aliment absent de la liste se saisit librement ; on passe au champ suivant (touche Entrée) ou on valide tel quel. Les lignes vides sont ignorées ; il faut au moins un aliment pour valider.
- **Derniers repas** : les 3 derniers repas **différents** (mêmes aliments dans le même ordre = même repas) sont proposés en tête ; un toucher remplit les lignes (aliments et quantités). Dès qu'un aliment est saisi, ils se replient en une ligne « Derniers repas ▸ » qu'on peut rouvrir.
- **À part** : un repas de diversification n'entre ni dans la barre des repas, ni dans la frise du jour, ni dans le jalon RGO, ni dans les graphiques de repas (il apparaît dans la carte Repas, l'archive et le texte copié). Il ne peut pas être « repris ».
- **Texte copié** : `Diversification · date · heure · aliment (quantité), aliment, …`.
- **Allergènes** : chaque aliment est comparé aux **14 allergènes majeurs** d'après des mots de son nom, sans tenir compte des accents ni des majuscules (« œ » = « oe »), au singulier ou au pluriel. Exemples : gluten = blé, froment, seigle, orge, avoine, épeautre, kamut, pain, pâtes, semoule, boulgour, biscuit, biscotte, couscous, vermicelle, brioche, crêpe, gâteau, farine ; lait = lait, yaourt, fromage, beurre, crème, petit-suisse, emmental, comté, gruyère, parmesan, mozzarella, ricotta, chèvre, brebis, kiri, vache qui rit, feta, camembert, brie, roquefort, mascarpone ; œuf = œuf, omelette, mayonnaise ; poisson = poisson et les noms de poissons courants (saumon, cabillaud, colin, lieu, merlu, sole, truite, thon, sardine, maquereau, dorade, bar, anchois, hareng…) ; fruits à coque = amande, noisette, noix, cajou, pistache, pécan, macadamia ; sésame = sésame, tahini, houmous ; arachide = arachide, cacahuète ; soja = soja, tofu, edamame, tempeh, miso ; crustacés = crevette, crabe, homard, langoustine, écrevisse, gambas ; mollusques = moule, huître, calamar, encornet, seiche, poulpe, saint-jacques, bulot, palourde, escargot ; céleri ; moutarde ; sulfites ; lupin (et les mêmes mots en anglais).
  - **Ne comptent pas** : « lait de coco / d'amande / d'avoine / de riz / de soja / de noisette », « lait maternel », « crème de riz », « crème de marrons », « beurre de cacahuète / d'amande / de cacao » pour le lait (le beurre de cacahuète compte pour l'arachide, le lait d'avoine pour le gluten) ; « noix de coco », « noix de muscade », « noix de Saint-Jacques » pour les fruits à coque ; « blé noir » et les farines de riz, maïs, sarrasin ou pois chiche pour le gluten ; tout aliment « sans gluten » pour le gluten.
  - Un plat préparé (« purée », « soupe », « céréales bébé »…) n'est pas reconnu : seul le nom tapé compte.
- **Pendant la saisie** (écran du repas et fenêtre de modification) : sous chaque aliment reconnu, une étiquette « 🥚 Œuf · allergène » ; « allergène, 1re fois » (en jaune) s'il n'a jamais été donné dans un repas plus ancien. Elle se met à jour à chaque lettre tapée.
- **Badge** sur la ligne du repas (accueil) et dans les archives : « ✨ 1re fois : œuf, lait » pour les allergènes donnés pour la toute première fois dans ce repas (le plus ancien repas qui les contient, accueil et archives confondus).
- **Réaction** (facultatif), seulement dans la **fenêtre de modification** (✎ sur le repas) : Rougeurs, Boutons, Vomi, Diarrhée, Gonflement, Autre ; plusieurs choix possibles ; « Autre » ouvre un petit champ (« Laquelle ? », 100 caractères). Sur la ligne du repas : pastille rouge « ⚠ Réaction : Rougeurs, Autre (toux) » ; dans les archives : « • ⚠ Réaction : … ». Tout décocher retire la réaction. Elle est gardée par le transfert entre téléphones et la sauvegarde ; elle n'apparaît pas dans les textes copiés ni dans l'export Excel.
- Changer de mode (biberon / allaitement / diversification) avant le lancement garde les saisies de chaque mode.

### Couches
- Pipi, Caca ou Pipi + caca est **obligatoire**. La taille et la consistance (seulement avec un caca) se choisissent **avant** de valider ; toucher une seconde fois un choix le retire. Taille et consistance sont facultatives.
- La consistance peut être désactivée (réglage) : les consistances déjà saisies sont conservées.

### Modifier une entrée
- Durée en heures / minutes / secondes avec boutons ±1 et ±5 min.
- Dans les paramètres, un nombre tapé hors des limites (par exemple 999 min) est ignoré ; en quittant le champ, il reprend la dernière valeur valide.
- Réglage **« La durée modifie l'heure de fin »** (actif par défaut). S'il est désactivé, seule la durée change ; si début + durée ne correspondent plus à l'heure de fin, une fenêtre propose *Continuer la modification* ou *Enregistrer tel quel*.
- Le type de sommeil, la taille, la consistance, le sein, le volume, l'unité, le type d'événement de santé et ses détails (vaccin, nom commercial, dose, médicament, quantité, température, taille du vomi) se modifient aussi ; changer le type ne garde que les détails du nouveau type. Pour un allaitement, le volume calculé suit la durée, le début et le sein (voir « Quantité par défaut de l'allaitement »). Pour un dodo (lignes, état Dodo / Endormissement), voir « Dodo et endormissement ».

### Supprimer, archiver
- **« Tout archiver »** et **« Effacer »** (par carte) retirent les entrées **de l'accueil seulement** : elles restent dans les **Archives**, qui alimentent aussi les statistiques et la frise.
- **Glisser une entrée vers la droite** la retire de l'accueil (même règle).
- **La suppression définitive se fait dans les Archives** (bouton ×), entrée par entrée.

### Statistiques
- Les allaitements dont le volume a été saisi comptent dans les volumes ; les autres ne comptent pas en millilitres.
- Les repas de diversification ne figurent pas dans les graphiques de repas.
- Les volumes en onces sont convertis en ml (1 oz = 29,5735 ml).

### Barres « moment idéal » (cadre de l'accueil)
Le curseur suit le **temps écoulé depuis la fin de la dernière ligne 💤 Dodo** (barre dodo ; une ligne Endormissement après elle compte comme du temps éveillé) ou **du dernier repas** (barre repas).
- **Zones** : grise (trop tôt) jusqu'à la durée optimale min, **verte** entre min et max, **orange** entre max et la limite, **rouge** au-delà. La barre se prolonge après la limite d'un quart de la limite (au moins 10 min) pour que la zone rouge reste visible.
- **Textes** : « Pas encore l'heure », « C'est le moment ! », « Il est temps ! », « Limite dépassée ».
- Les valeurs sont corrigées automatiquement pour respecter **min ≤ max ≤ limite** (les chiffres saisis restent tels quels dans les réglages).
- Pendant un chrono dodo (ou repas), la barre correspondante indique « Bébé dort » (ou « Bébé mange ») et le curseur disparaît ; sans entrée, « Aucun dodo / repas enregistré ».
- **Règle de la sieste courte** (barre dodo) : si le **temps total de dodo de la dernière série** (dodos consécutifs, à 5 min ou moins d'écart, lignes 💤 Dodo additionnées) est de **35 minutes ou moins**, **chaque jalon (min, max, limite) est raccourci de 15 minutes** et la note orange « ⚡ Éveil raccourci de 15 min » s'affiche (35 min pile compte, 36 min non). Cette règle s'applique aussi à la frise du jour.
- **Allongement du matin** (barre dodo, réglage, 0 par défaut) : après le dodo de nuit, **chaque jalon (min, max, limite) est allongé** de ces minutes. Le dodo de nuit est reconnu ainsi : le dernier dodo termine une série (dodos et endormissements consécutifs) qui a **commencé après l'heure « Dodo de nuit »** des réglages **ou avant 6h**, et il s'est **fini avant midi**. Aussi appliqué à la première sieste prévue dans la frise. Si le temps total de dodo de cette série est de 35 min ou moins, la règle de la sieste courte s'applique aussi (les deux s'additionnent).
- **Jalon RGO** (réglage, désactivé par défaut) sur la barre des repas : un repère à **50 minutes** après la fin du repas ; avant, la mention « 🧍 Tenir bébé droit », une fois dépassé « ✅ TummyTime OK ». Le délai de 50 min est fixe.
- Chaque barre s'active ou se désactive séparément ; si les deux sont désactivées, le cadre (et l'accès à la frise) disparaît.

### Scénario de la journée (frise)
Ouverte par un toucher sur le cadre des barres. Page défilable de haut en bas, avec une colonne Dodo et une colonne Repas.
- **Réel** : couleurs pleines. Un dodo est dessiné ligne par ligne : les lignes 💤 Dodo en couleur, les lignes 👀 Endormissement **en gris**. **Prévu** : plages grisées, en pointillés, avec la mention « prévu ». Une ligne rouge marque l'heure actuelle (la page s'ouvre centrée dessus). Les entrées réelles ne sont **jamais masquées**.
- **Début de la frise** : la **fin du dodo de nuit** (dernier dodo commencé avant 6h00 aujourd'hui et fini après minuit) ; sans dodo de nuit, la première entrée du jour ; sans entrée, l'heure actuelle. La frise s'arrête une heure après l'heure du dodo de nuit.
- **Routine du soir et dodo de nuit** : affichés en bandes sur toute la largeur ; ils **conditionnent tout le reste** : un dodo ou un repas **prévu** qui chevauche la routine ou le dodo de nuit n'est **pas affiché** (et on ne prévoit rien après).
- **Placement des prévisions** : le prochain dodo (ou repas) est placé au **milieu de la zone verte** après la fin du précédent (jamais avant « maintenant »). Le dodo suivant utilise la règle de la sieste courte si le dodo prévu dure 35 min ou moins.
- **Durée prévue** : moyenne des durées des dodos (temps de dodo seulement) ou des repas des **14 derniers jours** qui ont commencé à **± 1 heure** de l'heure prévue. Sinon, moyenne générale ; sinon 60 min (dodo) ou 20 min (repas). Les nuits (4 h et plus) et les entrées de moins d'une minute ne comptent pas.
- **Repas pendant un dodo** : un repas prévu qui tombe pendant un dodo (réel en cours ou prévu) est **décalé juste après le dodo**.
- **Aucun repas prévu à partir de « Dernier repas hors routine »** (17h00 par défaut) car le repas fait partie de la routine.
- **Dodo ou repas en cours** : affiché en réel jusqu'à maintenant, puis sa fin estimée (durée moyenne) en grisé ; les prévisions suivantes partent de cette fin estimée.
- Les prévisions n'existent que si la barre correspondante est activée dans les réglages.

### Export pour tableur (Excel)
- Troisième choix de « Copier les données ». Il copie les mêmes entrées (celles de l'accueil), dans le même ordre que « Les lire ». Pas de ligne d'en-tête.
- **Ordre de toutes les copies** (« Les lire », Excel) : dodos, endormissements, repas (biberons et allaitements mélangés), diversifications, couches, santé ; chaque groupe du plus ancien au plus récent. « Copier les dodos » donne les dodos puis les endormissements ; « Copier les repas » les repas puis les diversifications.
- **« Copier les dodos », « Copier les repas », « Copier les couches », « Copier la santé »** (en bas d'une carte ouverte) : copient **toutes** les entrées de ce type, celles de l'accueil **et celles des archives** (chaque entrée une seule fois), en texte lisible. « Copier les données », lui, ne copie que les entrées de l'accueil.
- Une ligne par entrée, champs séparés par « ; », **sans unités** : date jour/mois, heures H:MM sur 24 h, durées en minutes entières.
- Un champ vide est gardé pour que les colonnes restent alignées.
- Les décimales prennent une virgule en français (`3,5`). Le volume est copié sans son unité : ml ou oz selon la saisie.
- Les mots suivent la langue de l'appli.
- Un « ; » tapé dans un texte libre est remplacé par une virgule.
- Formats :
  - **Dodo (nouveau format)** : `Dodo 44min;31/12;10:00;11:00;EB10:00;DB10:06;DC10:10;EC10:10;EB10:10;DB10:14;DC10:20`
    - « Dodo » suivi du **temps total de dodo** (lignes D additionnées avec les secondes exactes, puis arrondi à la minute) ; la date ; l'heure de début ; l'heure de fin ;
    - puis une case par ligne : une lettre pour l'état (**E** endormissement, **D** dodo), une lettre pour le type (**C** couché, **P** portage, **S** au sein, **B** bras ; T pour une ancienne Poussette), et l'heure de départ de la ligne, arrondie à la minute.
  - Anciennes entrées (avant ce format), inchangées : `Dodo;15/12;1:20;3:47;147;Au sein (7 mins), Bras (4 mins), Couché (132 mins)` et `Endormissement;15/12;3:47;3:55;8;Bras (5 mins), Couché (3 mins)`.
  - `Allaitement;15/12;21:58;22:11;9;120;droit` (début ; fin ; durée ; volume ; sein)
  - `Biberon;15/12;21:58;22:11;9;120`
  - `Diversification;15/12;13:15;Œuf + riz + patate douce (30 g)` (aliments reliés par « + », quantité entre parenthèses)
  - `Caca;15/12;12:25;Très gros;Liquide;Sang` (taille ; consistance ; anomalie si elle existe), `Pipi + caca;15/12;8:00;Petit;` et `Pipi;15/12;11:00;;` (la première case dit le contenu de la couche)
  - Santé : `Santé;15/12;1:20;Toux` · `Santé;15/12;1:20;Fièvre;38,5` · `Santé;15/12;1:20;Vomi;Gros` · `Santé;15/12;1:20;Vaccin;Pneumocoque;Prevenar 20;Rappel` (vaccin ; nom commercial ; dose) · `Santé;15/12;1:20;Médicament;Doliprane;2,5 ml` (médicament ; quantité) · `Santé;15/12;10:00;Mesure;6,2;62;41` (poids en kg ; taille en cm ; tour de tête en cm). Les cases vides sont gardées.

### Transfert entre téléphones
- Téléphone A : « Copier les données » › « Un autre téléphone », puis envoyer le message (SMS, WhatsApp…). Téléphone B : **Paramètres**, petite **icône d'import** (plateau avec une flèche) en haut à droite, coller **tout** le message (bouton « Coller » ou appui long), puis « Importer ».
- Le message contient une en-tête lisible puis une ligne `LT1:…` : les entrées de l'accueil **seulement** (ni les archives ni les chronos en cours), au format JSON compressé (deflate) puis écrit en lettres et chiffres. `LT0:` = même chose sans compression, pour les navigateurs qui ne savent pas compresser. Taille : environ 80 caractères par entrée.
- Avant d'enregistrer, l'appli affiche un résumé : « N nouvelles entrées, M mises à jour, K déjà présentes ». « Importer » reste grisé s'il n'y a rien de nouveau ou si le code est incomplet.
- Chaque entrée garde son identifiant : réimporter le même message n'ajoute rien, et une entrée modifiée sur l'autre téléphone **remplace** l'ancienne (c'est la version importée qui gagne).
- Une entrée importée va toujours dans les **Archives**. Elle est mise à jour sur l'accueil si elle y est déjà, et ajoutée à l'accueil si elle est nouvelle sur ce téléphone. Une entrée que vous aviez archivée ici est mise à jour dans les Archives mais ne revient pas sur l'accueil.
- Les suppressions ne sont pas transmises. Seuls les champs connus d'une entrée sont repris (le reste est ignoré).
- Les autres copies (une carte) restent en texte lisible seulement.

### Guides
- Chaque guide s'affiche **une seule fois** tout seul (retenu sur le téléphone), même s'il est fermé par **Passer** ou par le bouton précédent. Après la mise à jour v41, tout le monde voit chaque guide une fois.
- Un guide ne s'ouvre pas par-dessus une autre fenêtre (modification, confirmation…) ; il attend qu'elle soit fermée.
- Interrupteur **Guides d'utilisation** (réglages) : activé, chaque guide se relance à la **prochaine ouverture** de son écran, une fois ; le guide des réglages attend qu'on ait quitté puis rouvert les réglages. L'interrupteur **se désactive tout seul** quand tous les guides ont été revus. Le désactiver à la main marque tous les guides comme vus.
- Pendant un guide, l'écran ne s'assombrit pas (ni repas ni dodo) ; l'atténuation reprend 10 s après sa fermeture.
- **À chaque modification de l'appli**, les guides et la fenêtre des règles (textes `GUIDES` et `RULES` dans `app.js`, en français et en anglais) sont mis à jour comme ce README.

### Bouton « précédent » d'Android
- **Pendant un guide**, précédent ferme seulement le guide (il est compté comme vu) ; un second appui revient à la page d'avant. La fenêtre « Toutes les règles » se ferme aussi avec précédent.
- Chaque page (statistiques, archives, réglages, frise, chrono) et chaque fenêtre (couche, santé et ses fenêtres vaccin / médicament / fièvre / vomi, modification, copie, import, confirmations, alertes) ajoute une étape à l'historique : **précédent** ferme d'abord la fenêtre ouverte, puis revient à la page d'avant ; il ne quitte l'appli que depuis l'accueil. Les boutons « ‹ Menu » / « Retour » de l'appli ne laissent pas d'étapes en trop.
- **Vue d'un jour** (Tendances) : précédent revient aux 7 jours, puis à l'accueil.
- **Fenêtre « Reprendre »** : précédent la ferme sans rien reprendre.
- **Fenêtre « Dernier allaitement au sein … ? »** : précédent la ferme et revient au chrono, qui continue.
- **Fenêtre d'une ligne du dodo** (et son choix « Où va son temps ? ») : précédent la ferme et reste sur le chrono.
- **Fenêtre « Sein »** (allaitement, et son choix « Où va le temps passé sur ce sein ? ») : précédent la ferme et reste sur le chrono.
- **Alerte d'écart** ouverte depuis la fenêtre de modification : précédent ferme seulement l'alerte et revient à la modification en cours.
- Après un rechargement automatique de l'appli (mise à jour), un appui supplémentaire peut être nécessaire avant de quitter.

---

## 5. Réglages (valeurs par défaut)

La page des réglages est classée en **8 catégories repliables** (toucher une catégorie la déplie ou la replie ; le nombre à côté donne son nombre de paramètres). Les catégories sont toutes repliées à l'ouverture de l'appli et restent comme on les a laissées tant que l'appli est ouverte.

**Barre de recherche** en haut de la page : en tapant, seuls les paramètres dont le titre, l'explication, un champ ou la catégorie contient le texte restent affichés (accents et majuscules ignorés), et leurs catégories s'ouvrent toutes seules. × efface la recherche ; « Aucun paramètre trouvé. » si rien ne correspond. La recherche est vidée à chaque ouverture des réglages.

Tous les réglages sont **propres à l'enfant affiché**, sauf la langue et les guides.

| Catégorie | Réglage | Défaut | Détail |
|---|---|---|---|
| 👶 Enfant | Profil de l'enfant | — | prénom, date de naissance, sexe ; bouton « Modifier le profil » |
| 👶 Enfant | Enfants | — | liste des enfants (toucher pour afficher) et « + Ajouter un enfant » |
| ⚙️ Général | Langue | English | English / Français (commune à tous les enfants) |
| ⚙️ Général | Unité de volume | ml | ml / oz |
| ⚙️ Général | Guides d'utilisation | Désactivé (chaque guide s'affiche quand même une fois) | activé = relancer chaque guide à la prochaine ouverture de son écran ; lien vers « Toutes les règles » |
| 🌙 Dodo | Compte à rebours avant le dodo | Activé, 15 min | de 1 à 180 min |
| 🌙 Dodo | Temps optimal avant la sieste | Activé : 90 / 120 / 150 min, allongement du matin 0 min | optimale min / optimale max / limite max (1 à 600), allongement du matin (0 à 240) |
| 🍼 Repas | Type de repas par défaut | Biberon | Biberon / Allaitement |
| 🍼 Repas | Temps optimal avant le repas | Activé : 120 / 180 / 210 min | mêmes champs |
| 🍼 Repas | RGO (reflux) | Désactivé | jalon à 50 min sur la barre des repas |
| 🧷 Couches | Consistance des cacas | Activé | liquide / purée / solide (proposée avec Caca ou Pipi + caca) |
| 🌆 Journée | Routine du soir et dodo de nuit | 18h00 / 19h00 / 17h00 | début de la routine / dodo de nuit / dernier repas hors routine |
| 🔔 Rappels | Rappel vitamine D | Désactivé, à partir de 10:00 | heure à partir de laquelle le bandeau s'affiche si aucune vitamine D n'est notée ce jour-là |
| 🔔 Rappels | Rappel paracétamol | Désactivé | heure de la prochaine prise possible, après une prise |
| 🔔 Rappels | Rappel repas ou dodo en retard | Désactivé | quand une barre « moment idéal » passe en zone rouge |
| ✎ Saisie et données | La durée modifie l'heure de fin | Activé | voir « Modifier une entrée » |
| ✎ Saisie et données | Sauvegarde | — | boutons « 💾 Enregistrer une sauvegarde » et « 📂 Restaurer une sauvegarde » (voir « Données et vie privée ») |
| ✎ Saisie et données | Importer des données | — | bouton qui ouvre l'import (même chose que l'icône en haut à droite) |

Les valeurs des barres (90 / 120 / 150, 120 / 180 / 210) et les heures de routine sont **arbitraires** : à régler selon l'âge et le rythme de bébé.

---

## 6. Données et vie privée

- Les données sont dans le **stockage local de l'appli** (clés commençant par `ict_`). Depuis la v45, chaque enfant a ses clés `ict_<id>_…` : `ict_<id>_logs` (accueil), `ict_<id>_archive` (archives), `ict_<id>_timers` (chronos en cours) et ses réglages. Communs : `ict_children` (liste des enfants), `ict_child` (enfant affiché), `ict_lang`, `ict_view`, `ict_guidesSeen`, `ict_guidesAgain`, `ict_profileAsked`. Rien n'est envoyé sur Internet.
- **Pas de synchronisation automatique** entre deux téléphones, pas de sauvegarde automatique. Transfert manuel possible : « Copier les données » › « Un autre téléphone », puis l'icône d'import des Paramètres sur l'autre. Pour sauvegarder : **Réglages › Saisie et données › Sauvegarde** (ci-dessous) ; on peut aussi copier les données puis les coller dans un message ou un document.
- **Sauvegarde en fichier** (Réglages › ✎ Saisie et données › Sauvegarde), **sans rappel automatique** :
  - **💾 Enregistrer une sauvegarde** : un fichier `little-tracker-AAAA-MM-JJ.json` (date du jour) dans le dossier **Téléchargements** du téléphone. Il contient **tout** : tous les enfants (profils, entrées, archives, chronos, réglages), la langue et les guides déjà vus. Message : « Sauvegarde enregistrée : little-tracker-… ». À garder en lieu sûr (ordinateur, cloud).
  - **📂 Restaurer une sauvegarde** : choisir le fichier. Un fichier qui n'est pas une sauvegarde de Little Tracker est refusé (« Ce fichier n'est pas une sauvegarde de Little Tracker »). Sinon une fenêtre affiche la date de la sauvegarde et chaque enfant avec son nombre d'entrées, et prévient que **tout le contenu de l'appli sera remplacé** (conseil : enregistrer d'abord une sauvegarde de l'état actuel). **Tout remplacer** efface tout, écrit la sauvegarde, puis recharge l'appli sur les réglages avec « Sauvegarde restaurée ». Si l'écriture échoue en cours de route, l'état d'avant est remis et le message dit que rien n'a été changé.
- Vider le **cache** ne touche pas aux données ; **effacer les données de l'appli** (ou désinstaller) les supprime.
- Le site GitHub Pages est public (le code), mais il ne contient aucune donnée de bébé.

## 7. Limites connues

- Pas de démarrage ni de sonnerie en arrière-plan (limite des pages web) : voir « Compte à rebours ».
- Pas de synchronisation automatique entre appareils, seulement le transfert manuel par message (synchronisation étudiée : serveur maison, Raspberry Pi, Supabase / Firebase ; non réalisée). Un envoi vers Google Sheets a été discuté mais n'est pas fait.
- Les `aria-label` « Edit » et « Delete » restent en anglais.
- La liste d'aliments proposés existe en français et en anglais ; elle n'est pas modifiable depuis l'appli (les aliments saisis librement sont toutefois repris dans les propositions suivantes).
- Le réglage « type de repas par défaut » ne propose pas la diversification.
- Le mode hors connexion ne peut pas être testé dans le navigateur intégré de développement ; il fonctionne sur le téléphone.
- Un dodo lancé en pause avec une ancienne version reste en pause (il n'y a plus de bouton Reprendre sur le chrono dodo) ; « Arrêter » ou « Réveil » l'enregistrent normalement.
- Dans la fenêtre de modification, on ne peut ni ajouter ni retirer une position, seulement changer son type et ses minutes.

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

Deux dossiers existent sur l'ordinateur : `Baby tracker` (travail) et `Baby tracker - pour GitHub` (copie propre à déposer sur GitHub). Ils doivent rester identiques. Les copies des anciennes versions sont dans `Baby tracker\Versions précédentes\` : `v19 - 2026-12-14` (avant le Transfert Dodo), `v26 - 2026-12-17 (avec transfert)` (dernière version avec le Transfert Dodo) `v27 - 2026-12-17` (avant les positions et l'endormissement), `v33 - 2026-12-29` (avant les modifications du 29/12), `v34 - 2026-12-30` (avant le changement de sein), `v35 - 2026-12-30` (avant le recalcul du volume dans la modification), `v36 - 2026-12-31` (avant la durée du sein en cours) `v37 - 2026-12-31` (avant la durée jusqu'à 0 min) `v38 - 2027-01-01` (avant la page unique Dodo / Endormissement), `v39 - 2027-01-01` (avant la carte Santé), `v40 - 2027-01-01` (avant les guides d'utilisation), `v41 - 2027-01-01` (avant le classement des réglages) `v42 - 2027-01-01` (avant le tri des vaccins par date), `v43 - 2027-01-01` (avant la correction de la hiérarchie du dodo et le plein écran), `v44 - 2027-01-01` (avant les profils et plusieurs enfants), `v45 - 2027-01-01` (avant le carnet de vaccins), `v46 - 2027-01-01` (avant les couches pipi / caca), `v47 - 2027-01-01` (avant la croissance), `v48 - 2027-01-01` (avant la sauvegarde en fichier), `v49 - 2027-01-01` (avant le résumé pour le médecin), `v50 - 2027-01-01` (avant la dernière prise et l'alerte paracétamol), `v51 - 2027-01-01` (avant la copie par type avec les archives), `v52 - 2027-01-01` (avant les allergènes) et `v53 - 2027-01-01` (avant les rappels). Ce dossier ne va pas sur GitHub. Les restes de Netlify ont été déplacés dans `_ancien-netlify`.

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

- **2027-01-01** — **Rappels** : bandeaux en haut de l'accueil (appli ouverte seulement), tous désactivés par défaut, dans la nouvelle catégorie de réglages 🔔 Rappels : vitamine D du jour (heure réglable, bouton « Noter »), prochaine prise possible de paracétamol, repas ou dodo en retard (barre rouge) ; × ferme un rappel jusqu'à ce qu'il change. Guides (accueil, réglages) et règles mis à jour. Version v53 gardée dans « Versions précédentes ».

- **2027-01-01** — **Allergènes** : les aliments des repas de diversification sont rattachés aux 14 allergènes majeurs (d'après leur nom) ; étiquette « allergène, 1re fois » pendant la saisie ; badge « ✨ 1re fois : … » sur le repas (accueil et archives) ; **réaction** facultative dans la fenêtre de modification (rougeurs, boutons, vomi, diarrhée, gonflement, autre) ; page **🥚 Allergènes** depuis les statistiques ; le résumé pour le médecin liste les allergènes donnés pour la 1re fois et les réactions. Guides (diversification, statistiques, nouvelle page) et règles mis à jour. Version v52 gardée dans « Versions précédentes ».

- **2027-01-01** — **Copie par type** : « Copier les dodos », « Copier les repas », « Copier les couches » et « Copier la santé » copient maintenant toutes les entrées du type, archives comprises (sans doublon), et plus seulement celles de l'accueil. Règle ajoutée dans les guides. Version v51 gardée dans « Versions précédentes ».

- **2027-01-01** — **Médicaments** : dernière prise affichée sous le bouton 💊 de la fenêtre Santé et dans la fenêtre Médicament ; **alerte paracétamol** (tous les paracétamols comptés ensemble) si moins de 6 h depuis la dernière prise ou déjà 4 prises en 24 h, avec l'heure de la prochaine prise possible et la source (notice de Doliprane 2,4 % suspension buvable, base de données publique des médicaments) ; « Enregistrer quand même » reste possible. Guide Santé et règles mis à jour. Version v50 gardée dans « Versions précédentes ».

- **2027-01-01** — **Résumé pour le médecin** (bouton dans les statistiques) : sommeil, repas (dont nouveaux aliments), couches (dont anomalies) et santé sur 7, 14 ou 30 jours, en cartes lisibles, avec **Copier le résumé** en texte simple. Nouveau guide « Résumé », guide des statistiques et règles mis à jour. Version v49 gardée dans « Versions précédentes ».

- **2027-01-01** — **Sauvegarde en fichier** (Réglages › Saisie et données › Sauvegarde, sans rappel) : « Enregistrer une sauvegarde » crée `little-tracker-AAAA-MM-JJ.json` dans Téléchargements avec tout le contenu de l'appli (tous les enfants) ; « Restaurer une sauvegarde » montre la date et les enfants du fichier, puis remplace tout après confirmation (retour à l'état d'avant si l'écriture échoue). Guide des réglages et règles mis à jour. Version v48 gardée dans « Versions précédentes ».

- **2027-01-01** — **Croissance** : nouveau bouton **📏 Mesure** dans la fenêtre Santé (poids, taille, tour de tête, au moins un) ; nouvelle page **Croissance** depuis les statistiques avec les **courbes OMS 0-2 ans** (fille ou garçon d'après le profil), dernière mesure et percentile, courbe 3e-97e avec les points de l'enfant, liste de toutes les mesures. Sans date de naissance ou sans sexe : liste seule et bouton pour compléter le profil. Le bouton précédent d'une page ouverte depuis une autre page ramène à celle-ci. Guides (Santé, Statistiques, nouveau guide Croissance) et règles mis à jour. Version v47 gardée dans « Versions précédentes ».

- **2027-01-01** — **Couches** : la carte Caca devient **🧷 Couche** avec le choix obligatoire **Pipi / Caca / Pipi + caca** (taille, consistance et anomalie seulement avec un caca) ; le contenu se change dans la modification. Statistiques : onglet **Couches** avec deux barres par jour (pipis en jaune, cacas en orange) et moyennes séparées ; détail du jour avec pipis et cacas. Copies, Excel, transfert et archives indiquent le contenu. Les anciens cacas restent des cacas. Catégorie des réglages renommée **🧷 Couches**. Guides et règles mis à jour. Version v46 gardée dans « Versions précédentes ».

- **2027-01-01** — **Carnet de vaccins** (bouton 📒 dans la fenêtre Santé) : doses du calendrier 2026 calculées d'après la date de naissance et les vaccins notés, rangées en retard / à faire / bientôt / à venir / fait / plus à faire ; retard à 1 mois après l'âge prévu ; vaccins selon la situation seulement s'ils sont faits. Nouveau guide « Carnet de vaccins », guide Santé et règles mis à jour. Version v45 gardée dans « Versions précédentes ».

- **2027-01-01** — **Profils et plusieurs enfants** : prénom, date de naissance et sexe ; âge affiché sous le titre ; liste des enfants pour changer, modifier ou ajouter ; **tout est propre à chaque enfant** (entrées, archives, chronos, réglages), sauf la langue et les guides. Les données existantes vont au premier enfant, avec une fenêtre de profil à la première ouverture (« Plus tard » possible). Nouvelle catégorie **👶 Enfant** dans les réglages. Guides (accueil, réglages) et règles mis à jour. Version v44 gardée dans « Versions précédentes ».

- **2027-01-01** — Page Dodo : **descendre dans la hiérarchie ne passe plus en Dodo** (seul remonter change l'état, vers Endormissement) ; **chrono un peu plus lumineux** quand l'écran est noir, le reste inchangé ; **plein écran** qui cache la barre du haut et les boutons Android. Guide Dodo et règles mis à jour. Version v43 gardée dans « Versions précédentes ».

- **2027-01-01** — **Vaccins triés par date** selon le calendrier 2026 : groupes Obligatoires et Recommandés gardés, chacun trié par l'âge de la 1re dose ; le Méningocoque C (ancien calendrier) passe tout en bas, à part. Sous chaque vaccin, en petit : un ou deux noms commerciaux et les âges des doses (ex. « Infanrix Hexa, Vaxelis · 2, 4 et 11 mois ») ; ces noms se retrouvent ensuite dans le choix du nom commercial. Guide Santé et règles mis à jour. Version v42 gardée dans « Versions précédentes ».

- **2027-01-01** — **Réglages classés en 6 catégories repliables** (Général, Dodo, Repas, Cacas, Journée, Saisie et données), **barre de recherche** qui filtre les paramètres en tapant, nouvelle carte **Importer des données** dans « Saisie et données ». Le **guide des réglages** présente maintenant chaque paramètre, un par un, avec sa valeur par défaut. Règles des réglages mises à jour. Version v41 gardée dans « Versions précédentes ».

- **2027-01-01** — **Guides d'utilisation animés** pour chaque écran (Accueil, Dodo, Repas biberon / allaitement / diversification, Caca, Santé, Statistiques, Archives, Frise, Réglages), en français et en anglais : écran assombri sauf l'élément expliqué, halo animé, bulle, Suivant / Précédent / Passer, puis rappel des règles du module. Affichés une fois à la première ouverture (tout le monde les voit une fois après cette mise à jour). Bouton **?** dans chaque écran pour les revoir. Réglage **Guides d'utilisation** (relancer les guides à la prochaine ouverture, se désactive seul) avec un lien vers la fenêtre **Toutes les règles de l'application**, triées par catégorie. Version v40 gardée dans « Versions précédentes ».

- **2027-01-01** — La carte **Remarques devient « Santé »** : Régurgitation et Toux (un appui), plus **Vaccin** (liste du calendrier français 2026, obligatoires / recommandés, nom commercial et dose facultatifs), **Médicament** (propositions + champ libre, quantité facultative, 3 derniers proposés), **Fièvre** (température facultative) et **Vomi** (petit, moyen, gros). Pleurs pendant le repas, grimaces, hoquet et réveil en pleurs ne sont plus proposés (les anciennes entrées restent). Nouveau format Excel `Santé;…`. Version v39 gardée dans « Versions précédentes ».

- **2027-01-01** — **Dodo et endormissement sur une seule page** : types toujours visibles (Poussette retirée), interrupteur **💤 Dodo / 👀 Endormissement**, lignes d'événements avec leur état (modifiable dans la fenêtre d'une ligne et dans ✎), **hiérarchie** Au sein > Bras = Portage > Couché (descendre = dodo, remonter = endormissement), boutons **−5 / +5 et −1 / +1 autour de l'heure de départ**, « Dodo total », bouton **Stop** seul (plus de Réveil, Se rendort, Réveil définitif, ni page Endormissement). **Une seule entrée** par chrono ; durée = temps de dodo seulement ; nouveau **format Excel** (`Dodo 44min;31/12;10:00;11:00;EB10:00;DB10:06;…`). Barre dodo : éveil compté depuis la fin de la dernière ligne Dodo ; sieste courte selon le temps de dodo de la série. Frise : lignes Endormissement en gris. **Couleurs ambre / rouge très sombre**, écran noir après 10 s (chrono très pâle) et **premier toucher qui rallume seulement**. Version v38 gardée dans « Versions précédentes ».

- **2026-12-31** — Fenêtre d'une ligne de sein pendant l'allaitement : la **Durée** se change aussi pour le **sein en cours** (son heure de début ne bouge pas ; le volume se recalcule). Version v36 gardée dans « Versions précédentes ».
- **2026-12-31** — La durée du sein en cours peut descendre jusqu'à **0 min** (le temps de ses prises d'avant peut aussi être retiré). Version v37 gardée dans « Versions précédentes ».
- **2026-12-30** — **Fenêtre de modification d'un allaitement** : un volume non tapé à la main est recalculé selon les règles quand on change la durée, le début, la fin ou le sein. Version v35 gardée dans « Versions précédentes ».
- **2026-12-30** — **Changement de sein pendant l'allaitement**, sur le modèle des positions du dodo : une ligne par sein (heure, durée, volume), un sein repris rejoint sa ligne, ↩ et règle des 10 s, fenêtre d'une ligne (heure de départ, durée, volume, supprimer). Chaque sein est enregistré comme un allaitement à part. Le volume calculé s'affiche pendant le chrono. Plus de Timer pour l'allaitement ; le gros chrono suit le sein en cours. Version v34 gardée dans « Versions précédentes ».
- **2026-12-29** — **Reprendre** compté à partir de la vraie heure de fin. Fenêtre **Position** : changer le type et la durée d'une position, la supprimer (son temps va à la position d'avant, à la suivante ou est retiré du total, au choix). Ligne **« Série commencée depuis »** sur les chronos dodo et endormissement. Réglage **Allongement du matin** (barre dodo et frise). Accueil plus compact : plus d'espace vide dans les cartes, les boutons du bas sont visibles sans défiler. Version v33 gardée dans « Versions précédentes ».
- **2026-12-17** — **Quantité par défaut de l'allaitement** : remplie à l'enregistrement selon la durée (minutes entières) et l'écart depuis le dernier allaitement au même sein. Les paliers sont 5h30 ou plus, 2h à 5h30 (160 ml au sein droit dès 16 min) et moins de 2h. Une fenêtre demande l'écart s'il n'y a aucun allaitement précédent sur ce sein. La quantité est recalculée après une reprise, sauf si elle a été tapée à la main.
- **2026-12-17** — **Reprendre** un dodo ou un endormissement ouvre une fenêtre : ajouter ou non le temps écoulé depuis l'arrêt (il va à la dernière position). Les endormissements peuvent maintenant être repris (20 min). Si un autre chrono de sommeil tourne, la fenêtre prévient qu'il sera abandonné.
- **2026-12-17** — Chronos dodo et endormissement : plus de panneau **Timer** ; le gros chrono montre la **position en cours** et son début ; « Dodo commencé depuis » / nouveau « Endormissement commencé depuis » = total des positions. L'**heure de départ** déplace le début de la position en cours ; une **petite fenêtre** (toucher l'heure d'une ligne) déplace celui d'une position précédente ; la position d'avant s'ajuste, jamais sous 0 min. Panneau Heure de départ ajouté à la page Endormissement. **Réveil définitif enregistre** l'endormissement ; **Abandonner** ne l'enregistre pas.
- **2026-12-17** — Bouton **😪 Endormissement** sur le chrono dodo (endormissement sans dodo) ; lien **Abandonner** sur la page Endormissement. Bouton précédent d'Android vérifié partout ; corrigé pour la vue d'un jour des Tendances (revient aux 7 jours) et pour l'alerte d'écart (revient à la modification).
- **2026-12-17** — Correction des positions ramenée de 30 s à **10 s** ; bouton **↩ Annuler le dernier changement**, visible jusqu'au changement suivant.
- **2026-12-17** — **Positions pendant le dodo** : choix du type obligatoire, séquence des positions avec leurs durées (correction rapide, liste des 3 dernières), modifiable dans la fenêtre de modification, exportée (`Au sein (7 mins), Bras (4 mins), …`). **Pause → Réveil** : enregistre le dodo et ouvre la page **Endormissement** (positions, « Se rendort » relance un dodo, « Réveil définitif » abandonne). Nouvel **ordre des copies** (dodos, endormissements, repas, diversifications, cacas, remarques). **Plus de copie automatique** à l'enregistrement d'une entrée. Version v27 gardée dans « Versions précédentes ».
- **2026-12-17** — **Retrait du Transfert Dodo** (réglage, page Transfert, « Couché depuis » / « Dodo cumulés »). Retour à la v19, en gardant :
  - le type de sommeil **Bras** ; les tentatives déjà enregistrées restent des dodos « Bras » normaux ;
  - le **style des boutons** du chrono dodo (fond sombre, contour et texte adoucis) ;
  - le bouton **Valider le repas** sous « Noter une remarque » en diversification ;
  - l'**atténuation après 10 s** (repas et compte à rebours) ;
  - l'**export pour tableur (Excel)**.

  La version avec transfert est gardée dans « Versions précédentes » (v26).
- 2026-12-14 → 2026-12-15 — *(versions v20 à v26, retirées)* : Transfert Dodo, puis ajustements.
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
