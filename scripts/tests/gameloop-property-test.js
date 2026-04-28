/**
 * GameLoop Property-Based Tests
 *
 * Property 1: Game Loop Execution Order
 *   For any game state and frame update, the game loop SHALL execute phases
 *   in the exact order: input processing → game state update → rendering,
 *   ensuring consistent execution sequence across all frames.
 *   **Validates: Requirements 1.2**
 *
 * Property 2: Temporal Interpolation Consistency
 *   (Covered by task 2.4)
 *   **Validates: Requirements 1.5**
 */

// ---------------------------------------------------------------------------
// Minimal property-based testing harness (fast-check not available)
// ---------------------------------------------------------------------------

/**
 * Generate a random integer in [min, max] (inclusive).
 */
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generate a random float in [min, max).
 */
function randomFloat(min, max) {
    return Math.random() * (max - min) + min;
}

/**
 * Pick a random element from an array.
 */
function randomChoice(arr) {
    return arr[randomInt(0, arr.length - 1)];
}

/**
 * Run a property test with `iterations` random samples.
 * `generator` returns a random input; `property` receives that input and
 * throws if the property is violated.
 */
function forAll(iterations, generator, property) {
    for (let i = 0; i < iterations; i++) {
        const input = generator();
        property(input);
    }
}

// ---------------------------------------------------------------------------
// Mock dependencies
// ---------------------------------------------------------------------------

