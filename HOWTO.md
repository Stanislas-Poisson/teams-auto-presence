# HOWTO

How to work on Teams Auto Presence: run it, test it, and send it to the stores. The overview is in the [README](README.md).

## Run it

Everything goes through `make` and the Node image (`make help` lists the targets).

```bash
npm install     # the dependencies, and the Makefile of @zairakai/js-dev-tools
make build      # one build per browser of browsers.json, in dist/<browser>/
```

Load `dist/<browser>/` unpacked: `chrome://extensions` (Developer mode, then Load unpacked) in Chrome, Edge, Brave and
Opera, or `about:debugging` (This Firefox, then Load Temporary Add-on, and pick the `manifest.json`) in Firefox.

## Architecture

The extension reads the `x-skypetoken` header of the requests that Teams makes itself, then calls
`PUT /ups/global/v1/me/forceavailability/` with it: there is no Azure AD or app registration to set up. A content script of the isolated world gets its own copy of `fetch`: wrapping it there never sees the requests of the
page. The script that watches the requests (`src/content/main.ts`) is therefore declared with `"world": "MAIN"`, and runs
in the page itself. It has no `chrome.*` API: the settings and the actions of the popup reach it through
`src/content/bridge.ts` (isolated world, with `chrome.storage` and `chrome.runtime`), which passes them with
`window.postMessage`, under the name `teams-auto-presence`.

```mermaid
flowchart LR
    A["options and popup<br/>(schedule, statuses, actions)"]
    B["content/bridge.ts<br/>(isolated world)"]
    C["content/main.ts<br/>(world MAIN)<br/>requests, schedule, presence API"]

    A <-->|chrome.storage| B
    B <-->|postMessage| C
```

The logic is written once, in TypeScript, and tested without a browser: `src/shared/presence.ts` (the schedule, the
statuses, the call) and `src/content/presence.ts` (the state of a Teams page). The options page and the Teams page use
the same code, so there is no copy to keep in step.

### The folders

| Folder | What is in it |
| :--- | :--- |
| `src/content` | `main.ts` (the page of Teams), `bridge.ts` (the isolated world) and `presence.ts` (the state of a page). Built apart, one file each, because a content script cannot import a module. |
| `src/options`, `src/popup` | The pages, in Vue with `@zairakai/vue-components` and `@zairakai/mithril-scss`. |
| `src/shared` | The schedule and the statuses (`presence.ts`), the settings, the storage, the translations and the debug log. |
| `src/stores` | The Pinia stores: the settings, the log and the state of the presence. |
| `src/locales` | The texts, one nested file for each language, and the list of the languages. |
| `manifests`, `browsers.json` | The manifest, and what each browser changes in it. |
| `tests` | `unit` (Vitest) and `e2e` (a real browser, with axe, and a fake Teams page). |
| `store-assets` | The images and the texts of the store listings. |

### The icons and the store visuals

The logo is an SVG file in `store-assets/svg/`. One script renders it to the PNG files of `public/icons/` and
`store-assets/`:

```sh
pip install cairosvg pillow
python3 store-assets/render.py
```

The screenshots and the promotional images of the listing are made by `store-assets/build-listing.mjs`, from the build
of the extension (`make build` first) in a headless Chrome:

```sh
node store-assets/build-listing.mjs
```

## Check it

| Command | What it checks |
| :--- | :--- |
| `make quality` | ESLint, Prettier, Stylelint, markdownlint, ShellCheck and Knip. |
| `make typecheck` | The types, with vue-tsc. |
| `make test` | The unit tests (Vitest). |
| `make e2e` | The extension in a real browser: the pages, the storage, and the accessibility with axe. |

`BROWSER=firefox make e2e` runs the tests in Firefox (`chrome` is the default, `edge` is the other one). They load
`dist/<browser>/`, so build first. A browser is downloaded by Selenium Manager the first time.

