const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const turboVersion = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'))
  .packages['node_modules/turbo'].version;

const write = (dir, file, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};

const workspace = (dir) => {
  write(
    dir,
    'package.json',
    JSON.stringify({
      name: 'root',
      private: true,
      packageManager: 'npm@10.9.9',
      workspaces: ['apps/*', 'packages/*'],
    }),
  );
  write(
    dir,
    'apps/web/package.json',
    JSON.stringify({ name: 'web', dependencies: { '@test/theme': '*' } }),
  );
  write(dir, 'apps/mobile/package.json', JSON.stringify({ name: 'mobile' }));
  write(dir, 'packages/theme/package.json', JSON.stringify({ name: '@test/theme' }));
  write(dir, 'turbo.json', JSON.stringify({ tasks: {} }));
  write(
    dir,
    'package-lock.json',
    JSON.stringify({
      lockfileVersion: 3,
      packages: { 'node_modules/turbo': { version: turboVersion } },
    }),
  );
  write(dir, '.gitignore', 'node_modules\n');
  fs.mkdirSync(path.join(dir, 'node_modules/.bin'), { recursive: true });
  fs.symlinkSync(path.join(root, 'node_modules/turbo'), path.join(dir, 'node_modules/turbo'));
  fs.symlinkSync(
    path.join(root, 'node_modules/.bin/turbo'),
    path.join(dir, 'node_modules/.bin/turbo'),
  );
};

module.exports = { workspace, write };
