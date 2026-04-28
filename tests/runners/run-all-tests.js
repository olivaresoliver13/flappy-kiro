/**
 * Flappy Kiro - Comprehensive Test Runner
 * Runs all unit tests and property-based tests
 */
'use strict';

const fs = require('fs');
const vm = require('vm');

/**
 * Create a fresh sandbox with all core game modules loaded.
 * Each call returns an independent sandbox so test files with
 * duplicate class names (e.g. MockGameEngine) don't conflict.
 */
function createSandboxWithCoreModules() {
    const sandbox = {
        window: { DEBUG_MODE: false },
        document: {
            getElementById: () => null,
            querySelector: () => null,
            addEventListener: () => {},
            removeEventListener: () => {},
            body: { style: {}, classList: { add: () => {}, remove: () => {} } }
        },
        navigator: { userAgent: 'Node.js' },
        performance: { now: () => Date.now() },
        requestAnimationFrame: (cb) => setTimeout(cb, 16),
        console: console,
        setTimeout,
        clearTimeout,
        localStorage: { getItem: () => null, setItem: () => {} },
        CustomEvent: class CustomEvent { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
        EventTarget: class EventTarget { addEventListener() {} dispatchEvent() {} },
        module: { exports: {} },
        exports: {}
    };

    // Expose sandbox itself as 'global' so tests that do global.X = Y work
    sandbox.global = sandbox;

    function loadInto(filePath) {
        const code = fs.readFileSync(filePath, 'utf8');
        sandbox.module = { exports: {} };
        vm.runInNewContext(code, sandbox);
        const exp = sandbox.module.exports;
        if (typeof exp === 'function' && exp.name) {
            sandbox[exp.name] = exp;
        } else if (exp && typeof exp === 'object' && exp !== null) {
            Object.assign(sandbox, exp);
        }
        return exp;
    }

    loadInto('scripts/core/vector2.js');
    loadInto('scripts/core/interfaces.js');
    loadInto('scripts/core/game-loop.js');
    loadInto('scripts/systems/physics-system.js');
    loadInto('scripts/core/game-events.js');
    loadInto('scripts/systems/state-manager.js');
    loadInto('scripts/systems/input-manager.js');
    loadInto('scripts/objects/player.js');

    return { sandbox, loadInto };
}

/**
 * Run a named test function from a test file.
 */
function runTestFile(testPath, exportedFnName) {
    const { sandbox, loadInto } = createSandboxWithCoreModules();
    const testExports = loadInto(testPath);
    const fn = testExports[exportedFnName] || sandbox[exportedFnName];
    if (typeof fn !== 'function') {
        throw new Error(`Test function '${exportedFnName}' not found in ${testPath}`);
    }
    return fn();
}

// Results tracking
let totalPassed = 0;
let totalFailed = 0;

function runSuite(name, testPath, exportedFnName) {
    console.log('\n' + '='.repeat(60));
    console.log(`  ${name}`);
    console.log('='.repeat(60));
    try {
        const result = runTestFile(testPath, exportedFnName);
        if (result && typeof result === 'object') {
            const passed = typeof result.passed === 'number' ? result.passed : 0;
            const total = typeof result.total === 'number' ? result.total
                        : typeof result.failed === 'number' ? passed + result.failed
                        : passed;
            const failed = total - passed;
            totalPassed += passed;
            totalFailed += failed;
        } else if (result === true) {
            totalPassed++;
        } else if (result === false) {
            totalFailed++;
        }
    } catch (err) {
        console.error(`Suite error: ${err.message}`);
        totalFailed++;
    }
}

/** GameLoop unit tests are async, handle separately */
async function runGameLoopUnitTests() {
    console.log('\n' + '='.repeat(60));
    console.log('  GameLoop Unit Tests');
    console.log('='.repeat(60));
    const { sandbox, loadInto } = createSandboxWithCoreModules();
    loadInto('scripts/tests/gameloop-test.js');
    const testsObj = sandbox.tests;
    if (!testsObj) {
        console.error('GameLoop tests object not found');
        totalFailed++;
        return;
    }
    const success = await testsObj.runTests();
    totalPassed += testsObj.passed;
    totalFailed += testsObj.failed;
}

async function main() {
    await runGameLoopUnitTests();

    runSuite('GameLoop Property Tests',
        'scripts/tests/gameloop-property-test.js', 'runGameLoopPropertyTests');

    runSuite('Physics System Unit Tests',
        'scripts/tests/physics-system-test.js', 'runPhysicsSystemTests');

    runSuite('Physics Property Tests',
        'scripts/tests/physics-property-test.js', 'runPhysicsPropertyTests');

    runSuite('StateManager Tests',
        'scripts/tests/state-manager-test.js', 'runStateManagerTests');

    runSuite('Game Flow Integration Tests',
        'scripts/tests/game-flow-integration-test.js', 'runGameFlowIntegrationTests');

    runSuite('InputManager Tests',
        'scripts/tests/input-manager-test.js', 'runInputManagerTests');

    runSuite('Player Tests',
        'scripts/tests/player-test.js', 'runPlayerTests');

    console.log('\n' + '='.repeat(60));
    console.log('FINAL RESULTS');
    console.log('='.repeat(60));
    console.log(`Total Passed: ${totalPassed}`);
    console.log(`Total Failed: ${totalFailed}`);

    if (totalFailed === 0) {
        console.log('\n✓ ALL TESTS PASSED');
        process.exit(0);
    } else {
        console.log(`\n✗ ${totalFailed} TEST(S) FAILED`);
        process.exit(1);
    }
}

main().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
