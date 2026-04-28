// Simple test runner for GameLoop
const fs = require('fs');

// Mock browser globals
global.window = {};
global.document = {};
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = (callback) => setTimeout(callback, 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);
global.window.cancelAnimationFrame = global.cancelAnimationFrame;
global.console = console;

// Mock module system for browser-style scripts
global.module = { exports: {} };

// Load and evaluate interfaces
eval(fs.readFileSync('scripts/core/interfaces.js', 'utf8'));
const { GameState, PerformanceMode, GameConfig, GameError } = module.exports;

// Reset module.exports
module.exports = {};

// Load and evaluate Vector2
eval(fs.readFileSync('scripts/core/vector2.js', 'utf8'));
const Vector2 = module.exports;

// Reset module.exports
module.exports = {};

// Load and evaluate GameLoop
eval(fs.readFileSync('scripts/core/game-loop.js', 'utf8'));
const GameLoop = module.exports;

// Simple test framework
class SimpleTest {
    constructor() {
        this.passed = 0;
        this.failed = 0;
    }

    test(name, testFn) {
        try {
            testFn();
            console.log(`✓ ${name}`);
            this.passed++;
        } catch (error) {
            console.error(`✗ ${name}: ${error.message}`);
            this.failed++;
        }
    }

    assert(condition, message) {
        if (!condition) {
            throw new Error(message);
        }
    }

    assertEqual(actual, expected, message) {
        if (actual !== expected) {
            throw new Error(`${message}: expected ${expected}, got ${actual}`);
        }
    }

    summary() {
        console.log(`\nTest Results: ${this.passed} passed, ${this.failed} failed`);
        return this.failed === 0;
    }
}

// Mock GameEngine
class MockGameEngine {
    constructor() {
        this.inputManager = { update: () => {} };
        this.stateManager = { 
            update: () => {}, 
            render: () => {} 
        };
        this.renderer = { 
            clear: () => {},
            ctx: null,
            canvas: null
        };
        this.performanceMonitor = {
            applyLowPerformanceSettings: () => {},
            applyHighPerformanceSettings: () => {},
            showNotification: () => {}
        };
        this.errorHandler = {
            handleError: () => {}
        };
    }
    
    getCurrentState() { return 'PLAYING'; }
}

// Run tests
const test = new SimpleTest();

console.log('Running GameLoop Tests...\n');

test.test('GameLoop initialization', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    test.assertEqual(gameLoop.getTargetFPS(), 60, 'Default target FPS should be 60');
    test.assertEqual(gameLoop.getCurrentFPS(), 0, 'Initial FPS should be 0');
    test.assert(!gameLoop.isPerformanceDegraded(), 'Performance should not be degraded initially');
});

test.test('GameLoop start/stop', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    // Test initial state
    let stats = gameLoop.getLoopStats();
    test.assert(!stats.isRunning, 'GameLoop should not be running initially');
    
    // Test start
    gameLoop.start();
    stats = gameLoop.getLoopStats();
    test.assert(stats.isRunning, 'GameLoop should be running after start');
    
    // Test stop
    gameLoop.stop();
    stats = gameLoop.getLoopStats();
    test.assert(!stats.isRunning, 'GameLoop should not be running after stop');
});

test.test('Frame time calculation', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    const frameTime = gameLoop.getFrameTime();
    const expectedFrameTime = 1000 / 60; // 16.67ms for 60 FPS
    
    test.assertEqual(frameTime, expectedFrameTime, 'Frame time should be correct for 60 FPS');
});

test.test('Execution phases tracking', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    const phases = gameLoop.getExecutionPhases();
    test.assert(!phases.input && !phases.update && !phases.render, 'All phases should be false initially');
    
    // Test individual phase execution
    gameLoop.executeInputPhase(16.67);
    let updatedPhases = gameLoop.getExecutionPhases();
    test.assert(updatedPhases.input, 'Input phase should be true after execution');
    
    gameLoop.executeUpdatePhase(16.67);
    updatedPhases = gameLoop.getExecutionPhases();
    test.assert(updatedPhases.update, 'Update phase should be true after execution');
    
    gameLoop.executeRenderPhase(0.5);
    updatedPhases = gameLoop.getExecutionPhases();
    test.assert(updatedPhases.render, 'Render phase should be true after execution');
});

