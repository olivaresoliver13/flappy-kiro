/**
 * Flappy Kiro - Browser Compatibility Tests
 * Pruebas de compatibilidad entre navegadores para funcionalidad principal
 * Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5
 */

const assert = require('assert');
const vm = require('vm');
const fs = require('fs');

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

/**
 * Creates a minimal browser-like sandbox for a given browser profile.
 * @param {object} profile - Browser profile overrides
 */
function createBrowserSandbox(profile = {}) {
    const ua = profile.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/90.0.0.0';
    const maxTouchPoints = profile.maxTouchPoints !== undefined ? profile.maxTouchPoints : 0;
    const hasAudioContext = profile.hasAudioContext !== undefined ? profile.hasAudioContext : true;
    const hasWebkitAudioContext = profile.hasWebkitAudioContext !== undefined ? profile.hasWebkitAudioContext : false;
    const hasRAF = profile.hasRAF !== undefined ? profile.hasRAF : true;
    const hasPerformanceNow = profile.hasPerformanceNow !== undefined ? profile.hasPerformanceNow : true;
    const localStorageBlocked = profile.localStorageBlocked || false;
    const hasTouchStart = profile.hasTouchStart || false;

    const store = {};
    const mockLocalStorage = localStorageBlocked
        ? {
            setItem: () => { const e = new Error('SecurityError'); e.name = 'SecurityError'; throw e; },
            getItem: () => null,
            removeItem: () => {},
            clear: () => {}
          }
        : {
            setItem: (k, v) => { store[k] = v; },
            getItem: (k) => store[k] !== undefined ? store[k] : null,
            removeItem: (k) => { delete store[k]; },
            clear: () => { Object.keys(store).forEach(k => delete store[k]); },
            get length() { return Object.keys(store).length; },
            key: (i) => Object.keys(store)[i] || null
          };

    const mockCanvas = {
        getContext: (type) => type === '2d' ? { fillRect: () => {}, fillText: () => {} } : null,
        style: {}
    };

    const mockDiv = { style: {} };

    const sandbox = {
        window: {},
        navigator: {
            userAgent: ua,
            maxTouchPoints: maxTouchPoints,
            msMaxTouchPoints: 0
        },
        document: {
            createElement: (tag) => {
                if (tag === 'canvas') return mockCanvas;
                if (tag === 'div') return mockDiv;
                return { style: {} };
            },
            body: { appendChild: () => {}, style: {} }
        },
        localStorage: mockLocalStorage,
        performance: hasPerformanceNow ? { now: () => Date.now() } : undefined,
        console: { log: () => {}, warn: () => {}, error: () => {} },
        setTimeout,
        clearTimeout,
        Date,
        module: { exports: {} },
        exports: {}
    };

    // Set window to itself so compatibility layer can use window.X
    sandbox.window = sandbox;

    if (hasRAF) {
        sandbox.requestAnimationFrame = (cb) => setTimeout(cb, 16);
        sandbox.cancelAnimationFrame = (id) => clearTimeout(id);
        sandbox.window.requestAnimationFrame = sandbox.requestAnimationFrame;
        sandbox.window.cancelAnimationFrame = sandbox.cancelAnimationFrame;
    }

    if (hasAudioContext) {
        sandbox.AudioContext = class MockAudioContext {};
        sandbox.window.AudioContext = sandbox.AudioContext;
    }

    if (hasWebkitAudioContext) {
        sandbox.webkitAudioContext = class MockWebkitAudioContext {};
        sandbox.window.webkitAudioContext = sandbox.webkitAudioContext;
    }

    if (hasPerformanceNow) {
        sandbox.window.performance = sandbox.performance;
    }

    if (hasTouchStart) {
        sandbox.window.ontouchstart = null;
        sandbox.ontouchstart = null;
    }

    sandbox.window.localStorage = mockLocalStorage;
    sandbox.window.navigator = sandbox.navigator;

    return sandbox;
}

/**
 * Loads CompatibilityLayer into a sandbox and returns the class.
 */
