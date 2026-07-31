// Leest en valideert de configuratie uit het .env-bestand.
require('dotenv').config();
const fs = require('fs');

const DATA_DIR = process.env.STEAM_DATA_DIR;

const STEAM_IDS = (process.env.STEAM_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Wachttijden (in milliseconden) om binnen de Steam rate-limits te blijven.
const DELAY_BETWEEN_ACCOUNTS =
  parseInt(process.env.DELAY_BETWEEN_ACCOUNTS_MS, 10) || 15 * 1000; // 15 sec
const DELAY_BETWEEN_ROUNDS =
  parseInt(process.env.DELAY_BETWEEN_ROUNDS_MS, 10) || 5 * 60 * 1000; // 5 min

// Gooit een duidelijke fout als de configuratie niet klopt.
function validate() {
  if (!DATA_DIR) {
    throw new Error('STEAM_DATA_DIR is niet gezet in .env');
  }
  if (!fs.existsSync(DATA_DIR)) {
    throw new Error(`de map STEAM_DATA_DIR bestaat niet: ${DATA_DIR}`);
  }
  if (STEAM_IDS.length === 0) {
    throw new Error('STEAM_IDS is niet gezet in .env (komma-gescheiden SteamID64s)');
  }
}

module.exports = {
  DATA_DIR,
  STEAM_IDS,
  DELAY_BETWEEN_ACCOUNTS,
  DELAY_BETWEEN_ROUNDS,
  validate
};
