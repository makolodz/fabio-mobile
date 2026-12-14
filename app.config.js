// La configuration Firebase de l'appli Android (google-services.json) n'est pas versionnée.
// En local : déposer le fichier à la racine du projet.
// Sur EAS : variable d'environnement de type fichier GOOGLE_SERVICES_JSON
//   eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json
const fs = require('node:fs');
const path = require('node:path');

const localFile = path.join(__dirname, 'google-services.json');
const googleServicesFile =
  process.env.GOOGLE_SERVICES_JSON ?? (fs.existsSync(localFile) ? './google-services.json' : undefined);

module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    ...(googleServicesFile ? { googleServicesFile } : {}),
  },
});
