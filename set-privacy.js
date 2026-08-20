/*
 * set-privacy  -  zet en handhaaft je privacy-instellingen op alle accounts.
 *
 * Vul in .env minstens EEN van deze in. De waarde is telkens:
 *   private  (alleen jijzelf) | friends (alleen vrienden) | public (iedereen)
 *
 *   STEAM_PRIVACY_PROFILE    -> je profiel zelf
 *   STEAM_PRIVACY_COMMENTS   -> wie op je profiel mag reageren
 *   STEAM_PRIVACY_INVENTORY  -> je inventory
 *   STEAM_PRIVACY_GAMES      -> je spellen / gamedetails
 *   STEAM_PRIVACY_FRIENDS    -> je vriendenlijst
 *
 * Alleen de ingevulde velden worden gewijzigd; de rest blijft ongemoeid. Draai
 * het script kort om de wijziging eenmalig toe te passen, of laat het draaien
 * om je privacy in deze staat te houden.
 *
 * Start met:  node set-privacy
 */
const { run } = require('./lib/runner');
const { setPrivacy, privacyValue } = require('./lib/profile');

// .env-variabele -> veldnaam die lib/profile (node-steamcommunity) verwacht.
const FIELDS = {
  STEAM_PRIVACY_PROFILE: 'profile',
  STEAM_PRIVACY_COMMENTS: 'comments',
  STEAM_PRIVACY_INVENTORY: 'inventory',
  STEAM_PRIVACY_GAMES: 'gameDetails',
  STEAM_PRIVACY_FRIENDS: 'friendsList'
};

// Bouwt het settings-object uit .env: alleen ingevulde velden komen erin.
// privacyValue() gooit een fout bij een onbekende waarde (geen typefouten).
function settingsFromEnv() {
  const settings = {};
  for (const [envKey, field] of Object.entries(FIELDS)) {
    const value = process.env[envKey];
    if (value !== undefined && value.trim() !== '') {
      settings[field] = privacyValue(value);
    }
  }
  return settings;
}

let SETTINGS;
try {
  SETTINGS = settingsFromEnv();
} catch (err) {
  console.error('Fout:', err.message);
  process.exit(1);
}

if (Object.keys(SETTINGS).length === 0) {
  console.error(
    'Fout: geen privacy-velden gezet in .env ' +
      '(bv. STEAM_PRIVACY_PROFILE=public, STEAM_PRIVACY_INVENTORY=private). Zie .env.example.'
  );
  process.exit(1);
}

run('set-privacy', async (session, steamId, log) => {
  await setPrivacy(session, SETTINGS);
  log(`privacy bijgewerkt (${Object.keys(SETTINGS).join(', ')})`);
});