function loadCompatibilityLayer(sandbox) {
    const code = fs.readFileSync('scripts/systems/compatibility-layer.js', 'utf8');
    sandbox.module = { exports: {} };
    vm.runInNewContext(code, sandbox);
    return sandbox.module.exports;
}

// ── Browser Profiles ──────────────────────────────────────────────────────────

const BROWSER_PROFILES = {
    chrome90: {
        name: 'Chrome 90+ (desktop)',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.93 Safari/537.36',
        hasAudioContext: true,
        hasWebkitAudioContext: false,
        hasRAF: true,
        hasPerformanceNow: true,
        maxTouchPoints: 0,
        localStorageBlocked: false,
        hasTouchStart: false
    },
    firefox88: {
        name: 'Firefox 88+ (desktop)',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:88.0) Gecko/20100101 Firefox/88.0',
        hasAudioContext: true,
        hasWebkitAudioContext: false,
        hasRAF: true,
        hasPerformanceNow: true,
        maxTouchPoints: 0,
        localStorageBlocked: false,
        hasTouchStart: false
    },
    safari14: {
        name: 'Safari 14+ (webkit prefix)',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Safari/605.1.15',
        hasAudioContext: false,
        hasWebkitAudioContext: true,
        hasRAF: true,
        hasPerformanceNow: true,
        maxTouchPoints: 0,
        localStorageBlocked: false,
        hasTouchStart: false
    },
    edge90: {
        name: 'Edge 90+ (Chromium-based)',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.93 Safari/537.36 Edg/90.0.818.56',
        hasAudioContext: true,
        hasWebkitAudioContext: false,
        hasRAF: true,
        hasPerformanceNow: true,
        maxTouchPoints: 0,
        localStorageBlocked: false,
        hasTouchStart: false
    },
    chromeMobile: {
        name: 'Chrome Mobile (Android)',
        userAgent: 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.91 Mobile Safari/537.36',
        hasAudioContext: true,
        hasWebkitAudioContext: false,
        hasRAF: true,
        hasPerformanceNow: true,
        maxTouchPoints: 5,
        localStorageBlocked: false,
        hasTouchStart: true
    },
    safariMobile: {
        name: 'Safari Mobile (iOS)',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
        hasAudioContext: false,
        hasWebkitAudioContext: true,
        hasRAF: true,
        hasPerformanceNow: true,
        maxTouchPoints: 5,
        localStorageBlocked: false,
        hasTouchStart: true
    }
};

// ── Tests ─────────────────────────────────────────────────────────────────────

console.log('\nBrowser Compatibility Tests\n');

// ── 1. Canvas 2D support detection ───────────────────────────────────────────
console.log('1. Canvas 2D support detection');

Object.values(BROWSER_PROFILES).forEach(profile => {
    test(`canvas2d detected in ${profile.name}`, () => {
        const sandbox = createBrowserSandbox(profile);
        const CompatibilityLayer = loadCompatibilityLayer(sandbox);
        const cl = new CompatibilityLayer();
        cl.init();
        assert.strictEqual(cl.getCapabilities().canvas2d, true,
            `canvas2d should be true in ${profile.name}`);
    });
});

test('canvas2d is false when canvas.getContext returns null', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    sandbox.document.createElement = (tag) => {
        if (tag === 'canvas') return { getContext: () => null, style: {} };
        return { style: {} };
    };
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().canvas2d, false);
});

// ── 2. requestAnimationFrame availability ─────────────────────────────────────
console.log('\n2. requestAnimationFrame availability');

Object.values(BROWSER_PROFILES).forEach(profile => {
    test(`rAF detected in ${profile.name}`, () => {
        const sandbox = createBrowserSandbox(profile);
        const CompatibilityLayer = loadCompatibilityLayer(sandbox);
        const cl = new CompatibilityLayer();
        cl.init();
        assert.strictEqual(cl.getCapabilities().requestAnimationFrame, true,
            `requestAnimationFrame should be true in ${profile.name}`);
    });
});

