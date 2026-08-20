// Herbruikbare acties rondom het Steam-profiel (via node-steamcommunity).
const SteamCommunity = require('steamcommunity');

// Leesbare privacy-namen -> de waarden die Steam verwacht.
//   private -> alleen jijzelf
//   friends -> alleen vrienden
//   public  -> iedereen
const PRIVACY = {
  private: SteamCommunity.PrivacyState.Private, // 1
  friends: SteamCommunity.PrivacyState.FriendsOnly, // 2
  public: SteamCommunity.PrivacyState.Public // 3
};

// Zet een leesbare privacy-naam ('private' / 'friends' / 'public') om naar de
// waarde die Steam verwacht. Gooit een duidelijke fout bij een onbekende naam.
function privacyValue(name) {
  const key = String(name).trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(PRIVACY, key)) {
    throw new Error(`onbekend privacy-niveau '${name}' (kies: private, friends of public)`);
  }
  return PRIVACY[key];
}

// Past de opgegeven profielvelden toe (name, realName, summary, country, ...).
// node-steamcommunity leest eerst je huidige profiel in en wijzigt alleen de
// velden die je meegeeft; de rest blijft dus ongemoeid.
function editProfile(session, settings) {
  return new Promise((resolve, reject) => {
    session.community.editProfile(settings, (err) => (err ? reject(err) : resolve()));
  });
}

// Past de privacy-instellingen toe (profile, comments, inventory, gameDetails,
// friendsList). Elke waarde is een PRIVACY-waarde (zie privacyValue).
function setPrivacy(session, settings) {
  return new Promise((resolve, reject) => {
    session.community.profileSettings(settings, (err) => (err ? reject(err) : resolve()));
  });
}

module.exports = { PRIVACY, privacyValue, editProfile, setPrivacy };
