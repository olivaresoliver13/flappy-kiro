/**
 * Runner for GameLoop property-based tests (Node.js)
 */
'use strict';

const fs = require('fs');
const vm = require('vm');

// Shared sandbox context
const sandbox = {
    window: { DEBUG_MODE: false },
    document: { getElementById: () => null },
    performance: { now: () => Date.now() },
    requestAnimationFrame: (cb) => setTimeout(cb, 16),
    console: console,
    setTimeout,
    clearTimeout,
    module: { exports: {} },
    exports: {}
};

function loadScript(filePath) {
    const code = fs.readFileSync(filePath, 'utf8');
    sandbox.module = { exports: {} };
    vm.runInNewContext(code, sandbox);
    return sandbox.module.exports;
}

// Load dependencies into sandbox
loadScript('scripts/core/interfaces.js');
// Expose globals from interfaces
Object.assign(sandbox, sandbox.module.exports);

loadScript('scripts/core/game-loop.js');
sandbox.GameLoop = sandbox.module.exports;

// Load and run property tests
const testExports = loadScript('scripts/tests/gameloop-property-test.js');

const result = testExports.runGameLoopPropertyTests();
process.exit(result ? 0 : 1);
