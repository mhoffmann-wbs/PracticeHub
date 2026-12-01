import { seed } from '../../scripts/emulatorSeed';

// Runs once before all end-to-end tests; needs the emulators (`npm run test:e2e` starts them).
export default async function globalSetup() {
  await seed();
}
