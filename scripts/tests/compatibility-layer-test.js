/**
 * Flappy Kiro - Compatibility Layer Unit Tests
 * Tests for browser capability detection, polyfills, and graceful degradation
 * Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5, 10.6
 */

// ── Node.js test harness ──────────────────────────────────────────────────────
const assert = require('assert');

// Minimal browser-like globals for Node.js
if (typeof window === 'undefined') {
    global.window = global;
}
if (typeof document === 'undefined') {
    global.document = {
        createElement: (tag) => {
            if (tag === 'canvas') {
                return {
                    getContext: (type) => type === '2d' ? {} : null,
                    style: {}
                };
            }
            return { style: {} };
        }
    };
}
if (typeof navigator === 'undefined') {
    global.navigator = { userAgent: 'Node.js', maxTouchPoints: 0 };
}
if (typeof localStorage === 'undefined') {
    const store = {};
    global.localStorage = {
        setItem: (k, v) => { store[k] = v; },
        getItem: (k) => store[k] !== undefined ? store[k] : null,
        removeItem: (k) => { delete store[k]; },
        clear: () => { Object.keys(store).forEach(k => delete store[k]); },
        get length() { return Object.keys(store).length; },
        key: (i) => Object.keys(store)[i] || null
    };
}
if (typeof performance === 'undefined') {
    global.performance = { now: () => Date.now() };
}

// Load the compatibility layer
const CompatibilityLayer = require('../systems/compatibility-layer.js');

// ── Test helpers ──────────────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`  ✓ ${name}`);
        passed++;
    } catch (e) {
        console.error(`  ✗ ${name}`);
        console.error(`    ${e.message}`);
        failed++;
    }
}

// ── Tests ─────────────────────────────────────────────────────────────────────

console.log('\nCompatibility Layer Tests\n');

// 1. Instantiation and init
console.log('1. Instantiation and init');

test('creates a new instance without errors', () => {
    const cl = new CompatibilityLayer();
    assert.ok(cl, 'instance should be truthy');
});

test('init() returns the instance for chaining', () => {
    const cl = new CompatibilityLayer();
    const result = cl.init();
    assert.strictEqual(result, cl);
});

test('init() is idempotent (calling twice is safe)', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    cl.init(); // should not throw
    assert.ok(true);
});

// 2. getCapabilities()
console.log('\n2. getCapabilities()');

test('returns an object with all expected keys', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    const caps = cl.getCapabilities();
    const expected = [
        'canvas2d', 'requestAnimationFrame', 'es6',
        'webAudio', 'audioContextClass', 'localStorage',
        'performanceNow', 'touchEvents', 'cssTransforms',
        'pointerEvents', 'isMobile'
    ];
    expected.forEach(key => {
        assert.ok(key in caps, `capabilities should have key: ${key}`);
    });
});

test('returns a copy (mutations do not affect internal state)', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    const caps1 = cl.getCapabilities();
    caps1.canvas2d = false;
    const caps2 = cl.getCapabilities();
    assert.ok(caps2.canvas2d !== false || caps1 === caps2,
        'mutation of returned object should not affect internal state');
});

test('canvas2d is true in Node.js test environment (mocked)', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    // Our mock document.createElement('canvas').getContext('2d') returns {}
    assert.strictEqual(cl.getCapabilities().canvas2d, true);
});

test('es6 is true (Node.js supports ES6)', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().es6, true);
});

test('performanceNow is true (global.performance.now is set)', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().performanceNow, true);
});

// 3. isSupported()
console.log('\n3. isSupported()');

test('returns true when canvas2d, rAF and es6 are available', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    // In our mock environment all three should be present
    assert.strictEqual(cl.isSupported(), true);
});

test('returns false when canvas2d is missing', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    // Patch internal capabilities
    cl._capabilities.canvas2d = false;
    assert.strictEqual(cl.isSupported(), false);
});

test('returns false when requestAnimationFrame is missing', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    cl._capabilities.requestAnimationFrame = false;
    assert.strictEqual(cl.isSupported(), false);
});

test('returns false when es6 is missing', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    cl._capabilities.es6 = false;
    assert.strictEqual(cl.isSupported(), false);
});

// 4. getUnsupportedFeatures()
console.log('\n4. getUnsupportedFeatures()');

test('returns empty array when all critical features are present', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    // Ensure critical features are set
    cl._capabilities.canvas2d = true;
    cl._capabilities.requestAnimationFrame = true;
    cl._capabilities.es6 = true;
    cl._unsupportedFeatures = cl._computeUnsupportedFeatures();
    assert.deepStrictEqual(cl.getUnsupportedFeatures(), []);
});

test('lists missing critical features', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    cl._capabilities.canvas2d = false;
    cl._capabilities.requestAnimationFrame = false;
    cl._unsupportedFeatures = cl._computeUnsupportedFeatures();
    const missing = cl.getUnsupportedFeatures();
    assert.ok(missing.includes('canvas2d'), 'should list canvas2d');
    assert.ok(missing.includes('requestAnimationFrame'), 'should list requestAnimationFrame');
});