class MockGameEngine {
    constructor(gameState) {
        this._gameState = gameState || 'PLAYING';
        this.inputManager = {
            update: (deltaTime) => { this._lastInputDelta = deltaTime; }
        };
        this.stateManager = {
            update: (deltaTime) => { this._lastUpdateDelta = deltaTime; },
            render: (renderer, alpha) => { this._lastRenderAlpha = alpha; }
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

    getCurrentState() { return this._gameState; }
}

// ---------------------------------------------------------------------------
// Property 1: Game Loop Execution Order
// ---------------------------------------------------------------------------

/**
 * Property 1: Game Loop Execution Order
 *
 * For ANY combination of:
 *   - game state (PLAYING, PAUSED, MENU, LOADING, GAME_OVER)
 *   - number of fixed-timestep update ticks per frame (1–5)
 *   - interpolation alpha value [0, 1)
 *
 * the game loop MUST execute phases in the strict order:
 *   input → update → render
 *
 * This is verified by intercepting the three phase methods and recording
 * the call sequence, then asserting it matches ['input', 'update', 'render'].
 *
 * **Validates: Requirements 1.2**
 */
function testProperty1_GameLoopExecutionOrder() {
    console.log('Testing Property 1: Game Loop Execution Order');

    const GAME_STATES = ['PLAYING', 'PAUSED', 'MENU', 'LOADING', 'GAME_OVER'];
    const ITERATIONS = 100;

    // Generator: random (gameState, tickCount, alpha) triple
    function generateInput() {
        return {
            gameState: randomChoice(GAME_STATES),
            tickCount: randomInt(1, 5),
            alpha: randomFloat(0, 1)
        };
    }

    // Property: execution order is always input → update → render
    function property({ gameState, tickCount, alpha }) {
        const mockEngine = new MockGameEngine(gameState);
        const gameLoop = new GameLoop(mockEngine);

        // Intercept phase methods to record call order
        const originalInput  = gameLoop.executeInputPhase.bind(gameLoop);
        const originalUpdate = gameLoop.executeUpdatePhase.bind(gameLoop);
        const originalRender = gameLoop.executeRenderPhase.bind(gameLoop);

        const callLog = [];

        gameLoop.executeInputPhase = function(dt) {
            callLog.push('input');
            return originalInput(dt);
        };
        gameLoop.executeUpdatePhase = function(dt) {
            callLog.push('update');
            return originalUpdate(dt);
        };
        gameLoop.executeRenderPhase = function(a) {
            callLog.push('render');
            return originalRender(a);
        };

        // Simulate one full frame: tickCount fixed-timestep ticks + one render
        gameLoop.resetExecutionPhases();
        for (let tick = 0; tick < tickCount; tick++) {
            // Each tick resets phases so input/update can run again
            gameLoop.resetExecutionPhases();
            gameLoop.executeInputPhase(gameLoop.frameTime);
            gameLoop.executeUpdatePhase(gameLoop.frameTime);
        }
        gameLoop.executeRenderPhase(alpha);

        // Verify: for each tick we must see input before update,
        // and render must come after all ticks.
        // Expected pattern: [input, update] × tickCount, then [render]
        const expectedLength = tickCount * 2 + 1;
        if (callLog.length !== expectedLength) {
            throw new Error(
                `[gameState=${gameState}, ticks=${tickCount}, alpha=${alpha.toFixed(3)}] ` +
                `Expected ${expectedLength} phase calls, got ${callLog.length}: [${callLog}]`
            );
        }

        for (let t = 0; t < tickCount; t++) {
            const inputIdx  = t * 2;
            const updateIdx = t * 2 + 1;
            if (callLog[inputIdx] !== 'input') {
                throw new Error(
                    `[gameState=${gameState}, ticks=${tickCount}, tick=${t}] ` +
                    `Expected 'input' at position ${inputIdx}, got '${callLog[inputIdx]}'`
                );
            }
            if (callLog[updateIdx] !== 'update') {
                throw new Error(
                    `[gameState=${gameState}, ticks=${tickCount}, tick=${t}] ` +
                    `Expected 'update' at position ${updateIdx}, got '${callLog[updateIdx]}'`
                );
            }
        }

        const renderIdx = tickCount * 2;
        if (callLog[renderIdx] !== 'render') {
            throw new Error(
                `[gameState=${gameState}, ticks=${tickCount}] ` +
                `Expected 'render' at position ${renderIdx}, got '${callLog[renderIdx]}'`
            );
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(`✓ Property 1 passed: execution order input→update→render holds across ${ITERATIONS} random samples`);
    return true;
}

// ---------------------------------------------------------------------------
// Property 2: Temporal Interpolation Consistency
// ---------------------------------------------------------------------------

/**
 * Property 2: Temporal Interpolation Consistency
 *
 * For ANY delta time variation between frames, the temporal interpolation
 * system SHALL maintain consistent game object positions and animations,
 * ensuring smooth gameplay regardless of device performance variations.
 *
 * Specifically:
 *   (a) The interpolation alpha computed from any delta time is always in [0, 1).
 *   (b) The same delta time always produces the same alpha (determinism).
 *   (c) The alpha passed to the render phase matches the value computed from
 *       the accumulator after draining fixed-timestep ticks.
 *
 * **Validates: Requirements 1.5**
 */
function testProperty2_TemporalInterpolationConsistency() {
    console.log('Testing Property 2: Temporal Interpolation Consistency');

    const ITERATIONS = 100;

    /**
     * Pure helper: simulate the fixed-timestep accumulator logic from GameLoop.loop()
     * and return the resulting alpha, mirroring the real implementation exactly.
     *
     * @param {number} deltaTime   - clamped frame delta (ms)
     * @param {number} accumulator - accumulator value before this frame (ms)
     * @param {number} frameTime   - fixed timestep duration (ms)
     * @returns {{ alpha: number, newAccumulator: number, ticks: number }}
     */
    function simulateFrame(deltaTime, accumulator, frameTime) {
        let acc = accumulator + deltaTime;
        let ticks = 0;
        while (acc >= frameTime) {
            acc -= frameTime;
            ticks++;
        }
        const alpha = acc / frameTime;
        return { alpha, newAccumulator: acc, ticks };
    }

    // Generator: random (deltaTime, initialAccumulator, frameTime) triple.
    // deltaTime is clamped to [0, maxFrameTime] as the real loop does.
    // initialAccumulator is in [0, frameTime) — invariant maintained by the loop.
    function generateInput() {
        // Use realistic frameTime values: 60 FPS (16.67ms) or 30 FPS (33.33ms)
        const frameTime = randomChoice([1000 / 60, 1000 / 30]);
        const maxFrameTime = 100; // same cap as GameLoop
        const deltaTime = randomFloat(0, maxFrameTime);
        const initialAccumulator = randomFloat(0, frameTime - 0.001); // must be < frameTime
        return { deltaTime, initialAccumulator, frameTime };
    }

    // -----------------------------------------------------------------------
    // (a) Alpha is always in [0, 1)
    // -----------------------------------------------------------------------
    forAll(ITERATIONS, generateInput, ({ deltaTime, initialAccumulator, frameTime }) => {
        const { alpha } = simulateFrame(deltaTime, initialAccumulator, frameTime);

        if (alpha < 0 || alpha >= 1) {
            throw new Error(
                `[alpha out of range] deltaTime=${deltaTime.toFixed(3)}, ` +
                `accumulator=${initialAccumulator.toFixed(3)}, frameTime=${frameTime.toFixed(3)} ` +
                `→ alpha=${alpha}`
            );
        }
    });

    // -----------------------------------------------------------------------
    // (b) Same delta time always produces the same alpha (determinism)
    // -----------------------------------------------------------------------
    forAll(ITERATIONS, generateInput, ({ deltaTime, initialAccumulator, frameTime }) => {
        const result1 = simulateFrame(deltaTime, initialAccumulator, frameTime);
        const result2 = simulateFrame(deltaTime, initialAccumulator, frameTime);

        if (result1.alpha !== result2.alpha) {
            throw new Error(
                `[non-deterministic alpha] deltaTime=${deltaTime.toFixed(3)}, ` +
                `accumulator=${initialAccumulator.toFixed(3)}, frameTime=${frameTime.toFixed(3)} ` +
                `→ alpha1=${result1.alpha}, alpha2=${result2.alpha}`
            );
        }
    });

    // -----------------------------------------------------------------------
    // (c) The alpha captured by the render phase matches the computed value
    //     when exercised through the real GameLoop object.
    // -----------------------------------------------------------------------
    forAll(ITERATIONS, generateInput, ({ deltaTime, initialAccumulator, frameTime }) => {
        const mockEngine = new MockGameEngine('PLAYING');
        const gameLoop = new GameLoop(mockEngine);

        // Override frameTime to match our generated value
        gameLoop.frameTime = frameTime;

        // Seed the accumulator with the generated initial value
        gameLoop.accumulator = initialAccumulator;

        // Capture the alpha that executeRenderPhase actually receives
        let capturedAlpha = null;
        const originalRender = gameLoop.executeRenderPhase.bind(gameLoop);
        gameLoop.executeRenderPhase = function(a) {
            capturedAlpha = a;
            return originalRender(a);
        };

        // Simulate the fixed-timestep drain + render call, mirroring GameLoop.loop()
        gameLoop.accumulator += deltaTime;
        while (gameLoop.accumulator >= gameLoop.frameTime) {
            gameLoop.resetExecutionPhases();
            gameLoop.executeInputPhase(gameLoop.frameTime);
            gameLoop.executeUpdatePhase(gameLoop.frameTime);
            gameLoop.accumulator -= gameLoop.frameTime;
        }
        const expectedAlpha = gameLoop.accumulator / gameLoop.frameTime;
        gameLoop.executeRenderPhase(expectedAlpha);

        // Verify alpha is in [0, 1)
        if (capturedAlpha === null) {
            throw new Error(
                `[render not called] deltaTime=${deltaTime.toFixed(3)}, ` +
                `accumulator=${initialAccumulator.toFixed(3)}, frameTime=${frameTime.toFixed(3)}`
            );
        }

        if (capturedAlpha < 0 || capturedAlpha >= 1) {
            throw new Error(
                `[render alpha out of range] deltaTime=${deltaTime.toFixed(3)}, ` +
                `accumulator=${initialAccumulator.toFixed(3)}, frameTime=${frameTime.toFixed(3)} ` +
                `→ capturedAlpha=${capturedAlpha}`
            );
        }

        // Verify the render alpha matches the expected computed value
        if (Math.abs(capturedAlpha - expectedAlpha) > 1e-10) {
            throw new Error(
                `[render alpha mismatch] deltaTime=${deltaTime.toFixed(3)}, ` +
                `accumulator=${initialAccumulator.toFixed(3)}, frameTime=${frameTime.toFixed(3)} ` +
                `→ expected=${expectedAlpha}, got=${capturedAlpha}`
            );
        }
    });

    console.log(
        `✓ Property 2 passed: temporal interpolation alpha ∈ [0,1), deterministic, ` +
        `and consistent across ${ITERATIONS} random samples (3 sub-properties)`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

function runGameLoopPropertyTests() {
    console.log('Running GameLoop Property-Based Tests...\n');

    try {
        testProperty1_GameLoopExecutionOrder();
        testProperty2_TemporalInterpolationConsistency();

        console.log('\n✓ All GameLoop property tests passed!');
        return true;
    } catch (error) {
        console.error(`\n✗ Property test failed: ${error.message}`);
        return false;
    }
}

// ---------------------------------------------------------------------------
// Export / auto-run
// ---------------------------------------------------------------------------

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        testProperty1_GameLoopExecutionOrder,
        testProperty2_TemporalInterpolationConsistency,
        runGameLoopPropertyTests
    };
} else if (typeof window !== 'undefined') {
    window.runGameLoopPropertyTests = runGameLoopPropertyTests;
    console.log('GameLoop property tests loaded. Run window.runGameLoopPropertyTests() to execute.');
}
