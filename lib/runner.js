// De gedeelde hoofdlus. Loopt oneindig langs alle accounts en voert per
// account een 'actie' uit. Regelt inloggen, sessie-hergebruik en rate-limits,
// zodat de losse scripts klein en simpel blijven.
const config = require('./config');
const steam = require('./steam');
const { log } = require('./log');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/*
 * Start een script.
 *   naam  : naam van het script (voor de logregels)
 *   actie : async (session, steamId, log) => { ... }
 *           - session.community      -> ingelogde SteamCommunity
 *           - session.identitySecret -> identity_secret (voor confirmations)
 *           - session.accountName    -> Steam-gebruikersnaam
 *           - log(msg)               -> logt met de steamId er automatisch bij
 */
async function run(naam, actie) {
  try {
    config.validate();
  } catch (err) {
    console.error('Fout:', err.message);
    process.exit(1);
  }

  // Netjes stoppen bij Ctrl+C.
  process.on('SIGINT', () => {
    log(null, 'gestopt');
    process.exit(0);
  });

  // Losse fouten opvangen zodat de bot blijft draaien i.p.v. te crashen.
  process.on('unhandledRejection', (err) => {
    log(null, `onafgevangen fout (genegeerd): ${(err && err.message) || err}`);
  });

  log(null, `start '${naam}': ${config.STEAM_IDS.length} account(s), map: ${config.DATA_DIR}`);

  // Blijf oneindig doorgaan.
  while (true) {
    await steam.syncTime();

    for (const steamId of config.STEAM_IDS) {
      try {
        const session = await steam.ensureSession(steamId);
        await actie(session, steamId, (msg) => log(steamId, msg));
      } catch (err) {
        log(steamId, `fout: ${err.message || err}`);
        // Sessie weggooien zodat we de volgende keer schoon opnieuw inloggen.
        steam.dropSession(steamId);
      }
      // Even wachten voor het volgende account (rate-limit).
      await sleep(config.DELAY_BETWEEN_ACCOUNTS);
    }

    // Ronde klaar -> langere pauze voor de volgende ronde.
    log(null, `ronde klaar, ${config.DELAY_BETWEEN_ROUNDS / 1000}s pauze ...`);
    await sleep(config.DELAY_BETWEEN_ROUNDS);
  }
}

module.exports = { run };