test.test('Loop statistics', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    const stats = gameLoop.getLoopStats();
    
    test.assert(typeof stats.isRunning === 'boolean', 'Stats should include isRunning');
    test.assert(typeof stats.currentFPS === 'number', 'Stats should include currentFPS');
    test.assert(typeof stats.averageFPS === 'number', 'Stats should include averageFPS');
    test.assert(typeof stats.targetFPS === 'number', 'Stats should include targetFPS');
    test.assert(typeof stats.frameTime === 'number', 'Stats should include frameTime');
    test.assert(typeof stats.degradationDetected === 'boolean', 'Stats should include degradationDetected');
    test.assert(typeof stats.executionPhases === 'object', 'Stats should include executionPhases');
});

test.test('Performance degradation detection', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    // Simulate low FPS by directly setting the history
    gameLoop.fpsHistory = [25, 28, 22, 26, 24]; // All below 30 FPS threshold
    
    // Manually trigger performance check
    const currentTime = performance.now();
    gameLoop.lastPerformanceCheck = currentTime - 2000; // Force check
    gameLoop.checkPerformanceDegradation(currentTime);
    
    test.assert(gameLoop.isPerformanceDegraded(), 'Performance degradation should be detected');
});

const gameLoopSuccess = test.summary();

// ---------------------------------------------------------------------------
// Run Pipe Property Tests
// ---------------------------------------------------------------------------
console.log('\n--- Pipe Property Tests ---\n');

const vm = require('vm');

