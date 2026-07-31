/*
 * auto-accept-trades  -  accepteert continu inkomende trade offers.
 *
 * Standaard worden ALLEEN offers geaccepteerd waarbij jij niets weggeeft
 * (gratis / giften) -> veilig. Zet in .env TRADE_ACCEPT_ALL=true om ALLE
 * inkomende offers te accepteren (let op: dan kun je ook spullen weggeven!).
 *
 * Start met:  node auto-accept-trades
 */
const { run } = require('./lib/runner');
const { createManager, getIncomingOffers, acceptOffer } = require('./lib/trades');
const { acceptAllConfirmations } = require('./lib/confirmations');

const ACCEPT_ALL = process.env.TRADE_ACCEPT_ALL === 'true';

run('auto-accept-trades', async (session, steamId, log) => {
  // Trade-manager eenmalig per sessie aanmaken en daarna hergebruiken.
  if (!session.tradeManager) {
    session.tradeManager = await createManager(session);
  }

  const offers = await getIncomingOffers(session.tradeManager);
  if (offers.length === 0) {
    log('geen inkomende offers');
    return;
  }

  let needsConfirm = false;
  for (const offer of offers) {
    // Standaard alleen offers waarbij wij niets weggeven.
    if (!ACCEPT_ALL && offer.itemsToGive.length > 0) {
      log(`offer #${offer.id} overgeslagen (jij zou ${offer.itemsToGive.length} item(s) weggeven)`);
      continue;
    }
    const status = await acceptOffer(offer);
    if (status === 'pending') needsConfirm = true;
    log(`offer #${offer.id} geaccepteerd (${status})`);
  }

  // Als een accept nog een mobiele bevestiging nodig had, die meteen afhandelen.
  if (needsConfirm) {
    const confs = await acceptAllConfirmations(session);
    if (confs.length) log(`${confs.length} bevestiging(en) voor trades afgehandeld`);
  }
});
