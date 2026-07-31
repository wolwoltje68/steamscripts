/*
 * auto-accept  -  accepteert continu alle openstaande Steam-confirmations
 *                 (trades / market listings) voor alle accounts.
 *
 * Start met:  node auto-accept
 */
const { run } = require('./lib/runner');
const { acceptAllConfirmations } = require('./lib/confirmations');

run('auto-accept', async (session, steamId, log) => {
  const confs = await acceptAllConfirmations(session);
  log(confs.length ? `${confs.length} confirmation(s) geaccepteerd` : 'geen openstaande confirmations');
});