test('rAF polyfill applied when missing', () => {
    const sandbox = createBrowserSandbox({ ...BROWSER_PROFILES.chrome90, hasRAF: false });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.applyPolyfills();
    assert.strictEqual(typeof sandbox.window.requestAnimationFrame, 'function',
        'polyfill should add requestAnimationFrame to window');
});

test('rAF detected as true after polyfill', () => {
    const sandbox = createBrowserSandbox({ ...BROWSER_PROFILES.chrome90, hasRAF: false });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().requestAnimationFrame, true,
        'requestAnimationFrame should be true after polyfill');
});

// ── 3. Web Audio API detection ────────────────────────────────────────────────
console.log('\n3. Web Audio API detection');

test('webAudio detected with standard AudioContext (Chrome/Firefox/Edge)', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    const caps = cl.getCapabilities();
    assert.strictEqual(caps.webAudio, true);
    assert.ok(caps.audioContextClass !== null, 'audioContextClass should be set');
});

test('webAudio detected with webkitAudioContext (Safari)', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.safari14);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    const caps = cl.getCapabilities();
    assert.strictEqual(caps.webAudio, true);
    assert.ok(caps.audioContextClass !== null, 'audioContextClass should resolve webkit prefix');
});

test('webAudio is false when neither AudioContext nor webkitAudioContext present', () => {
    const sandbox = createBrowserSandbox({
        ...BROWSER_PROFILES.chrome90,
        hasAudioContext: false,
        hasWebkitAudioContext: false
    });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().webAudio, false);
    assert.strictEqual(cl.getCapabilities().audioContextClass, null);
});

// ── 4. localStorage availability ──────────────────────────────────────────────
console.log('\n4. localStorage availability');

test('localStorage detected as available in normal browsers', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().localStorage, true);
});

test('localStorage detected as unavailable when blocked (SecurityError)', () => {
    const sandbox = createBrowserSandbox({ ...BROWSER_PROFILES.chrome90, localStorageBlocked: true });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().localStorage, false);
});

test('localStorage available in all supported desktop browsers', () => {
    ['chrome90', 'firefox88', 'safari14', 'edge90'].forEach(key => {
        const sandbox = createBrowserSandbox(BROWSER_PROFILES[key]);
        const CompatibilityLayer = loadCompatibilityLayer(sandbox);
        const cl = new CompatibilityLayer();
        cl.init();
        assert.strictEqual(cl.getCapabilities().localStorage, true,
            `localStorage should be available in ${BROWSER_PROFILES[key].name}`);
    });
});

// ── 5. Touch events detection ─────────────────────────────────────────────────
console.log('\n5. Touch events detection');

test('touch events detected on Chrome Mobile (maxTouchPoints > 0)', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chromeMobile);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().touchEvents, true);
});

test('touch events detected on Safari Mobile (ontouchstart + maxTouchPoints)', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.safariMobile);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().touchEvents, true);
});

test('touch events not detected on desktop Chrome (no touch)', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().touchEvents, false);
});

test('touch events detected when ontouchstart is present', () => {
    const sandbox = createBrowserSandbox({ ...BROWSER_PROFILES.chrome90, hasTouchStart: true });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().touchEvents, true);
});

// ── 6. Mobile device detection ────────────────────────────────────────────────
console.log('\n6. Mobile device detection');

const mobileUAs = [
    ['iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15'],
    ['iPad', 'Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X) AppleWebKit/605.1.15'],
    ['Android', 'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 Chrome/90.0 Mobile Safari/537.36'],
    ['webOS', 'Mozilla/5.0 (webOS/1.4.5; U; en-US) AppleWebKit/532.2'],
    ['BlackBerry', 'Mozilla/5.0 (BlackBerry; U; BlackBerry 9900; en) AppleWebKit/534.11+']
];

mobileUAs.forEach(([device, ua]) => {
    test(`isMobile detected for ${device} UA`, () => {
        const sandbox = createBrowserSandbox({ userAgent: ua });
        const CompatibilityLayer = loadCompatibilityLayer(sandbox);
        const cl = new CompatibilityLayer();
        cl.init();
        assert.strictEqual(cl.getCapabilities().isMobile, true,
            `isMobile should be true for ${device}`);
    });
});

