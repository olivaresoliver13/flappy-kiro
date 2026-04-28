/**
 * Flappy Kiro - Enhanced Test Runner
 * Runs all unit tests including StateManager enhancements
 */

const fs = require('fs');
const path = require('path');

// Mock browser globals for Node.js
global.window = { DEBUG_MODE: false };
global.document = {
    getElementById: () => null,
    addEventListener: () => {},
    createElement: () => ({ style: {} })
};
global.console = console;
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = (callback) => setTimeout(callback, 16);

// Load game modules
function loadScript(scriptPath) {
    const fullPath = path.join(__dirname, scriptPath);
    const content = fs.readFileSync(fullPath, 'utf8');
    
    // Create a clean module context
    const moduleContext = { exports: {} };
    global.module = moduleContext;
    
    // Evaluate the script
    eval(content);
    
    return moduleContext.exports;
}

// Load core modules
const Vector2 = loadScript('scripts/core/vector2.js');
const interfaces = loadScript('scripts/core/interfaces.js');
console.log('Loaded interfaces:', Object.keys(interfaces));
console.log('State class:', interfaces.State);
const { GameState, GameConfig, InputType, InputEvent, State } = interfaces;

// Make classes available globally for StateManager
global.GameState = GameState;
global.GameConfig = GameConfig;
global.InputType = InputType;
global.InputEvent = InputEvent;
global.State = State;
global.Vector2 = Vector2;

// Load system modules
loadScript('scripts/systems/state-manager.js');

// Simple test framework
class TestRunner {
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

    getResults() {
        return { passed: this.passed, failed: this.failed };
    }
}

// Mock GameEngine for StateManager tests
class MockGameEngine {
    constructor() {
        this.canvas = { width: 800, height: 600 };
        this.ctx = {
            fillStyle: '',
            font: '',
            textAlign: '',
            lineWidth: 0,
            strokeStyle: '',
            fillRect: () => {},
            fillText: () => {},
            strokeText: () => {},
            save: () => {},
            restore: () => {},
            translate: () => {}
        };
        this.renderer = {
            ctx: this.ctx,
            canvas: this.canvas,
            clear: () => {}
        };
    }
}

