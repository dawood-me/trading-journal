// Single source of truth for the displayed app version.
// package.json mirrors this for Electron/installer artifacts; a test
// (tests/calc.test.js) fails if the two ever drift apart again.
export const APP_VERSION = '1.3.1';