test('isMobile is false for desktop Chrome UA', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().isMobile, false);
});

test('isMobile is false for desktop Firefox UA', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.firefox88);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().isMobile, false);
});

// ── 7. ES6 feature detection ──────────────────────────────────────────────────
console.log('\n7. ES6 feature detection');

Object.values(BROWSER_PROFILES).forEach(profile => {
    test(`ES6 detected in ${profile.name}`, () => {
        const sandbox = createBrowserSandbox(profile);
        const CompatibilityLayer = loadCompatibilityLayer(sandbox);
        const cl = new CompatibilityLayer();
        cl.init();
        assert.strictEqual(cl.getCapabilities().es6, true,
            `ES6 should be supported in ${profile.name}`);
    });
});

// ── 8. performance.now availability ──────────────────────────────────────────
console.log('\n8. performance.now availability');

Object.values(BROWSER_PROFILES).forEach(profile => {
    test(`performance.now detected in ${profile.name}`, () => {
        const sandbox = createBrowserSandbox(profile);
        const CompatibilityLayer = loadCompatibilityLayer(sandbox);
        const cl = new CompatibilityLayer();
        cl.init();
        assert.strictEqual(cl.getCapabilities().performanceNow, true,
            `performanceNow should be true in ${profile.name}`);
    });
});

test('performance.now polyfill applied when missing', () => {
    const sandbox = createBrowserSandbox({ ...BROWSER_PROFILES.chrome90, hasPerformanceNow: false });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.applyPolyfills();
    assert.strictEqual(typeof sandbox.window.performance.now, 'function',
        'polyfill should add performance.now to window');
    const t = sandbox.window.performance.now();
    assert.strictEqual(typeof t, 'number');
    assert.ok(t >= 0);
});

test('performanceNow detected as true after polyfill', () => {
    const sandbox = createBrowserSandbox({ ...BROWSER_PROFILES.chrome90, hasPerformanceNow: false });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().performanceNow, true,
        'performanceNow should be true after polyfill');
});

// ── 9. CSS transforms detection ───────────────────────────────────────────────
console.log('\n9. CSS transforms detection');

test('CSS transforms detected when transform style property exists', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    // Override createElement to return div with transform style
    sandbox.document.createElement = (tag) => {
        if (tag === 'canvas') return { getContext: (t) => t === '2d' ? {} : null, style: {} };
        return { style: { transform: '' } };
    };
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().cssTransforms, true);
});

test('CSS transforms detected with WebkitTransform (older Safari)', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.safari14);
    sandbox.document.createElement = (tag) => {
        if (tag === 'canvas') return { getContext: (t) => t === '2d' ? {} : null, style: {} };
        return { style: { WebkitTransform: '' } };
    };
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().cssTransforms, true);
});

// ── 10. Graceful degradation ──────────────────────────────────────────────────
console.log('\n10. Graceful degradation');

test('game continues (isSupported=true) when audio is unavailable', () => {
    const sandbox = createBrowserSandbox({
        ...BROWSER_PROFILES.chrome90,
        hasAudioContext: false,
        hasWebkitAudioContext: false
    });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    // Audio is optional — isSupported should still be true
    assert.strictEqual(cl.isSupported(), true,
        'game should be supported even without audio');
    assert.strictEqual(cl.getCapabilities().webAudio, false,
        'webAudio should be false');
});

test('game continues (isSupported=true) when localStorage is blocked', () => {
    const sandbox = createBrowserSandbox({ ...BROWSER_PROFILES.chrome90, localStorageBlocked: true });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.isSupported(), true,
        'game should be supported even without localStorage');
    assert.strictEqual(cl.getCapabilities().localStorage, false,
        'localStorage should be false');
});

test('unsupported features list is empty when all critical features present', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getUnsupportedFeatures().length, 0,
        'unsupported features should be empty');
});