The tests find what a machine can find. The reading order, the sense of a text and a screen reader are checked by hand,
as the [accessibility standard of the handbook](https://gitlab.com/zairakai/handbook/-/blob/main/standards/accessibility.md)
asks.

## The scripts of the Teams page

`src/content/main.ts` (world `MAIN`, in the page of Teams) and `src/content/bridge.ts` (isolated world) are content
scripts: a content script is one file with no `import`. They are built apart from the pages, one file each, by
`vite.content.config.ts` (`tools/build.mjs` runs it after the build of the pages), into `content/`. A new script is added to
`CONTENT_SCRIPTS` in `tools/build.mjs` and to `manifests/base.json`. `npm run dev` rebuilds the pages only: run
`make build` again after a change in `src/content`.

The logic is in files with no browser in them, so that the unit tests reach it: `src/shared/presence.ts` (the schedule, the
statuses and the call) and `src/content/presence.ts` (the state of a page, which `main.ts` gives the page to). To change
what the extension does on Teams, change those two, and their tests.

The end-to-end tests play the whole flow against a fake Teams page (`tests/e2e/fake-teams.mjs`): the build is copied with
`http://localhost/*` added to the pages it works on (`launch({ host })`), and the build of the store is not touched. The
first application of the status comes 8 seconds after the page loads, so that test takes a while.

## Send it to the stores

The CI builds, checks, tests, and only then makes the zips: `make package` packs what the build made into
`dist/<name>-<version>-<browser>.zip`. A tag `X.Y.Z` on `main` makes the release with those zips. Chrome, Edge,
Brave and Opera share the `chromium` zip.

### Signed uploads

The Chrome Web Store can require that every update is signed with a key of the maintainer
([Protect your package updates](https://developer.chrome.com/docs/webstore/update#protect-package-updates)): a stolen
developer account is then not enough to publish. The store gets the public key and takes a CRX file signed with the
private one, not a zip. The release makes that CRX from the chromium zip when the secret `CRX_PRIVATE_KEY` is set on the
repository, and attaches it to the release, with its checksum. The upload to the store stays a manual step: the CRX of the
release, in the dashboard (Package, Upload new package).

The private key is never in this repository, in the Google account, or in a command line. One key for each extension.
The file on the machine is only a passage: it is read once to set the secret of the repository and to make the encrypted
copy, then destroyed.

```bash
# 1. The key, in a folder that only you can read
(umask 077; mkdir -p ~/.config/crx-keys)
(umask 077; openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out ~/.config/crx-keys/teams-auto-presence.pem)

# 2. The public key, to paste in the dashboard (Package, Verified uploads)
openssl rsa -in ~/.config/crx-keys/teams-auto-presence.pem -pubout

# 3. The secret of the repository, read from the file: the value is not on the command line
bash -ic 'ghp secret set CRX_PRIVATE_KEY --repo Stanislas-Poisson/teams-auto-presence < ~/.config/crx-keys/teams-auto-presence.pem'

# 4. The encrypted copy in kb-secrets, checked, and the file on the machine destroyed (make encrypt shreds it)
cd ~/code/kb-secrets
make encrypt SRC=$HOME/.config/crx-keys/teams-auto-presence.pem NAME=Cles_CRX/teams-auto-presence
make decrypt Cles_CRX/teams-auto-presence | openssl rsa -noout -check
```

A lost key means a request to the support of the store, which can take up to a week.

## The tests in CI

`npm run e2e` loads the build in a real browser (Selenium and axe). The CI runs it for each browser that the extension
supports, on GitHub and on GitLab alike: `chromium` gives Chrome and Edge (they run the same build), `firefox` gives
Firefox. `scripts/init.sh` writes the list into the CI file of the host that was chosen, from `browsers.json`; when a
browser is added or removed later, the list of the CI file is changed by hand, with `browsers.json`.

The two hosts are not written the same, on purpose:

| | GitHub Actions | GitLab CI |
| :--- | :--- | :--- |
| Where it runs | the `ubuntu-latest` runner, with the Node of `setup-node` | the official Playwright image (pinned version), which has the libraries the browsers need |
| The list of browsers | `strategy.matrix.browser` | `parallel.matrix`, variable `BROWSER` |
| The virtual screen (DevTools needs a window) | `xvfb-run -a npm run e2e` | `Xvfb` started in the job, then `DISPLAY=:99 npm run e2e`: `xvfb-run` can block in the Playwright image |

The browser and its driver are fetched by Selenium Manager on both. What the tests check is the same.

Since Chrome 137, the Chrome of a machine ignores `--load-extension`, which the tests use to load the build: the extension
is then blocked (`ERR_BLOCKED_BY_CLIENT`) and every test waits for its limit. The tests need Chrome for Testing. Selenium
Manager downloads it when no Chrome is installed (the GitLab image, a machine without Chrome); the GitHub runner has
Chrome, so its job downloads Chrome for Testing and gives its path in `CHROME_BINARY`, which the tests use when it is
set. The start of the tests fails at once, with the address of the page, when the extension is not loaded.

## The browsers

`make browsers` lists the supported browsers, `make browser-remove ID=<id>` and `make browser-add ID=<id> LABEL="<label>" MANIFEST=manifests/<id>.json` change them.
The build, the zips and the CI follow `browsers.json`.

## The languages

The texts are sources like the rest: one nested file for each language, `src/locales/<code>.json`, with the texts grouped
by page or by theme.

```json
{ "about": { "links": "Links", "profiles": "Profiles" } }
```

The pages read a text by its path: `t('about.links')`. The build checks the files and writes them twice, where each reader
wants them:

- `locales/<code>.json` for the pages: the same nested file, on one line;
- `_locales/<code>/messages.json` for the browser ([chrome.i18n](https://developer.chrome.com/docs/extensions/reference/api/i18n)),
  with only the texts that the manifest names: the browsers want that flat format, with `"default_locale": "en"` in the
  manifest. The name and the description of the extension are texts too (`ext.name` and `ext.description`, written as
  `__MSG_ext_name__` and `__MSG_ext_description__` in `manifests/base.json`: the path, with `_` between its parts), so a
  store shows them in the language of the person.

A name is made of letters, digits, `_`, `@` and `-`. The code of a file is the one of the browsers, with an underscore
(`en_GB`, `pt_BR`, `zh_CN`).

English is the default language, the one of the stores. The others are translations: only English and French were checked by
a person, and the list (`languages.ts`) marks the rest as not checked.

- **Translator**: the pages read the texts with `t('path')` from `src/shared/i18n.ts`, which is
  [`@zairakai/js-i18n`](https://www.npmjs.com/package/@zairakai/js-i18n) over the files above: a replacement is written
  `:name` in the text (`t('about.version', { version })`), and a count picks a form
  (`{0} none | {1} one | [2,*] :count`, `t('items', 3)`). A path that no file has gives the path itself.
- **Detection**: with the setting on "Follow the browser", the language is the closest one to the one of the browser's
  interface (the code, then the language without the region, then the default one).
- **Choice**: the browser cannot change language while the extension runs, and a browser that is not set up well would
  impose its language. So the setting (Settings, Language) lists the languages of the extension, and the page changes at
  once, without a reload: the file of the chosen language is read, and a text that it lacks is shown in the default
  language. The setting is shown as soon as there are two languages. The page follows with its `lang` and `dir`
  attributes and a notice for a translation that nobody who speaks the language has checked.

Adding a language is two things, nothing else:

1. a file in `src/locales`, named with the code of the language (copy the one of `en`);
2. a line in `src/locales/languages.ts`: the code, the name in its own language, the direction (`ltr` or `rtl`) and
   `reviewed` (`false` until a person who speaks the language has checked the texts).

The build checks the languages (`tools/locales.mjs`) and stops with the list of what is wrong:

- every language of the list has a file and every file is in the list;
- the files are valid JSON, made of groups and texts, with allowed names;
- no language has a text that the default one does not have, and the code and the manifest ask for no text that the
  default language lacks;
- every text of the default language is used (by `t('path')`, `__MSG_name__` or a path built like
  `` `appearance.${key}` ``), so that no text ships for nothing.

A language that lacks some texts is not an error: the build warns and lists them, and the extension shows them in the
default language. The notice links to the form of a translation issue and to the file on GitHub: the address of the repository is
`TRANSLATION_REPOSITORY` in `src/shared/links.ts`, and the notice has no link when it is empty.

## The themes

Light and dark come with `@zairakai/mithril-scss`. A theme is built on one of them (its base) and only says what it
changes, so adding one is small:

1. a line in `src/shared/themes.ts`: the `id` and the `base` (`light` or `dark`);
2. its name in `src/locales/<language>.json`: `appearance.theme.<id>`;
3. a call of the `theme` mixin in `src/styles/_themes.scss`, with the tokens that change (`primary`, `surface`...).

The page carries `data-theme` (the base) and `data-skin` (the theme). The choice in Settings, Appearance lists the themes
of the file, and "Follow the system" stays light or dark. The modes for the colour vision and the contrast apply over any
theme.

## The debug log

Off by default: `log('what happened')` from `src/shared/log.ts` writes nothing until the setting is turned on (Settings,
Debug log). Its view is always in the navigation. A page without a console that can be reached (a background script, a
devtools page) logs there, and the options page shows it. An extension that does not need it removes the view, the route
and the setting.
