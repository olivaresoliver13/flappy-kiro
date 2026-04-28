/**
 * Runner for Pipe property-based tests (Node.js)
 */
'use strict';

const fs = require('fs');
const vm = require('vm');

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

// Load dependencies
loadScript('scripts/core/interfaces.js');
Object.assign(sandbox, sandbox.module.exports);

loadScript('scripts/core/vector2.js');
sandbox.Vector2 = sandbox.module.exports;

loadScript('scripts/objects/pipe.js');
const pipeExports = sandbox.module.exports;
sandbox.Pipe = pipeExports.Pipe;
sandbox.PipeSystem = pipeExports.PipeSystem;

// Load and run property tests
const testExports = loadScript('scripts/tests/pipe-property-test.js');

const result = testExports.runPipePropertyTests();
process.exit(result.success ? 0 : 1);
