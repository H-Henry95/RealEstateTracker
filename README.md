# Real Estate Tracker

A client-side real estate showing and offer tracker for agents and buyers.

**Live demo:** https://real-estate-tracker-woad.vercel.app

## Features

- Track properties, client details, list prices, and property notes
- Switch between agent and buyer views
- Log showings with dates, ratings, and feedback
- Compare up to four properties side by side
- Manage offer status, amounts, and dates in a visual pipeline
- Search properties by address or neighborhood
- Persist records in browser `localStorage`

## Tech stack

- React 19
- Vite 5
- JavaScript (JSX)
- Browser local storage; no backend required

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

The production output is generated in `dist/`.

## Project structure

```text
index.html                 Application shell
src/main.jsx               React entry point
real-estate-tracker.jsx    Dashboard and application logic
vite.config.js             Vite configuration
```

## Data and privacy

Property, showing, and offer data stays in the current browser. Clearing browser storage removes the saved records. No account, database, or external data service is configured.
