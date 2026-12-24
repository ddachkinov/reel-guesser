# ReelGuesser

A geography game you swipe like Shorts. See a photo, swipe up, tap the globe.

    npm install
    npm run dev -- --host   # open the network URL on your phone
    npm test

## How it plays

- Swipe or tap sideways for more clues: photo, fact, outline. Each new one costs 150 of the 1,000 points.
- Swipe up for the globe. Drag to spin, pinch to zoom, tap to answer. The first tap is final.
- Points fall with distance to the nearest border, reaching zero at 5,000 km. Anywhere inside the country is a full score.
- The next country comes up by itself, or waits for a swipe if "Continue automatically" is off.
- A recap appears after every five rounds.
- On a keyboard: arrow keys to move, mouse to tap the globe.

## Where things are

- `src/game/rules.js`: feed order, scoring and state (pure, tested)
- `src/game/atlas.js`: country shapes and distances
- `src/ui/Feed.jsx`: the swipe feed
- `src/ui/GlobeStage.jsx`: the globe (MapLibre GL, no tile server or API key)
- `src/data/countries.js`: the countries. To add one, supply a photo, a fact and its numeric ISO code.

Map data: Natural Earth via world-atlas. Photos: Unsplash, credited on screen.
