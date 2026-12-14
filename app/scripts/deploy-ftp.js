// Test deploy of the app: raise the build number, build a test build, upload it to studio.mory-soft.com/rungly/dev/.
// Assets first, then index.html, then sw.js, so a half-finished deploy never serves a page whose files are missing
// and a service worker never installs before the page it caches. Files the
// new build no longer has are removed, except the API (api/, its own deploy) and .htaccess.
// Credentials in the repo root's .env (FTP_HOST, FTP_USER, FTP_PASSWORD, FTP_REMOTE_DIR); never printed.
import { Client } from 'basic-ftp';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';

dotenv.config({ path: '../.env', quiet: true });
const { FTP_HOST: host, FTP_USER: user, FTP_PASSWORD: password, FTP_REMOTE_DIR: remoteDir } = process.env;
if (!host || !user || !password || !remoteDir) {
  console.error('Missing FTP_HOST, FTP_USER, FTP_PASSWORD or FTP_REMOTE_DIR in ../.env');
  process.exit(1);
}

// Version: major.minor.build, build +1 per test deploy, rolls to the next minor after 999 (studio identity.md).
const pkgText = fs.readFileSync('package.json', 'utf8');
const pkg = JSON.parse(pkgText);
const [major, minor, build] = pkg.version.split('.').map(Number);
const version = build + 1 > 999 ? `${major}.${minor + 1}.0` : `${major}.${minor}.${build + 1}`;
fs.writeFileSync('package.json', pkgText.replace(`"version": "${pkg.version}"`, `"version": "${version}"`));
console.log(`Building ${version} (test)`);
const ok = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit'], { stdio: 'inherit' }).status === 0
  && spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit', env: { ...process.env, RUNGLY_TEST: '1' } }).status === 0;
if (!ok) {
  fs.writeFileSync('package.json', pkgText);
  console.error('Build failed; not deployed.');
  process.exit(1);
}
fs.writeFileSync('dist/version.json', JSON.stringify({ version }) + '\n');

const local = (dir, prefix = '') => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? local(path.join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`]);
const last = (f) => (f === 'sw.js' ? 3 : f === 'index.html' ? 2 : f === 'version.json' ? 1 : 0);
const files = local('dist').sort((a, b) => last(a) - last(b) || a.localeCompare(b));
const keep = (f) => f.startsWith('api/') || f.endsWith('.htaccess');

const client = new Client(30000);
try {
  await client.access({ host, user, password, secure: false });
  // The game's own folder on the studio site gets a 403 placeholder so it never lists its files.
  const parent = path.posix.dirname(remoteDir);
  await client.ensureDir(parent);
  const hasIndex = (await client.list()).some((f) => f.name === 'index.php' || f.name === 'index.html');
  if (!hasIndex) await client.uploadFrom(Readable.from(['<?php http_response_code(403);\n']), 'index.php');

  const remote = [];
  const walk = async (dir) => {
    for (const f of await client.list(dir)) {
      const p = dir ? `${dir}/${f.name}` : f.name;
      if (keep(p + (f.isDirectory ? '/' : ''))) continue;
      if (f.isDirectory) await walk(p);
      else remote.push(p);
    }
  };
  await client.ensureDir(remoteDir);
  await walk('');
  for (const f of files) {
    await client.ensureDir(path.posix.join(remoteDir, path.posix.dirname(f)));
    await client.uploadFrom(path.join('dist', f), path.posix.join(remoteDir, f));
    console.log(`  up ${f}`);
  }
  for (const f of remote) {
    if (!files.includes(f) && !keep(f)) {
      await client.remove(path.posix.join(remoteDir, f));
      console.log(`  rm ${f}`);
    }
  }
  console.log(`Deployed ${version} to https://studio.mory-soft.com/rungly/dev/`);
} catch (err) {
  console.error(`Deploy failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  client.close();
}