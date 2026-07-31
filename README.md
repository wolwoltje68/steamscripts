# steamscripts

Simpele Node.js-scripts voor Steam.

## auto-accept

Logt in op één of meerdere Steam-accounts en accepteert **automatisch alle
openstaande mobiele confirmations** (trades / market listings). Daarna gaat het
naar het volgende account en blijft dit in een lus herhalen.

Er wordt ingelogd via [node-steamcommunity](https://github.com/DoctorMcKay/node-steamcommunity)
(als "mobiele app"), en de 2FA-codes + confirmation-keys komen uit de maFiles
via [steam-totp](https://github.com/DoctorMcKay/node-steam-totp).

### Installatie

```bash
npm install
```

### Configuratie

Kopieer `.env.example` naar `.env` en vul je gegevens in:

```bash
cp .env.example .env
```

```ini
# Pad naar de map met de maFiles en de ww-bestanden (wachtwoorden)
STEAM_DATA_DIR=/pad/naar/steam/data

# SteamID64's van de accounts die gebruikt moeten worden (komma-gescheiden)
STEAM_IDS=76561198000000001,76561198000000002
```

### Benodigde bestanden per account

In `STEAM_DATA_DIR` wordt per account gezocht op basis van de SteamID64:

| Bestand            | Inhoud                                                             |
| ------------------ | ----------------------------------------------------------------- |
| `<steamid>.maFile` | JSON van Steam Desktop Authenticator. Bevat `account_name`, `shared_secret` en `identity_secret`. |
| `<steamid>.ww`     | Tekstbestand met **alleen** het wachtwoord van dat account.       |

Voorbeeld voor account `76561198000000001`:

```
/pad/naar/steam/data/
├── 76561198000000001.maFile
├── 76561198000000001.ww
├── 76561198000000002.maFile
└── 76561198000000002.ww
```

> De gebruikersnaam hoef je niet apart in te vullen: die komt uit
> `account_name` in de maFile.
>
> Ook andere extensies worden herkend: voor de maFile ook `.mafile` / `.json`,
> voor het wachtwoord ook `.txt` / `.pass`.

### Starten

```bash
node auto-accept
```

Het script blijft draaien totdat je het stopt met `Ctrl+C`.

### Rate-limits

Om binnen de rate-limits van Steam te blijven:

- wordt er **niet elke ronde opnieuw ingelogd** — een geldige sessie wordt
  hergebruikt;
- zit er standaard **15 seconden** tussen accounts en **5 minuten** tussen
  volledige rondes.

Deze wachttijden kun je aanpassen in `.env`:

```ini
DELAY_BETWEEN_ACCOUNTS_MS=15000
DELAY_BETWEEN_ROUNDS_MS=300000
```

### Let op

- De `.env`, de maFiles en de wachtwoordbestanden staan in `.gitignore` en
  worden **nooit** meegecommit. Houd deze geheim.
