# Fabio : appli mobile

Appli Android (Expo, React Native) des makers d'un fablab : voir en direct si une machine est libre, réserver un créneau, être prévenu. Le fabmanager s'en sert aussi pour piloter les prises.

## Le projet Fabio

Fabio est le compagnon d'un fablab. Des capteurs Zigbee (prises qui mesurent la puissance, radar de présence, qualité de l'air, température) remontent leurs mesures à un Raspberry Pi, qui les transmet à une API. Les makers suivent l'atelier depuis leur téléphone, et le fabmanager le pilote depuis un back-office web.

SAÉ « IoT connecté » du BUT MMI 3 (IUT Clermont Auvergne), réalisée **en solo en trois semaines**.

| Dépôt | Rôle | Stack |
|---|---|---|
| [fabio-backoffice](https://github.com/makolodz/fabio-backoffice) | API, écrans du fabmanager, base de données, IA, notifications push | Next.js, Prisma, PostgreSQL |
| **fabio-mobile** (ici) | Appli des makers et du fabmanager | Expo, React Native, Expo Router |
| [fabio-worker](https://github.com/makolodz/fabio-worker) | Terminal IoT sur le Raspberry Pi : capteurs, règles de sécurité, ordres | Node.js, TypeScript, MQTT |
| [landing](https://github.com/makolodz/landing) | Site vitrine, en ligne sur [fabio.maxiko.fr](https://fabio.maxiko.fr) | Astro, Three.js |

## Ce que fait l'appli

- **Machines en direct** : libre, en marche, en panne ou « inconnu » quand un capteur ne répond plus. Les machines identiques sont regroupées par modèle.
- **Détail d'une machine** : état réel de sa prise, historique des capteurs sur 24 h ou 7 jours.
- **Réservations** : réserver une machine précise ou « une unité libre » d'un modèle. Les chevauchements sont refusés par la base de données, pas seulement par l'appli.
- **Règles dictées** : le maker écrit une phrase (« préviens-moi quand la laser est libre »), l'IA du back-office la transforme en règle, que le maker relit avant de l'activer. Une règle ne fait que **notifier** : l'IA ne commande jamais une machine.
- **Notifications** : push (Expo Push, Firebase) et rappel local 15 minutes avant une réservation.
- **Matières premières** : inventaire du fablab, tenu à jour par le fabmanager.
- **Pour le fabmanager** : allumer ou éteindre une prise. L'appli affiche l'état renvoyé par la prise, pas l'état demandé.

## Choix techniques

- **Temps réel** : client SSE écrit à la main (React Native n'a pas d'`EventSource`), avec reconnexion progressive et jeton dans l'en-tête. Les événements mettent à jour le cache TanStack Query.
- **Session** : jeton opaque stocké dans `expo-secure-store` (trousseau du système), envoyé en `Authorization: Bearer`.
- **Aucun secret dans l'appli** : elle ne parle qu'à l'API du back-office, qui vérifie les droits de chaque appel. Masquer un bouton côté appli n'est jamais la seule protection.
- **Données simulées signalées** : tant que le matériel n'est pas branché, tout ce qui vient de l'émulateur est marqué « simulé » à l'écran.

## Lancer en local

Prérequis : Node 22, pnpm, et le [back-office](https://github.com/makolodz/fabio-backoffice) démarré sur le port 3000.

```bash
pnpm install
cp .env.example .env
npx expo start
```

Dans `.env`, `EXPO_PUBLIC_API_URL` pointe vers le back-office :

| Où tourne l'appli | Valeur |
|---|---|
| Navigateur sur le PC | `http://localhost:3000` |
| Téléphone réel (Expo Go), sur le même réseau | `http://<IP du PC sur le réseau local>:3000` |
| Émulateur Android | `http://10.0.2.2:3000` |

Les notifications push demandent un build natif avec Firebase : elles ne marchent pas dans Expo Go. Le fichier `google-services.json` n'est pas versionné. En local, récupère-le dans la console Firebase et dépose-le à la racine. Sur EAS, il vient de la variable d'environnement `GOOGLE_SERVICES_JSON` (voir [`app.config.js`](app.config.js)) :

```bash
eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json
eas build -p android --profile preview    # APK de test
```

## Qualité

La CI GitHub Actions vérifie chaque push et chaque pull request : typage (`tsc --noEmit`), lint (`expo lint`) et recherche de secrets sur tout l'historique (gitleaks).
