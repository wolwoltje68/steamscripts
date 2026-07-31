# steamscripts

Simpele Node.js-scripts voor Steam. Elk script logt in op één of meerdere
Steam-accounts en voert **continu één bepaalde actie** uit, account voor
account, in een lus.

Al het gedeelde werk (inloggen, sessies hergebruiken, de lus, de rate-limits)
zit in `lib/`. Daardoor blijft elk script zelf klein en simpel.

## Structuur

```
steamscripts/
├── lib/
│   ├── config.js         # .env inlezen + valideren
│   ├── accounts.js       # maFiles en ww-bestanden (wachtwoorden) laden
│   ├── steam.js          # inloggen + sessies (node-steamcommunity)
│   ├── confirmations.js  # herbruikbare actie: confirmations accepteren
│   ├── trades.js         # herbruikbare acties: trade offers ophalen/accepteren
│   ├── runner.js         # de hoofdlus (loop over accounts + rate-limits)
│   └── log.js            # logger
├── auto-accept.js        # script: accepteert alle confirmations
├── auto-accept-trades.js # script: accepteert inkomende trade offers
├── _template.js          # sjabloon voor een nieuw script
├── .env.example
└── package.json
```

## Installatie

```bash
npm install
cp .env.example .env   # en invullen
```

## Configuratie (`.env`)

```ini
# Pad naar de map met de maFiles en de ww-bestanden (wachtwoorden)
STEAM_DATA_DIR=/pad/naar/steam/data

# SteamID64's van de accounts die gebruikt moeten worden (komma-gescheiden)
STEAM_IDS=76561198000000001,76561198000000002
```

### Benodigde bestanden per account

In `STEAM_DATA_DIR` wordt per account gezocht op basis van de SteamID64:

| Bestand            | Inhoud                                                            |
| ------------------ | ---------------------------------------------------------------- |
| `<steamid>.maFile` | JSON van Steam Desktop Authenticator (bevat `account_name`, `shared_secret`, `identity_secret`). |
| `<steamid>.ww`     | Tekstbestand met **alleen** het wachtwoord van dat account.      |

> De gebruikersnaam komt uit `account_name` in de maFile; die hoef je niet
> apart in te vullen. Andere extensies worden ook herkend: `.mafile` / `.json`
> voor de maFile, en `.txt` / `.pass` voor het wachtwoord.

## Bestaande scripts

| Script                | Actie                                                        | Start                     |
| --------------------- | ----------------------------------------------------------- | ------------------------- |
| `auto-accept`         | Accepteert continu alle openstaande confirmations.          | `node auto-accept`        |
| `auto-accept-trades`  | Accepteert continu inkomende trade offers.                  | `node auto-accept-trades` |

De scripts blijven draaien tot je ze stopt met `Ctrl+C`.

### `auto-accept-trades` — veiligheid

Standaard worden **alleen offers geaccepteerd waarbij jij niets weggeeft**
(gratis / giften). Zo accepteer je niet per ongeluk een offer die jouw items
opvraagt. Wil je toch álle inkomende offers accepteren, zet dan in `.env`:

```ini
TRADE_ACCEPT_ALL=true
```

> Let op: met `TRADE_ACCEPT_ALL=true` kun je ook spullen weggeven. Een
> eventueel benodigde mobiele bevestiging wordt automatisch afgehandeld.

## Nieuw script toevoegen

1. Kopieer het sjabloon: `cp _template.js mijn-script.js`
2. Vul in de `run(...)`-callback je actie in.
3. Start met: `node mijn-script`

Een script is niet meer dan dit:

```js
const { run } = require('./lib/runner');

run('mijn-script', async (session, steamId, log) => {
  // session.community      -> ingelogde SteamCommunity (node-steamcommunity)
  // session.identitySecret -> identity_secret (voor confirmations)
  // session.accountName    -> Steam-gebruikersnaam
  // log(msg)               -> logt met de steamId erbij

  log('actie uitgevoerd');
});
```

De lus, het inloggen, het hergebruiken van sessies en de wachttijden regelt
`lib/runner.js` automatisch voor je.

## Rate-limits

Om binnen de rate-limits van Steam te blijven:

- wordt er **niet elke ronde opnieuw ingelogd** — een geldige sessie wordt
  hergebruikt;
- zit er standaard **15 seconden** tussen accounts en **5 minuten** tussen
  volledige rondes (aanpasbaar in `.env`):

```ini
DELAY_BETWEEN_ACCOUNTS_MS=15000
DELAY_BETWEEN_ROUNDS_MS=300000
```

## Let op

- De `.env`, de maFiles en de wachtwoordbestanden staan in `.gitignore` en
  worden **nooit** meegecommit. Houd deze geheim.
