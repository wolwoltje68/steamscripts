// Verzorgt het inloggen op Steam en het hergebruiken van sessies.
const SteamCommunity = require('steamcommunity');
const SteamTotp = require('steam-totp');
const { loadMaFile, loadPassword } = require('./accounts');
const { log } = require('./log');

// Tijdsverschil met de Steam-servers (voor geldige 2FA-codes en keys).
let timeOffset = 0;

// Ingelogde sessies per account, zodat we niet elke keer opnieuw inloggen.
const sessions = new Map(); // steamId -> { community, identitySecret, accountName }

// Synchroniseert de klok met Steam.
function syncTime() {
  return new Promise((resolve) => {
    SteamTotp.getTimeOffset((err, offset) => {
      if (!err && typeof offset === 'number') timeOffset = offset;
      resolve();
    });
  });
}

// Huidige, met Steam gesynchroniseerde tijd (in seconden).
function getTime() {
  return SteamTotp.time(timeOffset);
}

// Controleert of een sessie nog ingelogd is.
function isLoggedIn(community) {
  return new Promise((resolve) => {
    community.loggedIn((err, loggedIn) => resolve(!err && !!loggedIn));
  });
}

// Logt in met account_name + wachtwoord + 2FA-code uit de maFile.
// Geeft de sessie-cookies terug (nodig voor bv. de trade-manager).
function login(community, maFile, password) {
  return new Promise((resolve, reject) => {
    community.login(
      {
        accountName: maFile.account_name,
        password: password,
        // Eenmalige 2FA-code uit het shared_secret.
        twoFactorCode: SteamTotp.generateAuthCode(maFile.shared_secret, timeOffset),
        // false => inloggen als "mobiele app"; nodig voor confirmations.
        disableMobile: false
      },
      (err, sessionID, cookies) => (err ? reject(err) : resolve(cookies))
    );
  });
}

// Geeft een ingelogde sessie voor dit account (hergebruikt indien nog geldig).
async function ensureSession(steamId) {
  const existing = sessions.get(steamId);
  if (existing && (await isLoggedIn(existing.community))) return existing;

  const maFile = loadMaFile(steamId);
  const password = loadPassword(steamId);

  log(steamId, `inloggen als ${maFile.account_name} ...`);
  const community = new SteamCommunity();
  const cookies = await login(community, maFile, password);
  log(steamId, 'ingelogd');

  const session = {
    community,
    cookies,
    identitySecret: maFile.identity_secret,
    accountName: maFile.account_name
  };
  sessions.set(steamId, session);
  return session;
}

// Gooit een sessie weg (bv. na een fout), zodat we schoon opnieuw inloggen.
function dropSession(steamId) {
  sessions.delete(steamId);
}

module.exports = { syncTime, getTime, isLoggedIn, ensureSession, dropSession, sessions };
