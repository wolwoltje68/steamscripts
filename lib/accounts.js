// Laadt per account de maFile (2FA-secrets) en het wachtwoord uit de datamap.
const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('./config');

// Zoekt <steamid><ext> in de datamap voor een lijstje mogelijke extensies.
function findFile(steamId, extensions) {
  for (const ext of extensions) {
    const file = path.join(DATA_DIR, steamId + ext);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

// Leest de maFile (JSON van Steam Desktop Authenticator).
function loadMaFile(steamId) {
  const file = findFile(steamId, ['.maFile', '.mafile', '.maFile.json', '.json']);
  if (!file) {
    throw new Error(`geen maFile gevonden voor ${steamId} in ${DATA_DIR}`);
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!data.account_name || !data.shared_secret || !data.identity_secret) {
    throw new Error(
      `maFile voor ${steamId} mist account_name / shared_secret / identity_secret`
    );
  }
  return data;
}

// Leest het wachtwoord (ww-bestand met alleen het wachtwoord).
function loadPassword(steamId) {
  const file = findFile(steamId, ['.ww', '.txt', '.pass', '.password']);
  if (!file) {
    throw new Error(`geen ww-bestand (wachtwoord) gevonden voor ${steamId} in ${DATA_DIR}`);
  }
  const pw = fs.readFileSync(file, 'utf8').trim();
  if (!pw) {
    throw new Error(`wachtwoordbestand voor ${steamId} is leeg`);
  }
  return pw;
}

module.exports = { findFile, loadMaFile, loadPassword };
