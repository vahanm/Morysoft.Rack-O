// Deploys the game API (server/api/) next to the test build: studio.mory-soft.com/rungly/dev/api/.
//   node scripts/deploy-api.js test
// The config is server/api/private/config.test.php (never committed), uploaded as private/config.php; the Firebase
// admin key (repo root, rack-o-firebase-adminsdk-*.json, never committed) as private/service-account.json.
// private/ answers 403 (its .htaccess). Endpoints go last, after the code they include. Production: not here.
import { Client } from 'basic-ftp';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

if (process.argv[2] !== 'test') {
  console.error('Usage: node scripts/deploy-api.js test (production is deployed by the user)');
  process.exit(1);
}
dotenv.config({ path: '../.env', quiet: true });
const { FTP_HOST: host, FTP_USER: user, FTP_PASSWORD: password, FTP_REMOTE_DIR: remoteDir } = process.env;
if (!host || !user || !password || !remoteDir) {
  console.error('Missing FTP_HOST, FTP_USER, FTP_PASSWORD or FTP_REMOTE_DIR in ../.env');
  process.exit(1);
}
const apiDir = path.join('..', 'server', 'api');
const configFile = path.join(apiDir, 'private', 'config.test.php');
const config = fs.existsSync(configFile) ? fs.readFileSync(configFile, 'utf8') : '';
if (!config.includes("'environment' => 'test'")) {
  console.error('server/api/private/config.test.php is missing or does not say \'environment\' => \'test\'.');
  process.exit(1);
}
if (/'password' => ''/.test(config)) {
  console.error('Fill in the database password in server/api/private/config.test.php first.');
  process.exit(1);
}
const key = fs.readdirSync('..').find((f) => /^rack-o-firebase-adminsdk-.*\.json$/.test(f));
if (!key) {
  console.error('The Firebase admin key (rack-o-firebase-adminsdk-*.json) is not in the repo root.');
  process.exit(1);
}

const local = (dir, prefix = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? local(path.join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`]);
const skip = (f) => /^private\/(config.*\.php|cache\/|service-account.*\.json|.*adminsdk.*\.json)/.test(f);
const files = local(apiDir).filter((f) => !skip(f)).map((f) => [path.join(apiDir, f), f]);
files.push([configFile, 'private/config.php'], [path.join('..', key), 'private/service-account.json']);
const entry = ([, f]) => /^v1\/[a-z-]+\.php$/.test(f);
const ordered = [...files.filter((f) => !entry(f)), ...files.filter(entry)];

const client = new Client(30000);
try {
  await client.access({ host, user, password, secure: false });
  for (const [from, to] of ordered) {
    const remote = path.posix.join(remoteDir, 'api', to);
    await client.ensureDir(path.posix.dirname(remote));
    await client.cd('/');
    await client.uploadFrom(from, remote);
    console.log(`  up api/${to}`);
  }
  console.log(`Deployed the test API (${ordered.length} files): https://studio.mory-soft.com/rungly/dev/api/v1/`);
} catch (err) {
  console.error(`Deploy failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  client.close();
}