test('unsupported features lists canvas2d when canvas is missing', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    sandbox.document.createElement = (tag) => {
        if (tag === 'canvas') return { getContext: () => null, style: {} };
        return { style: {} };
    };
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.ok(cl.getUnsupportedFeatures().includes('canvas2d'));
});

// ── 11. Minimum requirements check (isSupported) ─────────────────────────────
console.log('\n11. Minimum requirements check (isSupported)');

Object.values(BROWSER_PROFILES).forEach(profile => {
    test(`isSupported() returns true for ${profile.name}`, () => {
        const sandbox = createBrowserSandbox(profile);
        const CompatibilityLayer = loadCompatibilityLayer(sandbox);
        const cl = new CompatibilityLayer();
        cl.init();
        assert.strictEqual(cl.isSupported(), true,
            `${profile.name} should meet minimum requirements`);
    });
});

test('isSupported() returns false when canvas2d missing', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chrome90);
    sandbox.document.createElement = (tag) => {
        if (tag === 'canvas') return { getContext: () => null, style: {} };
        return { style: {} };
    };
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.isSupported(), false);
});

test('isSupported() returns false when rAF missing and polyfill not applied', () => {
    const sandbox = createBrowserSandbox({ ...BROWSER_PROFILES.chrome90, hasRAF: false });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    // Manually init without polyfills to simulate truly missing rAF
    cl._capabilities = cl._detectCapabilities.call(cl);
    cl._capabilities.requestAnimationFrame = false;
    cl._unsupportedFeatures = cl._computeUnsupportedFeatures.call(cl);
    cl._initialized = true;
    assert.strictEqual(cl.isSupported(), false);
});

// ── 12. Mobile-specific compatibility ─────────────────────────────────────────
console.log('\n12. Mobile-specific compatibility');

test('Chrome Mobile: touch + mobile UA + audio all detected correctly', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.chromeMobile);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    const caps = cl.getCapabilities();
    assert.strictEqual(caps.isMobile, true, 'should detect mobile UA');
    assert.strictEqual(caps.touchEvents, true, 'should detect touch events');
    assert.strictEqual(caps.webAudio, true, 'should detect audio');
    assert.strictEqual(cl.isSupported(), true, 'should be supported');
});

test('Safari Mobile: webkit audio + touch + mobile UA all detected correctly', () => {
    const sandbox = createBrowserSandbox(BROWSER_PROFILES.safariMobile);
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    const caps = cl.getCapabilities();
    assert.strictEqual(caps.isMobile, true, 'should detect mobile UA');
    assert.strictEqual(caps.touchEvents, true, 'should detect touch events');
    assert.strictEqual(caps.webAudio, true, 'should detect webkit audio');
    assert.ok(caps.audioContextClass !== null, 'audioContextClass should resolve webkit prefix');
    assert.strictEqual(cl.isSupported(), true, 'should be supported');
});

test('iPad UA detected as mobile', () => {
    const sandbox = createBrowserSandbox({
        userAgent: 'Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
        maxTouchPoints: 5,
        hasTouchStart: true
    });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().isMobile, true);
    assert.strictEqual(cl.getCapabilities().touchEvents, true);
});

test('Android Chrome UA detected as mobile with touch', () => {
    const sandbox = createBrowserSandbox({
        userAgent: 'Mozilla/5.0 (Linux; Android 10; SM-G975F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.91 Mobile Safari/537.36',
        maxTouchPoints: 5,
        hasTouchStart: true
    });
    const CompatibilityLayer = loadCompatibilityLayer(sandbox);
    const cl = new CompatibilityLayer();
    cl.init();
    assert.strictEqual(cl.getCapabilities().isMobile, true);
    assert.strictEqual(cl.getCapabilities().touchEvents, true);
});

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\nResults: ${passed} passed, ${failed} failed\n`);

function runBrowserCompatibilityTests() {
    return { passed, failed, success: failed === 0 };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runBrowserCompatibilityTests };
}

if (failed > 0) {
    process.exit(1);
}
