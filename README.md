# Plume et Plume et Colegram

**Un blog littéraire pour lire à son rythme et permettre à L . Yann de publier ses écrits en toute autonomie.**

**Site en ligne : [plumetcolegram.com](https://plumetcolegram.com/)**

Conception et réalisation par [Estelle Pratlong](https://dev.estelle-pratlong.fr/).

> Ce dépôt présente une version portfolio du site. Les publications et les coordonnées de contact restent privées. Une configuration d’exemple accompagne le code.

## Le projet

L . Yann souhaitait partager ses textes sur un site personnel et gérer ses publications sans intervenir dans le code. Le blog propose une navigation par format, avec une attention particulière au confort de lecture sur téléphone et tablette, notamment pour les personnes qui ont du mal à lire les petits caractères. L’accueil présente les rubriques et le parcours de L . Yann, sans photographie personnelle.

## Du côté des lecteurs

- **Micro-fictions, nouvelles et romans.** Les micro-fictions partent de contraintes d’écriture que le lecteur peut reprendre pour proposer son propre texte. La rubrique Nouvelles met en avant les trois plus récentes et la rubrique Romans présente le roman en cours. La page « Lire ou relire » rassemble les lectures archivées.
- **De moi en mois.** Une nouvelle page remplace automatiquement la précédente au début du mois prévu. En décembre, elle présente le calendrier de l’Avent. Les histoires se dévoilent à leur date et une invitation permet aux lecteurs de soumettre leur propre histoire de Noël.
- **Lecture personnalisable.** Deux petites loupes permettent de réduire ou d’agrandir le texte. Le navigateur mémorise la taille choisie pour les lectures suivantes.
- **Échanges avec L . Yann.** Le formulaire envoie les messages depuis le blog et adresse un accusé de réception au lecteur. Pour une proposition de texte, l’autorisation cochée accompagne le texte transmis. La proposition d’histoire de Noël passe par le bouton du calendrier.

## Du côté de L . Yann

L’espace privé rassemble les brouillons, les textes programmés et les publications. L . Yann peut coller son texte ou déposer un document Word, relire l’aperçu, ajouter une illustration et choisir la date de publication. L’import reprend les mises en forme courantes et peut extraire une image intégrée selon la structure du document.

La page mensuelle possède aussi une présentation personnalisable sur l’accueil. Les champs de rédaction de toutes les rubriques utilisent l’éditeur visuel Jodit : mise en forme, annuler/rétablir et insertion d’images par bouton ou glisser-déposer, avec un texte alternatif obligatoire. Une aide courte et des astuces dépliables accompagnent les champs.

Le calendrier dispose de son propre espace de gestion. Il permet de préparer les histoires par jour et par édition, y compris pour l’année suivante. Les brouillons et les textes dont la date d’ouverture est à venir restent accessibles en aperçu dans l’espace privé.

## Conception et réalisation

Le projet associe une identité visuelle printanière, une organisation éditoriale par formats et des outils de publication conçus autour des habitudes d’écriture de L . Yann. Il est développé en **PHP, HTML, CSS et JavaScript**, sans framework ni étape de compilation. Le serveur gère l’accès à l’administration et les dates d’ouverture des textes.

Les ressources fixes sont séparées des textes et images ajoutés dans l’administration, afin de préserver les publications lors des mises à jour du site.

## Droits et licence

Ce dépôt présente le projet et le travail réalisé. **Merci de ne pas copier ni redistribuer le code, les textes, les photographies ou la maquette sans l’accord des titulaires des droits.** Voir le fichier [LICENSE](LICENSE). Les polices libres intégrées au site conservent les licences fournies dans leurs dossiers. L’éditeur Jodit est utilisé sous licence MIT, incluse avec la bibliothèque.
