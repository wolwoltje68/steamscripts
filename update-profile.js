/*
 * update-profile  -  zet en handhaaft je profielgegevens (naam, summary, land,
 *                    custom URL, ...) op alle accounts.
 *
 * Vul in .env minstens EEN van deze velden in:
 *   STEAM_PROFILE_NAME        -> weergavenaam (persona)
 *   STEAM_PROFILE_REAL_NAME   -> echte naam
 *   STEAM_PROFILE_SUMMARY     -> profieltekst / "over mij"
 *   STEAM_PROFILE_COUNTRY     -> landcode, bv. NL
 *   STEAM_PROFILE_STATE       -> provincie/staat-code
 *   STEAM_PROFILE_CITY        -> stad-code
 *   STEAM_PROFILE_CUSTOM_URL  -> vanity-URL (steamcommunity.com/id/<hier>)
 *
 * Alleen de ingevulde velden worden gewijzigd; de rest van je profiel blijft
 * ongemoeid. Draai het script kort om de wijziging eenmalig toe te passen, of
 * laat het draaien om je profiel in deze staat te houden.
 *
 * Start met:  node update-profile
 */
const { run } = require('./lib/runner');
const { editProfile } = require('./lib/profile');

// .env-variabele -> veldnaam die lib/profile (node-steamcommunity) verwacht.
const FIELDS = {
  STEAM_PROFILE_NAME: 'name',
  STEAM_PROFILE_REAL_NAME: 'realName',
  STEAM_PROFILE_SUMMARY: 'summary',
  STEAM_PROFILE_COUNTRY: 'country',
  STEAM_PROFILE_STATE: 'state',
  STEAM_PROFILE_CITY: 'city',
  STEAM_PROFILE_CUSTOM_URL: 'customURL'
};

// Bouwt het settings-object uit .env: alleen ingevulde velden komen erin.
function settingsFromEnv() {
  const settings = {};
  for (const [envKey, field] of Object.entries(FIELDS)) {
    const value = process.env[envKey];
    if (value !== undefined && value.trim() !== '') {
      settings[field] = value.trim();
    }
  }
  return settings;
}

const SETTINGS = settingsFromEnv();

if (Object.keys(SETTINGS).length === 0) {
  console.error(
    'Fout: geen profielvelden gezet in .env ' +
      '(bv. STEAM_PROFILE_NAME, STEAM_PROFILE_SUMMARY, ...). Zie .env.example.'
  );
  process.exit(1);
}

run('update-profile', async (session, steamId, log) => {
  await editProfile(session, SETTINGS);
  log(`profiel bijgewerkt (${Object.keys(SETTINGS).join(', ')})`);
});
