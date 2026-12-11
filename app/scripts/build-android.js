// Builds the Android app from your own Expo account:
//
//   node scripts/build-android.js
//
// If your login has more than one Expo account, it asks which one to use. Name it to skip that:
//
//   node scripts/build-android.js your-account-name
//
// app.json points at the Expo project the iPhone builds come from, which only its owner can use.
// This unhooks that for the length of one build, links the app to a project in whichever account
// you're signed in to (creating it the first time), starts the build, and puts app.json back.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const app = path.join(__dirname, '..');
const config = path.join(app, 'app.json');
const original = fs.readFileSync(config, 'utf8');
const account = process.argv[2];

function eas(...args) {
  console.log(`\n> eas ${args.join(' ')}`);
  const run = spawnSync('eas', args, { cwd: app, stdio: 'inherit', shell: true });
  if (run.status !== 0) throw new Error(`"eas ${args[0]}" didn't finish. The message above says why.`);
}

// So that pressing Ctrl+C still reaches the part that puts app.json back.
process.on('SIGINT', () => {});

try {
  const json = JSON.parse(original);
  delete json.expo.owner;
  delete json.expo.extra.eas;
  fs.writeFileSync(config, JSON.stringify(json, null, 2) + '\n');
  eas('init', '--force', ...(account ? ['--account', account] : []));
  eas('build', '--platform', 'android', '--profile', 'preview');
} catch (e) {
  console.error(`\n${e.message}`);
  process.exitCode = 1;
} finally {
  fs.writeFileSync(config, original);
  console.log('\napp.json is back to how it was.');
}