// Run StateManager tests
function runStateManagerTests() {
    console.log('Running StateManager Enhanced Tests...\n');
    
    const test = new TestRunner();
    
    // Test 1: StateManager initialization
    test.test('StateManager initialization with enhanced properties', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        
        test.assert(stateManager.gameEngine, 'Game engine should be set');
        test.assertEqual(stateManager.transitionDuration, GameConfig.TRANSITION_DURATION, 'Transition duration should match config');
        test.assertEqual(stateManager.transitionType, 'fade', 'Default transition type should be fade');
        test.assertEqual(stateManager.deathAnimationDuration, 1000, 'Death animation duration should be 1000ms');
    });
    
    // Test 2: State registration
    test.test('State registration and initialization', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        test.assert(stateManager.states.has(GameState.LOADING), 'Loading state should be registered');
        test.assert(stateManager.states.has(GameState.MENU), 'Menu state should be registered');
        test.assert(stateManager.states.has(GameState.PLAYING), 'Playing state should be registered');
        test.assert(stateManager.states.has(GameState.PAUSED), 'Paused state should be registered');
        test.assert(stateManager.states.has(GameState.GAME_OVER), 'Game Over state should be registered');
        
        test.assertEqual(stateManager.getCurrentState(), GameState.LOADING, 'Initial state should be LOADING');
    });
    
    // Test 3: Enhanced state transitions
    test.test('Enhanced state transitions with animation types', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        // Test fade transition
        stateManager.setState(GameState.MENU, 'fade');
        test.assertEqual(stateManager.getCurrentState(), GameState.MENU, 'State should change to MENU');
        test.assertEqual(stateManager.getTransitionType(), 'fade', 'Transition type should be fade');
        test.assert(stateManager.isInTransition(), 'Should be in transition');
        
        // Test death transition
        stateManager.setState(GameState.PLAYING);
        stateManager.triggerGameOver();
        test.assertEqual(stateManager.getCurrentState(), GameState.GAME_OVER, 'State should change to GAME_OVER');
        test.assertEqual(stateManager.getTransitionType(), 'death', 'Transition type should be death');
    });
    
    // Test 4: Transition progress
    test.test('Transition progress calculation', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.MENU, 'fade');
        
        // Initial progress should be 0
        test.assertEqual(stateManager.getTransitionProgress(), 0, 'Initial transition progress should be 0');
        
        // Simulate time passing
        stateManager.update(150); // Half of 300ms transition
        const progress = stateManager.getTransitionProgress();
        test.assert(progress > 0.4 && progress < 0.6, `Progress should be around 0.5, got ${progress}`);
    });
    
    // Test 5: Death animation
    test.test('Death animation timing and completion', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.PLAYING);
        stateManager.triggerGameOver();
        
        test.assert(stateManager.isInTransition(), 'Should be in death transition');
        
        // Simulate death animation duration
        stateManager.update(1000); // Full death animation
        
        test.assert(!stateManager.isInTransition(), 'Death animation should be complete');
        test.assertEqual(stateManager.getCurrentState(), GameState.GAME_OVER, 'Should be in GAME_OVER state');
    });
    
    // Test 6: Pause/Resume functionality
    test.test('Pause and resume functionality', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.PLAYING);
        
        // Test pause
        stateManager.pauseGame();
        test.assertEqual(stateManager.getCurrentState(), GameState.PAUSED, 'Game should be paused');
        
        // Test resume
        stateManager.resumeGame();
        test.assertEqual(stateManager.getCurrentState(), GameState.PLAYING, 'Game should be resumed');
    });
    
    // Test 7: ESC key handling
    test.test('ESC key handling for pause/resume', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        // Test ESC in playing state
        stateManager.setState(GameState.PLAYING);
        const escEvent = new InputEvent(InputType.KEYBOARD, 'Escape');
        stateManager.handleInput(escEvent);
        
        test.assertEqual(stateManager.getCurrentState(), GameState.PAUSED, 'ESC should pause the game');
        
        // Test ESC in paused state
        stateManager.handleInput(escEvent);
        test.assertEqual(stateManager.getCurrentState(), GameState.PLAYING, 'ESC should resume the game');
    });
    
    // Test 8: Menu to Playing transition (Requirement 7.2)
    test.test('Menu to Playing transition timing (Requirement 7.2)', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.MENU);
        
        // Simulate first action
        const clickEvent = new InputEvent(InputType.MOUSE, null, new Vector2(100, 100));
        stateManager.handleInput(clickEvent);
        
        test.assertEqual(stateManager.getCurrentState(), GameState.PLAYING, 'Should transition to PLAYING on first action');
        test.assert(stateManager.isInTransition(), 'Should be in transition');
        test.assertEqual(stateManager.getTransitionType(), 'fade', 'Should use fade transition');
    });
    
    // Test 9: Game Over to Menu transition (Requirement 7.4)
    test.test('Game Over to Menu restart (Requirement 7.4)', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.GAME_OVER);
        
        // Simulate restart input
        const restartEvent = new InputEvent(InputType.KEYBOARD, 'Space');
        stateManager.handleInput(restartEvent);
        
        test.assertEqual(stateManager.getCurrentState(), GameState.MENU, 'Should return to MENU from GAME_OVER');
    });
    
    // Test 10: Transition visual effects rendering
    test.test('Transition visual effects rendering', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        // Test that render doesn't throw errors during transitions
        stateManager.setState(GameState.MENU, 'fade');
        stateManager.render(mockEngine.renderer, 1.0);
        
        stateManager.triggerGameOver();
        stateManager.render(mockEngine.renderer, 1.0);
        
        // If we get here without throwing, the test passes
        test.assert(true, 'Rendering should not throw errors');
    });
    
    return test.getResults();
}

// Run all tests
async function runAllTests() {
    console.log('='.repeat(60));
    console.log('FLAPPY KIRO - ENHANCED STATE MANAGER TEST SUITE');
    console.log('='.repeat(60));
    
    let totalPassed = 0;
    let totalFailed = 0;
    
    try {
        // Run StateManager tests
        const stateManagerResults = runStateManagerTests();
        totalPassed += stateManagerResults.passed;
        totalFailed += stateManagerResults.failed;
        
    } catch (error) {
        console.error('Test execution failed:', error.message);
        totalFailed++;
    }
    
    console.log('='.repeat(60));
    console.log('FINAL RESULTS');
    console.log('='.repeat(60));
    console.log(`Total Tests Passed: ${totalPassed}`);
    console.log(`Total Tests Failed: ${totalFailed}`);
    console.log(`Success Rate: ${totalPassed > 0 ? Math.round((totalPassed / (totalPassed + totalFailed)) * 100) : 0}%`);
    
    if (totalFailed === 0) {
        console.log('\n🎉 ALL STATE MANAGER TESTS PASSED! 🎉');
        console.log('\nStateManager enhancements successfully implemented:');
        console.log('✓ Enhanced transition animations with 300ms timing');
        console.log('✓ Death animation with visual effects');
        console.log('✓ ESC key pause/resume functionality');
        console.log('✓ Proper state transition flow (Menu → Playing → Game Over → Menu)');
        console.log('✓ Visual transition indicators and effects');
        process.exit(0);
    } else {
        console.log(`\n❌ ${totalFailed} TEST(S) FAILED`);
        process.exit(1);
    }
}

// Run tests
runAllTests();