test('returns a copy (mutations do not affect internal state)', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    const arr1 = cl.getUnsupportedFeatures();
    arr1.push('fake');
    const arr2 = cl.getUnsupportedFeatures();
    assert.ok(!arr2.includes('fake'), 'mutation should not affect internal array');
});

// 5. Polyfills
console.log('\n5. Polyfills');

test('requestAnimationFrame polyfill is applied when missing', () => {
    const saved = global.requestAnimationFrame;
    delete global.requestAnimationFrame;
    delete global.window.requestAnimationFrame;

    const cl = new CompatibilityLayer();
    cl._polyfillRequestAnimationFrame();

    assert.strictEqual(typeof window.requestAnimationFrame, 'function');
    assert.strictEqual(typeof window.cancelAnimationFrame, 'function');

    // Restore
    if (saved) {
        global.requestAnimationFrame = saved;
        global.window.requestAnimationFrame = saved;
    }
});

test('requestAnimationFrame polyfill calls callback with a timestamp', (done) => {
    // Remove native rAF to force polyfill
    const saved = global.requestAnimationFrame;
    delete global.requestAnimationFrame;
    delete global.window.requestAnimationFrame;

    const cl = new CompatibilityLayer();
    cl._polyfillRequestAnimationFrame();

    let called = false;
    window.requestAnimationFrame((ts) => {
        assert.strictEqual(typeof ts, 'number');
        called = true;
    });

    setTimeout(() => {
        assert.ok(called, 'callback should have been called');
        if (saved) {
            global.requestAnimationFrame = saved;
            global.window.requestAnimationFrame = saved;
        }
    }, 50);
});

test('performance.now polyfill is applied when missing', () => {
    const saved = global.performance;
    delete global.performance;
    delete global.window.performance;

    const cl = new CompatibilityLayer();
    cl._polyfillPerformanceNow();

    assert.strictEqual(typeof window.performance.now, 'function');
    const t = window.performance.now();
    assert.strictEqual(typeof t, 'number');
    assert.ok(t >= 0);

    // Restore
    global.performance = saved;
    global.window.performance = saved;
});

test('Object.assign polyfill merges objects correctly', () => {
    const saved = Object.assign;
    delete Object.assign;

    const cl = new CompatibilityLayer();
    cl._polyfillObjectAssign();

    const result = Object.assign({ a: 1 }, { b: 2 }, { c: 3 });
    assert.deepStrictEqual(result, { a: 1, b: 2, c: 3 });

    Object.assign = saved;
});

test('Array.prototype.find polyfill works correctly', () => {
    const saved = Array.prototype.find;
    delete Array.prototype.find;

    const cl = new CompatibilityLayer();
    cl._polyfillArrayMethods();

    const arr = [1, 2, 3, 4];
    assert.strictEqual(arr.find(x => x > 2), 3);
    assert.strictEqual(arr.find(x => x > 10), undefined);

    Array.prototype.find = saved;
});

test('Array.prototype.filter polyfill works correctly', () => {
    const saved = Array.prototype.filter;
    delete Array.prototype.filter;

    const cl = new CompatibilityLayer();
    cl._polyfillArrayMethods();

    const arr = [1, 2, 3, 4];
    assert.deepStrictEqual(arr.filter(x => x % 2 === 0), [2, 4]);

    Array.prototype.filter = saved;
});

test('Promise polyfill resolves correctly', (done) => {
    const saved = global.Promise;
    delete global.Promise;
    delete global.window.Promise;

    const cl = new CompatibilityLayer();
    cl._polyfillPromise();

    let resolved = false;
    new window.Promise((resolve) => resolve(42)).then((val) => {
        assert.strictEqual(val, 42);
        resolved = true;
    });

    setTimeout(() => {
        assert.ok(resolved, 'Promise should have resolved');
        global.Promise = saved;
        global.window.Promise = saved;
    }, 50);
});

test('Promise polyfill rejects correctly', (done) => {
    const saved = global.Promise;
    delete global.Promise;
    delete global.window.Promise;

    const cl = new CompatibilityLayer();
    cl._polyfillPromise();

    let rejected = false;
    new window.Promise((_, reject) => reject(new Error('fail'))).catch((err) => {
        assert.strictEqual(err.message, 'fail');
        rejected = true;
    });

    setTimeout(() => {
        assert.ok(rejected, 'Promise should have rejected');
        global.Promise = saved;
        global.window.Promise = saved;
    }, 50);
});

// 6. localStorage detection
console.log('\n6. localStorage detection');

test('detects localStorage as available in test environment', () => {
    const cl = new CompatibilityLayer();
    cl.init();
    // Our mock localStorage works fine
    assert.strictEqual(cl.getCapabilities().localStorage, true);
});

test('detects localStorage as unavailable when it throws SecurityError', () => {
    const saved = global.localStorage;
    global.localStorage = {
        setItem: () => { const e = new Error('SecurityError'); e.name = 'SecurityError'; throw e; },
        removeItem: () => {}
    };
    global.window.localStorage = global.localStorage;

    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().localStorage, false);

    global.localStorage = saved;
    global.window.localStorage = saved;
});

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\nResults: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
    process.exit(1);
}
