/**
 * GameLoop Unit Tests
 * Tests for the GameLoop class functionality
 */

// Mock dependencies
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

// Test suite
class GameLoopTests {
    constructor() {
        this.tests = [];
        this.passed = 0;
        this.failed = 0;
    }

    addTest(name, testFn) {
        this.tests.push({ name, testFn });
    }

    async runTests() {
        console.log('Running GameLoop Tests...\n');
        
        for (const test of this.tests) {
            try {
                await test.testFn();
                console.log(`✓ ${test.name}`);
                this.passed++;
            } catch (error) {
                console.error(`✗ ${test.name}: ${error.message}`);
                this.failed++;
            }
        }
        
        console.log(`\nTest Results: ${this.passed} passed, ${this.failed} failed`);
        return this.failed === 0;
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

    assertGreaterThan(actual, expected, message) {
        if (actual <= expected) {
            throw new Error(`${message}: expected ${actual} > ${expected}`);
        }
    }
}

// Initialize tests
const tests = new GameLoopTests();

// Test 1: GameLoop initialization
tests.addTest('GameLoop initialization', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    tests.assertEqual(gameLoop.getTargetFPS(), 60, 'Default target FPS should be 60');
    tests.assertEqual(gameLoop.getCurrentFPS(), 0, 'Initial FPS should be 0');
    tests.assert(!gameLoop.isPerformanceDegraded(), 'Performance should not be degraded initially');
    
    const phases = gameLoop.getExecutionPhases();
    tests.assert(!phases.input && !phases.update && !phases.render, 'All phases should be false initially');
});

// Test 2: GameLoop start/stop
tests.addTest('GameLoop start/stop', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    // Test start
    gameLoop.start();
    const stats = gameLoop.getLoopStats();
    tests.assert(stats.isRunning, 'GameLoop should be running after start');
    
    // Test stop
    gameLoop.stop();
    const statsAfterStop = gameLoop.getLoopStats();
    tests.assert(!statsAfterStop.isRunning, 'GameLoop should not be running after stop');
});

// Test 3: Frame time calculation
tests.addTest('Frame time calculation', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    const frameTime = gameLoop.getFrameTime();
    const expectedFrameTime = 1000 / 60; // 16.67ms for 60 FPS
    
    tests.assertEqual(frameTime, expectedFrameTime, 'Frame time should be correct for 60 FPS');
});

// Test 4: Execution phases validation
tests.addTest('Execution phases validation', async () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    // Mock the execution methods to track calls
    let inputCalled = false;
    let updateCalled = false;
    let renderCalled = false;
    
    const originalExecuteInput = gameLoop.executeInputPhase;
    const originalExecuteUpdate = gameLoop.executeUpdatePhase;
    const originalExecuteRender = gameLoop.executeRenderPhase;
    
    gameLoop.executeInputPhase = function(deltaTime) {
        inputCalled = true;
        return originalExecuteInput.call(this, deltaTime);
    };
    
    gameLoop.executeUpdatePhase = function(deltaTime) {
        tests.assert(inputCalled, 'Input phase should be called before update phase');
        updateCalled = true;
        return originalExecuteUpdate.call(this, deltaTime);
    };
    
    gameLoop.executeRenderPhase = function(alpha) {
        renderCalled = true;
        return originalExecuteRender.call(this, alpha);
    };
    
    // Simulate one loop iteration
    gameLoop.executeInputPhase(16.67);
    gameLoop.executeUpdatePhase(16.67);
    gameLoop.executeRenderPhase(0.5);
    
    tests.assert(inputCalled, 'Input phase should be executed');
    tests.assert(updateCalled, 'Update phase should be executed');
    tests.assert(renderCalled, 'Render phase should be executed');
});

// Test 5: Performance degradation detection
tests.addTest('Performance degradation detection', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    // Simulate low FPS by manipulating FPS history
    gameLoop.fpsHistory = [25, 28, 22, 26, 24]; // All below 30 FPS threshold
    
    // Trigger performance check
    gameLoop.checkPerformanceDegradation(performance.now());
    
    tests.assert(gameLoop.isPerformanceDegraded(), 'Performance degradation should be detected');
});

// Test 6: FPS monitoring
tests.addTest('FPS monitoring', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    // Add some FPS history
    gameLoop.fpsHistory = [58, 60, 59, 61, 60];
    
    const avgFPS = gameLoop.getAverageFPS();
    tests.assertGreaterThan(avgFPS, 55, 'Average FPS should be calculated correctly');
});

// Test 7: Loop statistics
tests.addTest('Loop statistics', () => {
    const mockEngine = new MockGameEngine();
    const gameLoop = new GameLoop(mockEngine);
    
    const stats = gameLoop.getLoopStats();
    
    tests.assert(typeof stats.isRunning === 'boolean', 'Stats should include isRunning');
    tests.assert(typeof stats.currentFPS === 'number', 'Stats should include currentFPS');
    tests.assert(typeof stats.averageFPS === 'number', 'Stats should include averageFPS');
    tests.assert(typeof stats.targetFPS === 'number', 'Stats should include targetFPS');
    tests.assert(typeof stats.frameTime === 'number', 'Stats should include frameTime');
    tests.assert(typeof stats.degradationDetected === 'boolean', 'Stats should include degradationDetected');
    tests.assert(typeof stats.executionPhases === 'object', 'Stats should include executionPhases');
});

// Run tests if in Node.js environment
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { GameLoopTests, tests };
} else if (typeof window !== 'undefined') {
    // Run tests in browser
    window.runGameLoopTests = () => tests.runTests();
    console.log('GameLoop tests loaded. Run window.runGameLoopTests() to execute.');
}