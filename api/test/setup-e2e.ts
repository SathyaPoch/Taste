import { jest as jestGlobals } from '@jest/globals';

// The ESM Jest runtime does not expose the jest object as a global.
(globalThis as typeof globalThis & { jest: typeof jestGlobals }).jest = jestGlobals;
jestGlobals.setTimeout(15_000);
