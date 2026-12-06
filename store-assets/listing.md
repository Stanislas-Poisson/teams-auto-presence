# Chrome Web Store listing

The texts of the listing of Teams Auto Presence, as they are entered in the Chrome Web Store dashboard
(Package, Store listing, Privacy, Distribution, Test instructions). They are the source: the dashboard follows this
file, not the other way round. The images are built by `build-listing.mjs` and the checks of the texts are in the
HOWTO.

The title and the summary are not typed in the dashboard: they come from the package (`ext.name` and
`ext.description` of each language in `src/locales`, shown by the store in the language of the visitor).

## Store listing

| Field | Value |
| :--- | :--- |
| Title (from the package) | Teams Auto Presence |
| Summary (from the package, 132 characters at most) | Switches your Microsoft Teams presence on a schedule: work, lunch break and outside hours. |
| Category | Productivity |
| Language | English |
| Official URL | none |
| Home page URL | <https://github.com/Stanislas-Poisson/teams-auto-presence> |
| Support URL | <https://github.com/Stanislas-Poisson/teams-auto-presence/issues> |

### Description

```text
Teams Auto Presence switches your Microsoft Teams status on a schedule, so that it follows your day instead of Teams' own idle detection: busy while you work, away at lunch, offline after hours and at the weekend.

You set four times and a status for each part of the day. The extension does the rest, in the web version of Teams (teams.microsoft.com and teams.live.com).

HOW IT WORKS
While a Teams tab is open, the extension reads the session token that Teams itself sends with its own requests, and uses it to call the presence service of Teams, the same call as a click in the status menu. It does so on a timer, so the status of the schedule is kept. It also simulates a small mouse move now and then, only so that the inactivity timer of Teams does not override the status the schedule just set.

If you change your status by hand in Teams, the extension notices and pauses until the next change of the schedule, or until you resume it from the popup. Nothing is forced against a choice you just made.

THE POPUP
- The status the schedule asks for right now, the last status that was applied, and whether the session of Teams was captured.
- A button to resume the automation after a manual change.
- A switch for the debug mode, and a link to the options page.

THE OPTIONS PAGE
- Schedule: start of day, lunch break start and end, end of day (9:00, 12:00, 13:00 and 17:00 by default), and the status of each part: during work, during the lunch break, outside hours and at the weekend.
- Settings: turn the automation off without removing the extension, choose the language, turn the debug mode on or off.
- Language: 129 languages, chosen on the page or following your browser, and switched without a reload. English and French were checked by a person who speaks them; the other languages were translated by an AI, and the page says so, with a link to report or fix a mistake.
- Appearance, made for people who see or read in their own way: light, dark or the system theme; modes for red-green, blue-yellow and no colour vision; higher contrast; reduced movement; text size from 80% to 200%; text spacing up to the WCAG 1.4.12 minimum and beyond.
- Debug log: off by default; when on, a local log of what the extension did (times, status names, "token captured"), shown live in the options page, with a button to clear it.

WHAT IT DOES NOT DO
Teams Auto Presence does not read your messages, calendar, contacts or files. The session token stays in memory, is never written to the storage or to the log, and is sent only back to the presence service of Teams. There is no analytics, no tracker and no remote code. Nothing is sent to the developer.

WHO THIS IS FOR
Anyone whose Teams status should follow working hours without having to remember to change it. Whether it is appropriate to show a status that is set by a schedule is between you and your employer: use it in line with the policies that apply to you.

OPEN SOURCE
Full source code on GitHub, MIT licensed. Bug reports, translations and contributions welcome.
https://github.com/Stanislas-Poisson/teams-auto-presence

LIMITATIONS
- Web Teams only (teams.microsoft.com and teams.live.com), with a Teams tab open: the desktop application is not concerned.
- The call to the presence service of Teams is an internal endpoint of Teams, not a public API: if Microsoft changes it, the extension has to follow.
- The statuses Busy and Offline were read in a capture of Teams; the others use the values of the documented Microsoft Graph enumeration, which is the same backend.
```

## Privacy

### Single purpose

```text
Sets the Microsoft Teams presence status (busy, away, offline and the others) on a schedule chosen by the user, in the web version of Teams. This is its only function.
```

### Permission justifications

Each text is 1000 characters at most.

#### `storage`

```text
Used to persist the extension's own data, in chrome.storage.local only: the schedule (four times and the status of each part of the day), the settings (automation on or off, language, debug mode, appearance), the live state read by the popup (status asked, last status applied, paused or not, whether the Teams session was captured) and, only while the debug mode is on, a short local log of what the extension did (times and status names, no token value, no page content). Nothing is synced or transmitted anywhere.
```

#### Host permissions: `https://teams.microsoft.com/*` and `https://teams.live.com/*`

```text
Needed to run the content scripts on the web version of Teams, and only there. One script reads the session headers that Teams sends with its own requests (x-skypetoken, x-ms-endpoint-id, x-ms-session-id, x-ms-client-version), never the content of a response; the token is kept in memory only. The other calls the presence service of Teams (PUT /ups/global/v1/me/forceavailability/) with that token, so that the status follows the schedule, and keeps Teams from going Away by itself with a small mouse move. No other site is touched, and no message, calendar, contact or file of Teams is read.
```

### Remote code

No. All the code is in the package; nothing is loaded or evaluated from a remote source.

### Data usage

None of the data categories is collected (personally identifiable information, health, financial and payment, authentication, personal communications, location, web history, user activity, website content).

The session token of Teams is used only on the device, to call the service of Teams that issued it; it is not collected, stored or transmitted to the developer or to a third party.

The three disclosures are checked:

- the data of the users is not sold or transferred to third parties outside of the approved use cases;
- it is not used or transferred for purposes unrelated to the core functionality of the item;
- it is not used or transferred to determine creditworthiness or for lending purposes.

Privacy policy URL: <https://github.com/Stanislas-Poisson/teams-auto-presence/blob/main/PRIVACY.md>

## Distribution

| Field | Value |
| :--- | :--- |
| Payments | Free of charge, no in-app purchases |
| Visibility | Public |
| Regions | All regions |

## Test instructions

Optional, shown only to the reviewers of the store. No credentials: the username and the password are left empty.
The text is 500 characters at most.

```text
The extension acts only on the web version of Microsoft Teams, so a Teams account is needed to see the status change; none is needed to see the pages. Open the popup (toolbar icon) and the options page (Schedule and settings): set the four times and the statuses, and turn the debug mode on. Then open teams.microsoft.com and sign in: the "Debug log" view lists what the extension does and the popup shows the status of the schedule.
```

## Verified uploads (signed CRX)

The dashboard can require that every update is signed with a key of the maintainer
([Protect your package updates](https://developer.chrome.com/docs/webstore/update#protect-package-updates)).
The steps are in the HOWTO ([signed uploads](../HOWTO.md#signed-uploads)); the release attaches the signed CRX. The private key is never in this repository.
