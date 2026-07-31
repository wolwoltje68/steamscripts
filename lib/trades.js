// Herbruikbare acties rondom trade offers (via steam-tradeoffer-manager).
const TradeOfferManager = require('steam-tradeoffer-manager');

// Maakt (eenmalig) een trade-manager voor een sessie en zet de cookies.
function createManager(session) {
  return new Promise((resolve, reject) => {
    const manager = new TradeOfferManager({
      community: session.community,
      // Gebruik de access-token uit de login; geen aparte API-key nodig.
      useAccessToken: true,
      // Geen automatische polling: wij halen zelf per ronde de offers op.
      pollInterval: -1
      // Geen 'language': we hoeven geen item-namen op te halen (scheelt requests).
    });
    manager.setCookies(session.cookies, (err) => {
      if (err) return reject(err);
      resolve(manager);
    });
  });
}

// Haalt de openstaande INKOMENDE trade offers op.
function getIncomingOffers(manager) {
  return new Promise((resolve, reject) => {
    manager.getOffers(TradeOfferManager.EOfferFilter.ActiveOnly, (err, sent, received) => {
      if (err) return reject(err);
      resolve(received || []);
    });
  });
}

// Accepteert één offer. Geeft de status terug: 'accepted', 'pending' of 'escrow'.
// 'pending' betekent dat er nog een mobiele bevestiging nodig is.
function acceptOffer(offer) {
  return new Promise((resolve, reject) => {
    offer.accept((err, status) => {
      if (err) return reject(err);
      resolve(status);
    });
  });
}

module.exports = { createManager, getIncomingOffers, acceptOffer };