const pipeSandbox = {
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

function loadScriptInSandbox(filePath) {
    const code = require('fs').readFileSync(filePath, 'utf8');
    pipeSandbox.module = { exports: {} };
    vm.runInNewContext(code, pipeSandbox);
    return pipeSandbox.module.exports;
}

loadScriptInSandbox('scripts/core/interfaces.js');
Object.assign(pipeSandbox, pipeSandbox.module.exports);

loadScriptInSandbox('scripts/core/vector2.js');
pipeSandbox.Vector2 = pipeSandbox.module.exports;

loadScriptInSandbox('scripts/objects/pipe.js');
const pipeExports = pipeSandbox.module.exports;
pipeSandbox.Pipe = pipeExports.Pipe;
pipeSandbox.PipeSystem = pipeExports.PipeSystem;

const pipeTestExports = loadScriptInSandbox('scripts/tests/pipe-property-test.js');
const pipeResult = pipeTestExports.runPipePropertyTests();

// ---------------------------------------------------------------------------
// Run Collision Property Tests
// ---------------------------------------------------------------------------
console.log('\n--- Collision Property Tests ---\n');

loadScriptInSandbox('scripts/systems/collision-system.js');
pipeSandbox.CollisionSystem = pipeSandbox.module.exports;

const collisionTestExports = loadScriptInSandbox('scripts/tests/collision-property-test.js');
const collisionResult = collisionTestExports.runCollisionPropertyTests();

// ---------------------------------------------------------------------------
// Run Collision Unit Tests
// ---------------------------------------------------------------------------
console.log('\n--- Collision Unit Tests ---\n');

const collisionUnitTestExports = loadScriptInSandbox('scripts/tests/collision-unit-test.js');
const collisionUnitResult = collisionUnitTestExports.runCollisionUnitTests();

// ---------------------------------------------------------------------------
// Run Audio System Unit Tests
// ---------------------------------------------------------------------------
console.log('\n--- Audio System Unit Tests ---\n');

// Load AudioSystem dependencies into sandbox
loadScriptInSandbox('scripts/systems/audio-system.js');
pipeSandbox.AudioSystem = pipeSandbox.module.exports;

// Inject Web Audio API mocks into the sandbox so the test file can use them
pipeSandbox.MockGainNode = class MockGainNode {
    constructor() {
        this.gain = {
            value: 1.0,
            exponentialRampToValueAtTime: function(value, time) {
                this._rampValue = value;
                this._rampTime = time;
            }
        };
        this._connections = [];
    }
    connect(node) { this._connections.push(node); return node; }
};

pipeSandbox.MockBufferSource = class MockBufferSource {
    constructor() {
        this.buffer = null;
        this.onended = null;
        this._started = false;
        this._stopped = false;
        this._connections = [];
    }
    connect(node) { this._connections.push(node); return node; }
    start() { this._started = true; if (this.onended) setTimeout(this.onended, 10); }
    stop() { this._stopped = true; }
};

pipeSandbox.MockConvolverNode = class MockConvolverNode {
    constructor() {
        this.buffer = null;
        this._connections = [];
    }
    connect(node) { this._connections.push(node); return node; }
};

pipeSandbox.MockAudioBuffer = class MockAudioBuffer {
    constructor(channels, length, sampleRate) {
        this.numberOfChannels = channels;
        this.length = length;
        this.sampleRate = sampleRate;
        this._data = Array.from({ length: channels }, () => new Float32Array(length));
    }
    getChannelData(channel) { return this._data[channel]; }
};

const _SandboxMockGainNode = pipeSandbox.MockGainNode;
const _SandboxMockBufferSource = pipeSandbox.MockBufferSource;
const _SandboxMockConvolverNode = pipeSandbox.MockConvolverNode;
const _SandboxMockAudioBuffer = pipeSandbox.MockAudioBuffer;

pipeSandbox.MockAudioContext = class MockAudioContext {
    constructor() {
        this.state = 'running';
        this.currentTime = 0;
        this.sampleRate = 44100;
        this.destination = { _type: 'destination' };
        this._closed = false;
    }
    createGain() { return new _SandboxMockGainNode(); }
    createBufferSource() { return new _SandboxMockBufferSource(); }
    createConvolver() { return new _SandboxMockConvolverNode(); }
    createBuffer(channels, length, sampleRate) { return new _SandboxMockAudioBuffer(channels, length, sampleRate); }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    close() { this._closed = true; return Promise.resolve(); }
};

const audioTestExports = loadScriptInSandbox('scripts/tests/audio-system-test.js');
const audioResult = audioTestExports.runAudioSystemTests();

// ---------------------------------------------------------------------------
// Run Score Property Tests
// ---------------------------------------------------------------------------
console.log('\n--- Score Property Tests ---\n');

// Mock localStorage in the sandbox for Node.js
const _localStorageStore = {};
pipeSandbox.localStorage = {
    getItem(key) { return Object.prototype.hasOwnProperty.call(_localStorageStore, key) ? _localStorageStore[key] : null; },
    setItem(key, value) { _localStorageStore[key] = String(value); },
    removeItem(key) { delete _localStorageStore[key]; },
    clear() { Object.keys(_localStorageStore).forEach(k => delete _localStorageStore[k]); }
};

// Mock GameEvents (ScoreManager emits events but tests don't need them)
pipeSandbox.GameEvents = { emit: () => {} };

loadScriptInSandbox('scripts/systems/score-manager.js');
pipeSandbox.ScoreManager = pipeSandbox.module.exports;

const scorePropertyTestExports = loadScriptInSandbox('scripts/tests/score-property-test.js');
const scorePropertyResult = scorePropertyTestExports.runScorePropertyTests();

// ---------------------------------------------------------------------------
// Run Score Unit Tests
// ---------------------------------------------------------------------------
console.log('\n--- Score Unit Tests ---\n');

const scoreUnitTestExports = loadScriptInSandbox('scripts/tests/score-unit-test.js');
const scoreUnitResult = scoreUnitTestExports.runScoreUnitTests();

// ---------------------------------------------------------------------------
// Run Asset Property Tests
// ---------------------------------------------------------------------------
console.log('\n--- Asset Property Tests ---\n');

// Inject browser API mocks into the sandbox for AssetManager
pipeSandbox.Image = function () {
    this.onload = null;
    this.onerror = null;
    this._src = '';
};
Object.defineProperty(pipeSandbox.Image.prototype, 'src', {
    set(url) {
        this._src = url;
        const self = this;
        if (url && url.includes('fail')) {
            setTimeout(() => { if (self.onerror) self.onerror(new Error('Mock load error')); }, 0);
        } else {
            setTimeout(() => { if (self.onload) self.onload(); }, 0);
        }
    },
    get() { return this._src; }
});

const _mockCanvasCtx = {
    fillStyle: '', font: '', textAlign: '', textBaseline: '',
    fillRect() {}, fillText() {}, toDataURL() { return 'data:image/png;base64,mock'; }
};
pipeSandbox.document = {
    createElement(tag) {
        if (tag === 'canvas') {
            return {
                width: 0, height: 0,
                getContext() { return _mockCanvasCtx; },
                toDataURL() { return 'data:image/png;base64,mock'; }
            };
        }
        return {};
    }
};

loadScriptInSandbox('scripts/systems/asset-manager.js');
pipeSandbox.AssetManager = pipeSandbox.module.exports;

const assetPropertyTestExports = loadScriptInSandbox('scripts/tests/asset-property-test.js');

// The asset tests are async; run them and wait before reporting overall result
const assetPropertyPromise = assetPropertyTestExports.runAssetPropertyTests();

assetPropertyPromise.then((assetPropertyResult) => {

    // ---------------------------------------------------------------------------
    // Run Error Handler Unit Tests
    // ---------------------------------------------------------------------------
    console.log('\n--- Error Handler Unit Tests ---\n');

    // Mock window/document/navigator/CustomEvent for ErrorHandler in Node.js
    const _errorHandlerSandbox = {
        window: {
            addEventListener: () => {},
            dispatchEvent: () => {},
            location: { href: 'http://localhost/' },
            StorageManager: null,
            game: null
        },
        document: {
            createElement: () => ({
                style: {},
                textContent: '',
                appendChild: () => {},
                parentNode: null
            }),
            body: {
                appendChild: () => {}
            }
        },
        navigator: { userAgent: 'Node.js test runner' },
        CustomEvent: class CustomEvent {
            constructor(type, opts) { this.type = type; this.detail = opts && opts.detail; }
        },
        console: console,
        setTimeout,
        clearTimeout,
        Date,
        performance: { now: () => Date.now() },
        module: { exports: {} },
        exports: {}
    };

    const _localStorageStoreEH = {};
    _errorHandlerSandbox.localStorage = {
        getItem(key) { return Object.prototype.hasOwnProperty.call(_localStorageStoreEH, key) ? _localStorageStoreEH[key] : null; },
        setItem(key, value) { _localStorageStoreEH[key] = String(value); },
        removeItem(key) { delete _localStorageStoreEH[key]; },
        clear() { Object.keys(_localStorageStoreEH).forEach(k => delete _localStorageStoreEH[k]); },
        get length() { return Object.keys(_localStorageStoreEH).length; },
        key(i) { return Object.keys(_localStorageStoreEH)[i] || null; }
    };

    function loadScriptInEHSandbox(filePath) {
        const code = require('fs').readFileSync(filePath, 'utf8');
        _errorHandlerSandbox.module = { exports: {} };
        require('vm').runInNewContext(code, _errorHandlerSandbox);
        return _errorHandlerSandbox.module.exports;
    }

    // Load dependencies
    const ifaceExports = loadScriptInEHSandbox('scripts/core/interfaces.js');
    Object.assign(_errorHandlerSandbox, ifaceExports);

    loadScriptInEHSandbox('scripts/systems/error-handler.js');
    _errorHandlerSandbox.ErrorHandler = _errorHandlerSandbox.module.exports;

    loadScriptInEHSandbox('scripts/systems/storage-manager.js');
    _errorHandlerSandbox.StorageManager = _errorHandlerSandbox.module.exports;

    const errorHandlerTestExports = loadScriptInEHSandbox('scripts/tests/error-handler-unit-test.js');
    const errorHandlerResult = errorHandlerTestExports.runErrorHandlerUnitTests();

    // ---------------------------------------------------------------------------
    // Run Viewport Integration Tests
    // ---------------------------------------------------------------------------
    console.log('\n--- Viewport Integration Tests ---\n');

    const _viewportSandbox = {
        window: {
            addEventListener: () => {},
            removeEventListener: () => {},
            ontouchstart: undefined
        },
        document: {
            addEventListener: () => {},
            removeEventListener: () => {},
            body: { style: {} },
            fullscreenElement: null,
            webkitFullscreenElement: null,
            mozFullScreenElement: null,
            msFullscreenElement: null
        },
        navigator: {
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
            maxTouchPoints: 0,
            hardwareConcurrency: 4,
            deviceMemory: 8
        },
        console: console,
        setTimeout,
        clearTimeout,
        Date,
        performance: { now: () => Date.now() },
        module: { exports: {} },
        exports: {}
    };

    function loadScriptInViewportSandbox(filePath) {
        const code = require('fs').readFileSync(filePath, 'utf8');
        _viewportSandbox.module = { exports: {} };
        require('vm').runInNewContext(code, _viewportSandbox);
        return _viewportSandbox.module.exports;
    }

    // Load dependencies
    const viewportIfaceExports = loadScriptInViewportSandbox('scripts/core/interfaces.js');
    Object.assign(_viewportSandbox, viewportIfaceExports);

    const viewportManagerExports = loadScriptInViewportSandbox('scripts/systems/viewport-manager.js');
    _viewportSandbox.ViewportManager = viewportManagerExports.ViewportManager;

    loadScriptInViewportSandbox('scripts/systems/mobile-optimizer.js');
    _viewportSandbox.MobileOptimizer = _viewportSandbox.module.exports;

    const viewportTestExports = loadScriptInViewportSandbox('scripts/tests/viewport-integration-test.js');
    const viewportResult = viewportTestExports.runViewportIntegrationTests();

    // ---------------------------------------------------------------------------
    // Run Performance Tests
    // ---------------------------------------------------------------------------
    console.log('\n--- Performance Tests ---\n');

    const _perfSandbox = {
        window: {},
        document: {
            createElement: () => ({ style: {}, textContent: '', appendChild: () => {}, parentNode: null }),
            body: { appendChild: () => {} }
        },
        navigator: {
            userAgent: 'Node.js test runner',
            hardwareConcurrency: 4,
            deviceMemory: 8
        },
        performance: { now: () => Date.now() },
        console: console,
        setTimeout,
        clearTimeout,
        Date,
        module: { exports: {} },
        exports: {}
    };

    function loadScriptInPerfSandbox(filePath) {
        const code = require('fs').readFileSync(filePath, 'utf8');
        _perfSandbox.module = { exports: {} };
        require('vm').runInNewContext(code, _perfSandbox);
        return _perfSandbox.module.exports;
    }

    // Load dependencies
    const perfIfaceExports = loadScriptInPerfSandbox('scripts/core/interfaces.js');
    Object.assign(_perfSandbox, perfIfaceExports);

    loadScriptInPerfSandbox('scripts/core/vector2.js');
    _perfSandbox.Vector2 = _perfSandbox.module.exports;

    loadScriptInPerfSandbox('scripts/systems/performance-monitor.js');
    _perfSandbox.PerformanceMonitor = _perfSandbox.module.exports;

    loadScriptInPerfSandbox('scripts/systems/particle-system.js');
    const perfParticleExports = _perfSandbox.module.exports;
    _perfSandbox.Particle = perfParticleExports.Particle;
    _perfSandbox.ParticleSystem = perfParticleExports.ParticleSystem;

    const perfTestExports = loadScriptInPerfSandbox('scripts/tests/performance-test.js');
    const perfResult = perfTestExports.runPerformanceTests();

    // ---------------------------------------------------------------------------
    // Run Browser Compatibility Tests
    // ---------------------------------------------------------------------------
    console.log('\n--- Browser Compatibility Tests ---\n');

    const { execSync } = require('child_process');
    let compatResult = { success: true };
    try {
        execSync('node scripts/tests/browser-compatibility-test.js', { stdio: 'inherit' });
    } catch (e) {
        compatResult = { success: false };
    }

    const overallSuccess = gameLoopSuccess && pipeResult.success && collisionResult.success && collisionUnitResult.success && audioResult.success && scorePropertyResult.success && scoreUnitResult.success && assetPropertyResult.success && errorHandlerResult.success && viewportResult.success && perfResult.success && compatResult.success;
    process.exit(overallSuccess ? 0 : 1);
}).catch((err) => {
    console.error('Asset property tests threw an unexpected error:', err);
    process.exit(1);
});