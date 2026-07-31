// Herbruikbare actie: alle openstaande confirmations ophalen en accepteren.
const SteamTotp = require('steam-totp');
const { getTime } = require('./steam');

// Accepteert alle confirmations voor een sessie. Geeft de lijst terug.
function acceptAllConfirmations(session) {
  return new Promise((resolve, reject) => {
    const time = getTime();
    // 'conf'  -> key om de lijst op te halen
    // 'allow' -> key om te accepteren
    const confKey = SteamTotp.getConfirmationKey(session.identitySecret, time, 'conf');
    const allowKey = SteamTotp.getConfirmationKey(session.identitySecret, time, 'allow');
    session.community.acceptAllConfirmations(time, confKey, allowKey, (err, confs) => {
      if (err) return reject(err);
      resolve(confs || []);
    });
  });
}

module.exports = { acceptAllConfirmations };
