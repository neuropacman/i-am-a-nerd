# 🤓 I Am A Nerd

A playful hub for my daily online games (Wordle, Connections, Worldle, …).

- Click a card to open the game in a new tab — it's automatically marked **done** for today.
- Progress bar + 🔥 streak (days in a row with at least one game played).
- 💬 A personal message bubble up top. Edit [`message.txt`](message.txt) on GitHub and commit — the site updates in about a minute.
- The game list lives in [`games.js`](games.js) — edit it on GitHub to add or remove games. Play history is saved in your browser.

Plain HTML/CSS/JS — no build step.

## On iPhone

Open the site in Safari → Share → **Add to Home Screen**. It launches full-screen with its own 🤓 icon.
Note: the home-screen app keeps its own saved data, separate from Safari's.

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

Pushing to `master` deploys via GitHub Actions ([`.github/workflows/pages.yml`](.github/workflows/pages.yml)).
One-time setup: repo **Settings → Pages → Source: GitHub Actions**.
