# Dhamma Mirror

Dhamma Mirror is a local-first reflection tool for moments when anger, grief, pressure, or uncertainty may be narrowing what you can see.

It helps you pause, notice the body, write the thought, and answer careful questions before you act.

## What this is

Dhamma Mirror is a reflection tool. It asks questions. It does not give commands, make spiritual claims, replace a meditation teacher, provide therapy, provide crisis care, or make medical decisions.

It is independent and is not affiliated with VRI, dhamma.org, SuttaCentral, or any official Vipassana organisation.

## Who it helps

- someone about to send a reactive message;
- someone trying to think clearly during grief or conflict;
- a Vipassana practitioner who wants a quiet practice companion;
- a contributor who wants to improve a restrained, local-first reflection app.

## What you can do now

- check your body before you act;
- write a reactive message into a 24-hour vault;
- work through a conflict or difficult decision;
- read simple Pali term notes;
- track practice notes locally;
- export or review your own reflections where the app supports it.

## Safety boundaries

- This is not therapy, diagnosis, treatment, crisis care, or emergency support.
- If you may harm yourself or someone else, contact a real person and emergency or crisis support now.
- Ask a qualified teacher about meditation technique.
- Ask a qualified professional for mental health, medical, legal, financial, or safety decisions.
- Dhamma Mirror runs 100% locally in your browser with no AI calls, no analytics, and no server uploads. Even so, avoid storing sensitive third-party secrets or legal records in browser localStorage.

## Run locally

```bash
git clone https://github.com/Almost-Magic/dhamma-mirror.git
cd dhamma-mirror
npm install
npm run dev
```

Then open the local URL shown by Vite, usually `http://localhost:5173`.

## Checks

```bash
npm test
npm run lint
npm run build
```

## Public demo

Public GitHub Pages evidence was checked unauthenticated on 2026-07-04:

- `https://almost-magic.github.io/dhamma-mirror/`

This confirms a reachable page, not release readiness. Review current app behaviour, sources, content licensing, safety wording, and browser QA before public promotion.

## Sources and attribution

See [ATTRIBUTION.md](ATTRIBUTION.md). Dhamma and sutta content may have separate licences from the application code. Do not copy source material into new distributions without checking those licences.

## Contributing

Good first issues:

- improve the first-screen explanation for a new user;
- add tests for the 24-hour vault and local storage behaviour;
- verify attribution links and content licences;
- add keyboard and mobile accessibility notes;
- create source-backed examples for difficult conversation prep.

## Licence

Application code is MIT. Original app text and non-code content are CC BY-NC 4.0 unless a file states otherwise or third-party attribution applies. See [LICENSE](LICENSE).
