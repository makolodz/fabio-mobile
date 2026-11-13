# Fabio — appli mobile (makers)

Appli Expo des makers : machines en direct, réservation, suivi d'impression, lancer à distance (imprimante 3D), règles dictées. Elle parle uniquement à l'API du back-office (`../backoffice`) ; aucune clé Claude ni secret ici, et elle ne commande jamais le matériel directement.

## Brancher l'appli sur le back-office

1. Démarrer le back-office (voir `../backoffice/README.md`) : PostgreSQL (Docker) puis `pnpm dev` sur le port 3000.
2. Copier `.env.example` en `.env` et régler `EXPO_PUBLIC_API_URL` :
   - navigateur sur le PC : `http://localhost:3000`
   - **téléphone réel (Expo Go) : l'IP LAN du PC**, par exemple `http://192.168.1.20:3000` (localhost désignerait le téléphone). PC et téléphone sur le même réseau.
   - émulateur Android : `http://10.0.2.2:3000`
3. `eval "$(fnm env --shell bash)" && fnm use 22.23.4`, puis `npx expo start`.

Limites connues : le back-office n'envoie pas d'en-têtes CORS, donc la version **web** de l'appli ne peut pas l'appeler depuis un autre port (le téléphone n'est pas concerné). Les règles dictées exigent `ANTHROPIC_API_KEY` côté back-office ; sans elle l'écran affiche « L'IA n'est pas disponible ».

---

# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
