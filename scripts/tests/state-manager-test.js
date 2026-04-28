/**
 * Flappy Kiro - StateManager Unit Tests
 * Tests for enhanced state management with transitions and animations
 */

// Mock game engine for testing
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

// Test suite
function runStateManagerTests() {
    console.log('Running StateManager Enhanced Tests...\n');
    
    let testsPassed = 0;
    let testsFailed = 0;
    
    function test(name, testFn) {
        try {
            testFn();
            console.log(`✓ ${name}`);
            testsPassed++;
        } catch (error) {
            console.error(`✗ ${name}: ${error.message}`);
            testsFailed++;
        }
    }
    
    // Test 1: StateManager initialization
    test('StateManager initialization with enhanced properties', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        
        if (!stateManager.gameEngine) throw new Error('Game engine not set');
        if (stateManager.transitionDuration !== GameConfig.TRANSITION_DURATION) {
            throw new Error('Transition duration not set correctly');
        }
        if (stateManager.transitionType !== 'fade') throw new Error('Default transition type not set');
        if (stateManager.deathAnimationDuration !== 1000) throw new Error('Death animation duration not set');
    });
    
    // Test 2: State registration and initialization
    test('State registration and initialization', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        if (!stateManager.states.has(GameState.LOADING)) throw new Error('Loading state not registered');
        if (!stateManager.states.has(GameState.MENU)) throw new Error('Menu state not registered');
        if (!stateManager.states.has(GameState.PLAYING)) throw new Error('Playing state not registered');
        if (!stateManager.states.has(GameState.PAUSED)) throw new Error('Paused state not registered');
        if (!stateManager.states.has(GameState.GAME_OVER)) throw new Error('Game Over state not registered');
        
        if (stateManager.getCurrentState() !== GameState.LOADING) {
            throw new Error('Initial state should be LOADING');
        }
    });
    
    // Test 3: Enhanced state transitions
    test('Enhanced state transitions with animation types', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        // Test fade transition
        stateManager.setState(GameState.MENU, 'fade');
        if (stateManager.getCurrentState() !== GameState.MENU) throw new Error('State not changed to MENU');
        if (stateManager.getTransitionType() !== 'fade') throw new Error('Transition type not set to fade');
        if (!stateManager.isInTransition()) throw new Error('Should be in transition');
        
        // Test death transition
        stateManager.setState(GameState.PLAYING);
        stateManager.triggerGameOver();
        if (stateManager.getCurrentState() !== GameState.GAME_OVER) throw new Error('State not changed to GAME_OVER');
        if (stateManager.getTransitionType() !== 'death') throw new Error('Transition type not set to death');
    });
    
    // Test 4: Transition progress calculation
    test('Transition progress calculation', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.MENU, 'fade');
        
        // Initial progress should be 0
        if (stateManager.getTransitionProgress() !== 0) {
            throw new Error('Initial transition progress should be 0');
        }
        
        // Simulate time passing
        stateManager.update(150); // Half of 300ms transition
        const progress = stateManager.getTransitionProgress();
        if (progress < 0.4 || progress > 0.6) {
            throw new Error(`Progress should be around 0.5, got ${progress}`);
        }
    });
    
    // Test 5: Death animation timing
    test('Death animation timing and completion', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.PLAYING);
        stateManager.triggerGameOver();
        
        if (!stateManager.isInTransition()) throw new Error('Should be in death transition');
        
        // Simulate death animation duration
        stateManager.update(1000); // Full death animation
        
        if (stateManager.isInTransition()) throw new Error('Death animation should be complete');
        if (stateManager.getCurrentState() !== GameState.GAME_OVER) {
            throw new Error('Should be in GAME_OVER state after death animation');
        }
    });
    
    // Test 6: Pause/Resume functionality
    test('Pause and resume functionality', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.PLAYING);
        
        // Test pause
        stateManager.pauseGame();
        if (stateManager.getCurrentState() !== GameState.PAUSED) {
            throw new Error('Game should be paused');
        }
        
        // Test resume
        stateManager.resumeGame();
        if (stateManager.getCurrentState() !== GameState.PLAYING) {
            throw new Error('Game should be resumed to playing');
        }
    });
    
    // Test 7: Input handling with ESC key
    test('ESC key handling for pause/resume', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        // Test ESC in playing state
        stateManager.setState(GameState.PLAYING);
        const escEvent = new InputEvent(InputType.KEYBOARD, 'Escape');
        stateManager.handleInput(escEvent);
        
        if (stateManager.getCurrentState() !== GameState.PAUSED) {
            throw new Error('ESC should pause the game');
        }
        
        // Test ESC in paused state
        stateManager.handleInput(escEvent);
        if (stateManager.getCurrentState() !== GameState.PLAYING) {
            throw new Error('ESC should resume the game');
        }
    });
    
    // Test 8: Menu to Playing transition (300ms requirement)
    test('Menu to Playing transition timing (Requirement 7.2)', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.MENU);
        
        // Simulate first action
        const clickEvent = new InputEvent(InputType.MOUSE, null, new Vector2(100, 100));
        stateManager.handleInput(clickEvent);
        
        if (stateManager.getCurrentState() !== GameState.PLAYING) {
            throw new Error('Should transition to PLAYING on first action');
        }
        
        if (!stateManager.isInTransition()) {
            throw new Error('Should be in transition');
        }
        
        if (stateManager.getTransitionType() !== 'fade') {
            throw new Error('Should use fade transition');
        }
    });
    
    // Test 9: Game Over to Menu transition (Requirement 7.4)
    test('Game Over to Menu restart (Requirement 7.4)', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        stateManager.setState(GameState.GAME_OVER);
        
        // Simulate restart input
        const restartEvent = new InputEvent(InputType.KEYBOARD, 'Space');
        stateManager.handleInput(restartEvent);
        
        if (stateManager.getCurrentState() !== GameState.MENU) {
            throw new Error('Should return to MENU from GAME_OVER');
        }
    });
    
    // Test 10: Transition visual effects rendering
    test('Transition visual effects rendering', () => {
        const mockEngine = new MockGameEngine();
        const stateManager = new StateManager(mockEngine);
        stateManager.init();
        
        // Test that render doesn't throw errors during transitions
        stateManager.setState(GameState.MENU, 'fade');
        stateManager.render(mockEngine.renderer, 1.0);
        
        stateManager.triggerGameOver();
        stateManager.render(mockEngine.renderer, 1.0);
        
        // If we get here without throwing, the test passes
    });
    
    console.log(`\nTest Results: ${testsPassed} passed, ${testsFailed} failed\n`);
    
    if (testsFailed > 0) {
        throw new Error(`${testsFailed} tests failed`);
    }
    
    return { passed: testsPassed, failed: testsFailed };
}

// Export for Node.js testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runStateManagerTests };
}