/*
 * _template  -  kopieer dit bestand naar <naam>.js en vul je actie in.
 *
 * Start met:  node <naam>
 *
 * Alles rondom inloggen, sessie-hergebruik, de lus en de rate-limits zit al
 * in lib/. Hieronder hoef je alleen de actie te schrijven die per account,
 * elke ronde, uitgevoerd wordt.
 */
const { run } = require('./lib/runner');

run('template', async (session, steamId, log) => {
  // Beschikbaar:
  //   session.community      -> ingelogde SteamCommunity (node-steamcommunity)
  //   session.identitySecret -> identity_secret (nodig voor confirmations)
  //   session.accountName    -> Steam-gebruikersnaam
  //   steamId                -> de SteamID64
  //   log(msg)               -> logt netjes met de steamId erbij

  // Voer hier je actie uit, bijvoorbeeld iets met session.community ...
  log('template: nog geen actie ingevuld');
});
