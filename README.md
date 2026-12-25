# Clap

Un carnet de cinéma familial en français. Recherchez un film, notez-le sur 10, écrivez un avis et retrouvez votre top 3, vos recommandations et votre liste à voir.

## Démarrer

Avec Node.js 24, depuis le dossier du projet, lancez `npm start`. Aucune dépendance externe à installer pour le serveur. Ouvrez le lien complet affiché dans le terminal, avec 127.0.0.1 sur le PC ou son adresse Wi-Fi sur un téléphone connecté au même réseau. Le PC doit rester allumé et le serveur actif. Une fois le lien ouvert, le navigateur mémorise la clé. Vous pouvez ajouter un raccourci à votre écran d’accueil.

## Confidentialité

Utilisez uniquement un réseau domestique de confiance. Le serveur écoute par défaut sur toutes les interfaces en HTTP, port 5180. Ne l’exposez pas à Internet. Pour limiter au PC, définissez HOST=127.0.0.1. Gardez les liens privés. Chaque personne ayant la clé peut consulter et modifier tous les profils. Les profils séparent les listes sans mot de passe.

Les données et la clé sont dans data/clap.db, ignoré par Git. Arrêtez le serveur avant de copier ce fichier pour une sauvegarde. Les recherches et fiches passent par Cinemeta, les images sont chargées depuis MetaHub. Une connexion Internet est nécessaire pour ces services tiers. Certains titres et résumés sont en anglais. Le dépôt ne contient aucune affiche.

## Tests

Avec Google Chrome installé, exécutez `npm ci` puis `npm test`. Le test Playwright utilise une base temporaire et le port 5198. Il vérifie la création du profil, la persistance de la note, la largeur mobile et une recherche en ligne.
