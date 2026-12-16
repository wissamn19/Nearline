<p align="center">
  <img src="docs/cover.png" alt="Nearline: capture anything, and it files itself into tasks, notes and links" width="100%">
</p>

<p align="center">
  <b>Type anything. Nearline files it.</b><br>
  A quick-capture app that sorts what you type into tasks, notes and links, and reminds you when something is due.
</p>

<p align="center">
  <a href="https://wissamn19.github.io/Nearline/"><b>Live demo</b></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#roadmap">Roadmap</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-6965db">
  <img alt="Vanilla JavaScript" src="https://img.shields.io/badge/built%20with-vanilla%20JS-f7df1e">
  <img alt="No build step" src="https://img.shields.io/badge/build%20step-none-2f9e44">
  <img alt="Status: in development" src="https://img.shields.io/badge/status-in%20development-e8590c">
  <a href="https://github.com/wissamn19/Nearline/actions/workflows/tests.yml"><img alt="Tests" src="https://github.com/wissamn19/Nearline/actions/workflows/tests.yml/badge.svg"></a>
</p>

---

## Contents

- [Why Nearline](#why-nearline)
- [Features](#features)
- [Quick start](#quick-start)
- [How to use it](#how-to-use-it)
- [How it works](#how-it-works)
- [The model](#the-model)
- [Privacy](#privacy)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Credits](#credits)
- [License](#license)

## Why Nearline

Capturing a passing thought should take seconds. In most apps you first have to decide where it goes: which app, which list, which note. By the time you decide, the thought has moved on, so people end up dumping everything into their phone's notes app.

Nearline removes that step. You type, press Enter, and it files the entry for you:

- `buy milk` becomes a **task**
- `!idea for the landing page` becomes a **note**
- `https://github.com` becomes a **link**

You can get in and back to what you were doing in a few seconds, without touching the mouse.

## Features

- **One input, no menus.** Press `/` anywhere to jump to the capture bar, type, and press Enter.
- **Auto-sorting with a live preview.** A small tag in the bar shows where your text will land before you commit it.
- **A small trained model.** Links are caught by a rule and a leading `!` always makes a note. For everything else, a tiny model that runs in your browser decides between task and note. No server, no API.
- **Click a stop to choose.** Each stop on the road (Task, Note, Link) opens its own input, so you can override the sorting when you want to.
- **Fix a wrong sort in one click.** Every task and note has a **Move to** menu. Corrections are saved so they can be used to retrain the model.
- **Reminders.** Add a time like `@17:30`, `@5pm` or `@in 10m` to any entry. At that time a card appears with **Done** and **Snooze 10 min**, plus a system notification if the tab is in the background.
- **Undo for delete.** A misclick on `×` isn't final: an Undo card brings the entry back in the same place.
- **Tasks you can finish.** Checkboxes, strikethrough, and a done/total count on the Task stop.
- **A roadmap, not a list.** A winding road connects the three stops, and every new entry drives along it to its stop.
- **Private by design.** No account, no server. Everything is saved in your browser, and several tabs stay in sync.
- **Your data, your file.** Type `/export` to download your entries as a CSV.
- **Accessible details.** Keyboard-friendly controls, visible focus states, reduced-motion support, and a dark theme that follows your system.
- **A bold, colorful design** inspired by ClickUp, with light and dark themes.

## Demo

**Try it:** [wissamn19.github.io/Nearline](https://wissamn19.github.io/Nearline/)

<!-- Add a short screen recording here, for example:
![Nearline in action](docs/demo.gif)
-->

## Quick start

Nearline has no dependencies and no build step.

```bash
git clone https://github.com/wissamn19/Nearline.git
cd Nearline
```

Then open `index.html` (the landing page) in your browser, or go straight to `app.html` for the app. If you use VS Code, the **Live Server** extension gives you auto-reload while you edit.

**Test a reminder:** type `test @in 1m`, allow notifications when the browser asks, and keep the tab open.

## How to use it

### What you type

| You type | It becomes |
| --- | --- |
| `buy milk` | Task |
| `recipe from grandma` | Note (the model decides) |
| `!idea for the landing page` | Note (the `!` is removed) |
| `https://github.com` or `www.example.com` | Link |
| `call mom @17:30` | Task with a reminder at 17:30 (tomorrow, if 17:30 has already passed today) |
| `call mom @5pm` | The same, at 5 pm |
| `check the oven @in 10m` | A reminder 10 minutes from now |
| `send the report @tomorrow 9am` | A reminder tomorrow at 9:00 |
| Text typed into a stop's own input | Goes straight to that stop, no sorting |

A reminder works on any type of entry, and the reminder part is removed from the saved text. These forms are accepted:

| Form | Examples |
| --- | --- |
| A clock time, 24-hour or am/pm | `@17:30`, `@5pm`, `@5:30pm`, `@12am` |
| A wait from now, up to 7 days | `@in 10m`, `@in 2h`, `@in 1h30m`, `@in 1 hour 30 minutes` |
| A time tomorrow | `@tomorrow 9:00`, `@tomorrow 9am` |

A clock time that has already passed today means tomorrow, and the card shows the day when it isn't today. The `@` must start a word, so `me@10:30` is left alone. A time that makes no sense (`@25:00`, `@13pm`, a bare `@5`) is ignored and stays in the text. If there are several, the first valid one wins.

### Shortcuts and controls

| Action | How |
| --- | --- |
| Jump to the capture bar | `/` |
| Capture | `Enter`, or the **Capture** button |
| Capture into a specific stop | Click the stop, type, `Enter` (stays open for more) |
| Close a stop's input | `Esc` |
| Mark a task done | Tick its checkbox |
| Fix a wrong sort | The **Move to** menu on the card |
| Download your entries as CSV | Type `/export` in the capture bar, then `Enter` |
| Delete an entry | The `×` on the card. A card appears for 7 seconds with **Undo** |

## How it works

```
 type ──► classify ──► create item ──► save ──► render ──► drive to stop
            │
            ├─ URL            → link   (a rule)
            ├─ starts with !  → note   (your choice wins)
            └─ anything else  → the model: 40% task or more → task, otherwise → note
               (clicking a stop skips this step)
```

Every entry is stored as a small object:

```json
{
  "id": 1760980000000.42,
  "text": "call mom",
  "type": "task",
  "predicted": "task",
  "source": "auto",
  "status": "todo",
  "createdAt": 1760980000000,
  "remindAt": 1761000600000,
  "reminded": false
}
```

- `type` is `task`, `note` or `link`. `status` is `todo` or `done`.
- `predicted` is the first decision and `type` is the current one, so they differ once you move an item (which also sets `corrected: true`). `source` is `rule`, `manual` or `auto`.
- `remindAt` is a timestamp, or `null` when there is no reminder.
- A timer checks for due reminders every 30 seconds, and once when the page opens. `reminded` makes sure each reminder fires only once.
- The whole list is saved to `localStorage` under the key `items` after every change. If saving fails (full or blocked storage), a message tells you so.
- When you change the list in one tab, other open tabs reload it, so they never overwrite each other.

### The model

Telling a task from a note is the one decision a rule can't make, so a small logistic regression does it.

- **Features:** the text is lowercased and cut into pieces of 2, 3 and 4 characters. Each piece is hashed (FNV-1a) into one of 2048 slots, and each slot counts how often it was hit.
- **Prediction:** a weighted sum of the 2048 counts plus an intercept, passed through a sigmoid, gives the chance that the text is a task.
- **Cutoff:** 0.4 or more is a task, anything lower is a note. The value is `TASK_CUTOFF` in `rules.js`, chosen from the table that `train.py` prints.
- **Accuracy:** about 72% on task versus note, measured with cross-validation on 124 labeled examples.

To retrain:

```bash
cd ml
pip install -r requirements.txt
python train.py          # cross-validated accuracy, the mistakes, and a cutoff table
python export_model.py   # writes model.json, model.js and golden.js
python -m pytest         # data checks and Python-side tests
```

Then run the Node and browser tests (see [Tests](#tests)). Training data is `ml/data/captures.csv`, with the columns `text` and `label` (`task` or `note`). To add real examples, use `/export`, review the rows, and copy them in. The export starts with a byte-order mark so Excel reads it correctly, so read it in Python with `encoding="utf-8-sig"`, and remove the `'` that is added before any text starting with `=`, `+`, `-` or `@`.

### Project structure

```
Nearline/
├── index.html           Landing page with a live demo of the sorting
├── app.html             The app: capture bar, roadmap, reminders
├── 404.html             Page not found
├── style.css            Design tokens and styles for the landing page and the app
├── script.js            App logic: rendering, storage, reminders, capture
├── landing.js           Live "try it" demo on the landing page
├── classifier.js        Featurizer and prediction, matching the Python one
├── rules.js             Shared rules with no page code: sorting, reminder parsing, CSV
├── test.html            Browser tests: JavaScript must match Python
├── favicon.svg, favicon.ico, apple-touch-icon.png
├── tests/
│   ├── parity.test.mjs  JavaScript against Python's numbers
│   └── rules.test.mjs   Sorting, reminder and CSV rules
├── .github/workflows/
│   └── tests.yml        The automatic test run
├── ml/
│   ├── data/captures.csv   Labeled examples
│   ├── featurize.py        Text to 2048 numbers
│   ├── train.py            Cross-validated evaluation
│   ├── export_model.py     Fits the final model, writes model.json, model.js and golden.js
│   ├── model.js            The trained model the app loads: 2048 weights and an intercept
│   ├── model.json          The same model as JSON
│   ├── golden.js           Python's answers for 12 tricky inputs, used by the JS tests
│   ├── test_featurize.py   Featurizer tests
│   ├── test_data.py        Training data checks
│   └── requirements.txt    Python dependencies
├── docs/
│   ├── cover.png
│   └── social.png
├── .gitignore
├── LICENSE
└── README.md
```

### Built with

HTML, CSS (custom properties, grid, `color-mix`), and plain JavaScript. It uses SVG paths, the Web Animations API, `localStorage`, and the Notification API. There are no frameworks, libraries or build tools. The model is trained offline in Python (NumPy, pandas, scikit-learn) and ships as a plain JavaScript file.

It targets current versions of Chrome, Edge, Firefox and Safari.

### Tests

The model runs in two languages, so a silent mismatch would give wrong answers with no error. Tests guard against it, and GitHub runs them on every push (see the badge at the top).

| Where | Run it | What it checks |
| --- | --- | --- |
| Python | `cd ml && python -m pytest` | The hash, the featurizer, the exported model, and the training data (labels, duplicates, balance) |
| Node | `node --test tests/*.test.mjs` | JavaScript against the Python numbers, and the sorting, reminder and CSV rules, without a browser |
| Browser | open `test.html` | The same JavaScript checks, on the live page |

The comparison uses `ml/golden.js`, which holds Python's answers for 12 tricky inputs (typos, accents, Arabic, an emoji, extra spaces). `export_model.py` rewrites it every time you retrain, so it always matches the current model. The workflow lives in `.github/workflows/tests.yml`.

Before a retrain, run the Python tests: `test_data.py` rejects duplicate texts, unknown labels, and leftover `!` or reminder markers (`@17:30`, `@5pm`, `@in 10m`).

## Privacy

Nearline has no accounts, no analytics, and no server. Your entries are saved in your browser's `localStorage` on your device and are never sent anywhere, and the model runs in your browser too. `/export` saves a file to your own computer. The only network request the page makes is for the font from Google Fonts.

Clearing your browser's site data for the page deletes your entries.

## Troubleshooting

**My reminder didn't fire.**
Reminders only fire while the page is open in a browser tab. Check the format (for example `@17:30`, `@5pm` or `@in 10m`) and look at the time on the card: a clock time that has already passed today is set for tomorrow. Anything that isn't a valid time, like `@25:00`, is ignored.

**I don't get system notifications.**
Allow notifications for the site when asked. If you blocked them by accident, reset it from the lock icon in the address bar, under site settings. Do Not Disturb or Focus modes on your system can also hide notifications. The in-app reminder card appears either way.

**I see a "Couldn't save" message.**
Your browser refused to store the data: the storage is full, blocked, or you are in a private window. Type `/export` to keep a copy of your entries, then free some space or use a normal window.

**My entries disappeared.**
They are tied to one browser on one device. A different browser, a private window, or cleared site data starts empty.

## Roadmap

- [x] Capture, auto-sort and save locally
- [x] Task checkboxes and delete
- [x] Reminders with an in-app card and system notifications
- [x] Natural reminder times: `@5pm`, `@in 10m`, `@tomorrow 9am`
- [x] Roadmap layout with an animated road
- [x] "Move to..." action to correct a wrong sort
- [x] Export your entries as CSV with `/export`, to collect training data
- [x] A small trained text classifier to tell tasks from notes
- [ ] Retrain the model on real captures
- [ ] Export your entries as JSON
- [ ] Rebuild in React
- [ ] Desktop app with Tauri: a floating, always-on-top panel, with reminders that work while the app is closed

Ideas and bugs are tracked in [Issues](https://github.com/wissamn19/Nearline/issues).

## Contributing

Contributions are welcome. For anything bigger than a small fix, please open an issue first so we can agree on the direction.

1. Fork the repo and create a branch: `git checkout -b my-change`
2. Make your change, try it in the browser, and run the tests (see [Tests](#tests))
3. Commit with a clear message, for example `fix: keep snoozed reminders after refresh`
4. Open a pull request describing what changed and why

## Credits

- Visual style inspired by ClickUp's website
- Font: [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), under the SIL Open Font License

## License

Released under the [MIT License](LICENSE).