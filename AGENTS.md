# Appli mobile : guide pour agent IA

> Contexte commun aux quatre dépôts Fabio, invariants de sécurité et conventions : [PROJET.md](https://github.com/makolodz/fabio-backoffice/blob/main/docs/PROJET.md). Organisation du travail : [TRAVAIL.md](https://github.com/makolodz/fabio-backoffice/blob/main/docs/TRAVAIL.md). Lis-les d'abord ; ce fichier ne couvre que ce dépôt.

## Ce dépôt

Appli Expo (SDK 58, Expo Router) des makers et du fabmanager : état des machines en direct, réservation (une machine ou « une unité libre » d'un modèle), historique, règles et rappels, matières premières, commande des prises pour le fabmanager. Package Android `fr.maxiko.fabio`, projet EAS `@maxiko/fabio`.

## Commandes

```bash
pnpm install
cp .env.example .env            # EXPO_PUBLIC_API_URL : URL du back-office (variable PUBLIQUE, aucun secret)
npx expo start                  # serveur de dev
npx tsc --noEmit && npx expo lint     # à faire passer avant de dire « fini »
eas build -p android --profile preview    # APK de test (l'étudiant se connecte à EAS, jamais l'agent)
```

`EXPO_PUBLIC_API_URL` : `http://10.0.2.2:3000` depuis l'émulateur Android, l'IP du PC depuis un téléphone, `https://fabioffice.maxiko.fr` pour la prod. Les notifications push exigent un build natif avec Firebase : elles ne marchent pas dans Expo Go. `google-services.json` n'est **pas** versionné : en local, le déposer à la racine ; sur EAS, il vient de la variable d'environnement de type fichier `GOOGLE_SERVICES_JSON` (voir `app.config.js`).

## Carte du code

| Chemin | Contenu |
|---|---|
| `src/app/(tabs)/` | Onglets du bas : Machines (`index`), Réservations, Règles, Matières |
| `src/app/machine/[id].tsx` | Détail d'une machine : état, prise, historique |
| `src/app/login.tsx`, `src/session/` | Connexion, jeton stocké de façon sécurisée, contexte de session |
| `src/api/` | Un fichier par ressource ; `client.ts` ajoute le jeton, `sse.ts` écoute `/api/stream`, `types.ts` décrit les réponses |
| `src/hooks/use-machines.ts`, `src/components/live-sync.tsx` | Données de machines et mise à jour en direct |
| `src/components/` | Kit visuel (cartes, `group-card`, `machine-card`, animations) : le réutiliser avant d'en créer un |
| `src/constants/theme.ts` | Couleurs et styles du design (bordures épaisses, ombres décalées) |
| `src/notifications/` | Notification locale (rappel de réservation 15 min avant) et enregistrement du push |

## Règles propres à ce dépôt

- **Aucun secret dans l'appli** : la clé IA, le jeton du worker et la clé Firebase de compte de service n'ont rien à faire ici. Tout ce qui est `EXPO_PUBLIC_*` est lisible par n'importe qui.
- L'appli ne parle qu'à l'API du back-office. Les droits (maker / fabmanager) sont contrôlés côté serveur ; masquer un bouton dans l'appli ne suffit pas.
- Afficher l'**état réel** d'une prise (retour du terminal), pas l'état demandé. Une prise sans réponse est « inconnue », pas « éteinte ».
- Toute donnée simulée doit rester marquée « simulée ».
- Respecter le design existant (palette, bordures, composants) ; textes en français.
- Si le package Android change, il faut regénérer `google-services.json` côté Firebase et désinstaller l'ancienne appli.

---

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
