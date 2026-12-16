#!/usr/bin/env node

import path from 'node:path';
import url from 'node:url';

import { parseArgs } from 'node:util';

import fs from 'fs-extra';
import prompts from 'prompts';

import manifest from './package.json' with { type: 'json' };
const { dependencies, features } = manifest.where;

const main = async () => {

  // args
  const { values, positionals } = parseArgs({

    options: {
      'module': { short: 'm', type: 'boolean', },
    },

    allowNegative: true,
    allowPositionals: true,

  });

  const { module } = values,
        [name] = positionals;

  // prompt
  const result = await prompts([{
    // name
    type   : name ? null : 'text',
    name   : 'name',
    message: ':Please enter the where-socket name:',
    initial: 'where-socket'
  }, {
    // module
    type   : module !== undefined ? null : 'confirm',
    name   : 'module',
    message: 'Would you like to add where-socket-app-general?:'
  }]);

  const packageName = name ?? result.name;

  const srcDir = path.resolve(import.meta.dirname, 'templates'),
        destDir = path.resolve(process.cwd(), packageName);

  const featureFiles = Object.values(features).flatMap(v => v.files ?? []);

  fs.copySync(srcDir, destDir, {
    filter: (v1) => !featureFiles.some((v2) => v1.includes(v2)),
  });

  const renameFiles = { gitignore: '.gitignore' };

  Object.entries(renameFiles).forEach(([k, v]) => (
    fs.moveSync(path.resolve(destDir, k), path.resolve(destDir, v))
  ));

  featureFiles.forEach(v => fs.writeFileSync(path.resolve(destDir, v), ''));

  const selected = Object.entries(features).filter(([k]) => values[k] ?? result[k]).map(([, v]) => v);

  const packageJsonPath = path.resolve(destDir, 'package.json'),
        packageJson = JSON.parse(fs.readFileSync(packageJsonPath));

  const packageDependencies = selected.reduce((a, v) => ({
    ...a,
    ...v.dependencies,
  }), { ...packageJson.dependencies, ...dependencies });

  selected
    .flatMap(v => v.files ?? [])
    .forEach(v => fs.copySync(path.resolve(srcDir, v), path.resolve(destDir, v)));

  fs.writeFileSync(
    packageJsonPath,
    JSON.stringify({ ...packageJson, name: packageName, dependencies: packageDependencies }, null, 2)
  );

  console.log(`
  cd ${packageName}
  npm install
  # Before starting, install the required where-socket-app modules and edit config/socket-app.yaml.
  npm start`);

};

main();
