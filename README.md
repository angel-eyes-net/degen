# Degen

A private, offline diary for the things you do to yourself, good and bad.

Degen tracks drinking, weed, other substances, nicotine, gambling, training,
food, drinks, sleep, intimacy and mood. Log single entries or run a whole
session or bender, combine any activities together, and look back at how
often you have done what. An anatomy view shows where each substance or
activity acts on the body, including its side effects. Daily rites, XP and
deeds keep you coming back. The look is a dark, grimy horror-RPG ambience.

## Your data

Everything stays in your browser's localStorage on your device. Nothing is
sent anywhere. Use the backup option in the app to copy your data out and
restore it later (for example when switching phones or browsers). Clearing
site data deletes your log.

## Run locally

    cd degen
    python3 -m http.server

Then open http://localhost:8000.

## Publish with GitHub Pages

1. Push this repository to GitHub.
2. In the repository, go to Settings -> Pages -> Source and choose
   "GitHub Actions".
3. The included workflow (`.github/workflows/pages.yml`) deploys the site on
   every push to `main`. The URL looks like `https://<user>.github.io/degen/`.

## Install on your phone

Open the Pages URL on your phone, then:

- iPhone (Safari): Share -> Add to Home Screen.
- Android (Chrome): menu -> Install app (or Add to Home screen).

It then opens full screen like a native app and works offline.

## Disclaimer

Degen is a personal log, not medical advice. Substance information is
general and may be incomplete. If you or someone else is in danger, call
112 (or your local emergency number).
