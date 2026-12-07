# Stridewise — Run Form Studio

Stridewise is a browser-first mock running-form analyzer. It includes a sensor connection flow, three-second calibration, live session screen, form analysis, and locally saved session summaries. Sensor transport is isolated behind `SensorProvider`, so the UI and analysis layer can later use a BLE implementation without changing their contracts.

## Run locally

```bash
pnpm install
pnpm dev
```

Open the local Next.js address printed in the terminal. The app is currently a web app; it does not require Expo Go. All four mock sensors connect through the Sensors screen. Choose a mock profile beside the Start a session button, then complete calibration and run for at least 30 seconds before ending a session.

## Tests

```bash
pnpm test
```

Tests generate reproducible 60-second sessions for every profile and check expected rules, balanced-form behavior, and hand-calculated asymmetry and fatigue changes.

## Add a mock profile

1. Add a `ProfileId` and a `Profile` object in `src/mock/profiles.ts`.
2. Set the profile's baseline cadence, contact knee bend, shin angle, impact, ground-contact duration, left/right scaling, and fatigue flag.
3. Add a matching expected-rule assertion in `src/analysis/metrics.test.ts`.
4. If the profile needs a new recommendation, add its thresholds to `src/analysis/thresholds.ts` and its rule/copy to `src/analysis/rules.ts`.

The seeded generator lives in `src/mock/gaitGenerator.ts`; `generateSession(seconds, profileId, seed)` produces deterministic samples and stride metrics for tests and analysis.

## Plug in BLE sensors later

Implement `SensorProvider` in `src/sensors/BleSensorProvider.ts` (currently an explicit stub). Keep the `SensorInfo`, `Sample`, and callback contracts in `src/sensors/SensorProvider.ts`. The UI currently instantiates `MockSensorProvider` in `components/stridewise-app.tsx`; selecting the BLE implementation there is the single transport switch. Analysis functions in `src/analysis` remain pure TypeScript and do not depend on React or a transport. Native BLE support will require a custom native build and is not available in the current web preview.

## Local data

Only session summaries and recommendation text are saved in this browser's local storage through Zustand persist. Raw sensor samples are not stored. Clearing browser site data removes the saved session history.
