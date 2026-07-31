/*
 * auto-accept.js
 *
 * Logt in op meerdere Steam-accounts en accepteert automatisch alle
 * openstaande mobiele confirmations (trades / market listings).
 *
 * Gebruik:
 *   node auto-accept
 *
 * Configuratie via het .env-bestand:
 *   STEAM_DATA_DIR = map met de maFiles en de ww-bestanden (wachtwoorden)
 *   STEAM_IDS      = SteamID64's van de accounts (komma-gescheiden)
 *
 * Per account worden in STEAM_DATA_DIR de volgende bestanden verwacht:
 *   <steamid>.maFile   -> JSON van Steam Desktop Authenticator
 *                         (bevat account_name, shared_secret, identity_secret)
 *   <steamid>.ww       -> tekstbestand met alleen het wachtwoord
 */

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const SteamCommunity = require('steamcommunity');
const SteamTotp = require('steam-totp');

// ---------------------------------------------------------------------------
// Configuratie inlezen uit .env
// ---------------------------------------------------------------------------

const DATA_DIR = process.env.STEAM_DATA_DIR;
const STEAM_IDS = (process.env.STEAM_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Wachttijden om binnen de Steam rate-limits te blijven (in milliseconden).
const DELAY_BETWEEN_ACCOUNTS =
  parseInt(process.env.DELAY_BETWEEN_ACCOUNTS_MS, 10) || 15 * 1000; // 15 sec
const DELAY_BETWEEN_ROUNDS =
  parseInt(process.env.DELAY_BETWEEN_ROUNDS_MS, 10) || 5 * 60 * 1000; // 5 min

// Onthoudt per account de ingelogde sessie, zodat we niet elke ronde opnieuw
// hoeven in te loggen. Dat scheelt login-requests -> beter voor de rate-limit.
const sessions = new Map(); // steamId -> { community, identitySecret, accountName }

// Tijdsverschil met de Steam-servers. Wordt bij de start (en elke ronde)
// bijgewerkt zodat 2FA-codes en confirmation-keys altijd kloppen.
let timeOffset = 0;

// ---------------------------------------------------------------------------
// Kleine helpers
// ---------------------------------------------------------------------------

function log(steamId, msg) {
  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const who = steamId ? `(${steamId}) ` : '';
  console.log(`[${stamp}] ${who}${msg}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Zoekt een bestand op basis van de steamid en een lijstje mogelijke extensies.
function findFile(steamId, extensions) {
  for (const ext of extensions) {
    const file = path.join(DATA_DIR, steamId + ext);
    if (fs.existsSync(file)) {
      return file;
    }
  }
  return null;
}

// Leest de maFile (JSON) voor een account.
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

// Leest het wachtwoord (ww-bestand) voor een account.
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

// ---------------------------------------------------------------------------
// Steam-acties (in promises verpakt, want de library werkt met callbacks)
// ---------------------------------------------------------------------------

// Synchroniseert de klok met Steam, zodat 2FA-codes en keys geldig zijn.
function syncTime() {
  return new Promise((resolve) => {
    SteamTotp.getTimeOffset((err, offset) => {
      if (!err && typeof offset === 'number') {
        timeOffset = offset;
      }
      resolve();
    });
  });
}

// Controleert of we (nog) ingelogd zijn.
function isLoggedIn(community) {
  return new Promise((resolve) => {
    community.loggedIn((err, loggedIn) => {
      resolve(!err && !!loggedIn);
    });
  });
}

// Logt in op Steam met account_name + wachtwoord + 2FA-code uit de maFile.
function steamLogin(community, maFile, password) {
  return new Promise((resolve, reject) => {
    community.login(
      {
        accountName: maFile.account_name,
        password: password,
        // Genereer de eenmalige 2FA-code uit het shared_secret.
        twoFactorCode: SteamTotp.generateAuthCode(maFile.shared_secret, timeOffset),
        // false => inloggen als "mobiele app"; nodig voor confirmations.
        disableMobile: false
      },
      (err) => (err ? reject(err) : resolve())
    );
  });
}

// Haalt alle confirmations op en accepteert ze in één keer.
// Geeft de lijst met geaccepteerde confirmations terug.
function acceptAllConfirmations(community, identitySecret) {
  return new Promise((resolve, reject) => {
    const time = SteamTotp.time(timeOffset);
    // 'conf'  -> key om de lijst op te halen
    // 'allow' -> key om te accepteren
    const confKey = SteamTotp.getConfirmationKey(identitySecret, time, 'conf');
    const allowKey = SteamTotp.getConfirmationKey(identitySecret, time, 'allow');
    community.acceptAllConfirmations(time, confKey, allowKey, (err, confs) => {
      if (err) return reject(err);
      resolve(confs || []);
    });
  });
}

// Zorgt dat we een ingelogde sessie hebben voor dit account.
// Hergebruikt een bestaande sessie als die nog geldig is.
async function ensureSession(steamId) {
  const existing = sessions.get(steamId);
  if (existing && (await isLoggedIn(existing.community))) {
    return existing;
  }

  // (Opnieuw) inloggen: maFile + wachtwoord ophalen.
  const maFile = loadMaFile(steamId);
  const password = loadPassword(steamId);

  log(steamId, `inloggen als ${maFile.account_name} ...`);
  const community = new SteamCommunity();
  await steamLogin(community, maFile, password);
  log(steamId, 'ingelogd');

  const session = {
    community,
    identitySecret: maFile.identity_secret,
    accountName: maFile.account_name
  };
  sessions.set(steamId, session);
  return session;
}

// Verwerkt één account: inloggen (indien nodig) + confirmations accepteren.
async function processAccount(steamId) {
  const session = await ensureSession(steamId);
  const confs = await acceptAllConfirmations(session.community, session.identitySecret);
  if (confs.length > 0) {
    log(steamId, `${confs.length} confirmation(s) geaccepteerd`);
  } else {
    log(steamId, 'geen openstaande confirmations');
  }
}

// ---------------------------------------------------------------------------
// Hoofdlus
// ---------------------------------------------------------------------------

async function main() {
  // Configuratie controleren.
  if (!DATA_DIR) {
    console.error('Fout: STEAM_DATA_DIR is niet gezet in .env');
    process.exit(1);
  }
  if (!fs.existsSync(DATA_DIR)) {
    console.error(`Fout: de map STEAM_DATA_DIR bestaat niet: ${DATA_DIR}`);
    process.exit(1);
  }
  if (STEAM_IDS.length === 0) {
    console.error('Fout: STEAM_IDS is niet gezet in .env (komma-gescheiden SteamID64s)');
    process.exit(1);
  }

  log(null, `start: ${STEAM_IDS.length} account(s), map: ${DATA_DIR}`);
  log(
    null,
    `wachttijd tussen accounts: ${DELAY_BETWEEN_ACCOUNTS / 1000}s, ` +
      `tussen rondes: ${DELAY_BETWEEN_ROUNDS / 1000}s`
  );

  // Blijf oneindig doorgaan.
  while (true) {
    // Klok even synchroniseren met Steam voor geldige codes/keys.
    await syncTime();

    for (const steamId of STEAM_IDS) {
      try {
        await processAccount(steamId);
      } catch (err) {
        log(steamId, `fout: ${err.message || err}`);
        // Sessie weggooien zodat we de volgende keer schoon opnieuw inloggen.
        sessions.delete(steamId);
      }
      // Even wachten voor het volgende account (rate-limit).
      await sleep(DELAY_BETWEEN_ACCOUNTS);
    }

    // Ronde klaar -> langere pauze voor de volgende ronde.
    log(null, `ronde klaar, ${DELAY_BETWEEN_ROUNDS / 1000}s pauze ...`);
    await sleep(DELAY_BETWEEN_ROUNDS);
  }
}

// Alleen automatisch starten als dit bestand direct wordt uitgevoerd
// (node auto-accept), niet wanneer het als module wordt ingeladen.
if (require.main === module) {
  // Netjes stoppen bij Ctrl+C.
  process.on('SIGINT', () => {
    log(null, 'gestopt');
    process.exit(0);
  });

  // Vang losse fouten op zodat de bot blijft draaien i.p.v. te crashen.
  process.on('unhandledRejection', (err) => {
    log(null, `onafgevangen fout (genegeerd): ${(err && err.message) || err}`);
  });

  main().catch((err) => {
    console.error('Onverwachte fout:', err);
    process.exit(1);
  });
}

// Geëxporteerd zodat de losse onderdelen te testen zijn.
module.exports = {
  findFile,
  loadMaFile,
  loadPassword,
  acceptAllConfirmations,
  isLoggedIn,
  ensureSession
};
