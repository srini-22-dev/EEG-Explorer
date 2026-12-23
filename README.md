# EEG Explorer

A browser-based EEG teaching simulator for medical students and neurology residents. It draws a live, scrolling record with clinical paper speed and sensitivity, using 10-20 montages, with normal rhythms, sleep, variants, artifacts, epileptiform discharges and seizures that you switch on and off.

**[Open the simulator](https://srini-22-dev.github.io/EEG-Explorer/)**: it runs in the browser, with nothing to install.

Every trace is simulated. It is for education only, not for reading a patient's EEG, diagnosis or treatment.

## What you can do

- Change montage, sensitivity, paper speed and filters.
- Toggle patterns and read what each one is and when you see it.
- Follow the tutorial and the lessons, or take the quiz.
- See the 3D head, the FFT spectrum and per-channel bands.
- Share a link that opens the same settings and patterns.

## Run it locally

You need Node.js 24 and pnpm 11.

```bash
pnpm install
pnpm run dev
```

This opens <http://localhost:5173>.

## Checks

```bash
pnpm run typecheck
pnpm --filter @workspace/scripts run validate
```

`validate` checks the generated signal against [INFORMING-KNOWLEDGE.md](INFORMING-KNOWLEDGE.md), the clinical facts the simulator must keep true. It takes more than ten minutes.

A push to `main` publishes the site through GitHub Actions.

## Credits

3D head scan: "Infinite" by Lee Perry-Smith ([Triplegangers](https://www.triplegangers.com)), licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), adapted for this app.
