# Labo Masse & Volume

Application pédagogique interactive permettant de mesurer le volume et la masse de différents liquides (eau, huile, éthanol, eau salée, glycérine, sirop) à l'aide d'une balance numérique tarable et d'une éprouvette graduée.

## Fonctionnalités

- **Protocole expérimental guidé en 5 étapes** : allumer la balance, placer l'éprouvette, tarer à `0,0 g`, verser le liquide et relever la masse.
- **Paillasse interactive** : lecture du ménisque avec loupe optique, versement continu (« Maintenir pour verser »), paliers rapides (`10 mL`, `50 mL`, `+1/+5/+10 mL`) et mode plein écran.
- **Feuille de travail intégrée** : tableaux de mesures **Eau** et **Huile** avec vérification automatique, détection d'oubli de tare et journal des expériences.
- **Infobulles pédagogiques** sur l'ensemble des instruments et commandes.

## Déploiement sur La Forge (`forge.apps.education.fr`)

Le dépôt est configuré pour être publié automatiquement via **GitLab Pages** grâce au fichier `.gitlab-ci.yml` et au chemin relatif `base: './'` dans `vite.config.ts` :

1. Créez un nouveau projet sur [La Forge des communs numériques éducatifs](https://forge.apps.education.fr/).
2. Envoyez les fichiers du projet sur la branche `main` (ou `master`).
3. Dans GitLab, le pipeline `pages` s'exécute automatiquement et publie l'application à l'adresse :
   `https://<votre-identifiant>.forge.apps.education.fr/<nom-du-projet>/`
4. Vérifiez dans **Déploiement > Pages** que l'option d'accès public (ou restreint selon votre besoin) est activée.

## Développement local

```bash
npm install
npm run dev
```

Pour générer la version de production dans `dist/` :

```bash
npm run build
```

## Licence

Ce projet est distribué sous licence libre MIT (voir le fichier `LICENSE`).
