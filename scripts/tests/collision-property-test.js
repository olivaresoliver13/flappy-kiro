/**
 * Flappy Kiro - Collision Detection Property-Based Tests
 *
 * Property 8: Collision Detection Completeness
 *   For any ghost position that intersects with pipes, ground (y ≤ 0), or
 *   ceiling (y ≥ viewport.height), the collision system SHALL detect the
 *   intersection and trigger game termination, ensuring comprehensive boundary
 *   and obstacle collision detection.
 *   **Validates: Requirements 4.1, 4.2, 4.3**
 */

// ---------------------------------------------------------------------------
// Minimal property-based testing harness (same pattern as physics-property-test.js)
// ---------------------------------------------------------------------------

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max) {
    return Math.random() * (max - min) + min;
}

function forAll(iterations, generator, property) {
    for (let i = 0; i < iterations; i++) {
        const input = generator();
        property(input);
    }
}

// ---------------------------------------------------------------------------
// Mock helpers
// ---------------------------------------------------------------------------

/**
 * Create a mock player with a given position and 32x32 hitbox.
 * @param {number} x
 * @param {number} y
 * @returns {object}
 */
function createMockPlayer(x, y) {
    return {
        position: { x, y },
        collider: {
            bounds: new Rectangle(x, y, GameConfig.PLAYER_SIZE, GameConfig.PLAYER_SIZE)
        }
    };
}

/**
 * Create a mock pipe with a given x position, topHeight, gapSize and canvasHeight.
 * getBounds(canvasHeight) returns [topRect, bottomRect] matching CollisionSystem expectations.
 * @param {number} pipeX
 * @param {number} topHeight
 * @param {number} gapSize
 * @param {number} pipeWidth
 * @returns {object}
 */
function createMockPipe(pipeX, topHeight, gapSize, pipeWidth) {
    return {
        _passed: false,
        getBounds(canvasHeight) {
            const topRect = new Rectangle(pipeX, 0, pipeWidth, topHeight);
            const bottomY = topHeight + gapSize;
            const bottomRect = new Rectangle(pipeX, bottomY, pipeWidth, canvasHeight - bottomY);
            return [topRect, bottomRect];
        },
        hasBeenPassed(playerX) {
            return playerX > pipeX + pipeWidth;
        }
    };
}

// ---------------------------------------------------------------------------
// Property 8a: Pipe Collision Detection
// ---------------------------------------------------------------------------

/**
 * Sub-property 8a: For any player position that clearly overlaps with a pipe's
 * top or bottom section, the CollisionSystem SHALL detect the collision.
 *
 * Test strategy:
 * - Generate random pipe configurations (x, topHeight, gapSize)
 * - Place the player clearly inside the top pipe section (y inside top rect)
 * - Place the player clearly inside the bottom pipe section (y inside bottom rect)
 * - Verify collision is detected in both cases
 *
 * **Validates: Requirements 4.1**
 */
function testProperty8a_PipeCollisionDetected() {
    console.log('Testing Property 8a: Pipe Collision Detection');

    const ITERATIONS = 100;
    const CANVAS_HEIGHT = GameConfig.CANVAS_HEIGHT;
    const CANVAS_WIDTH = GameConfig.CANVAS_WIDTH;
    const PLAYER_SIZE = GameConfig.PLAYER_SIZE;
    const PIPE_WIDTH = 60;
    const MIN_TOP_HEIGHT = 50;
    const MIN_GAP = GameConfig.MIN_GAP_SIZE; // 100

    function generateInput() {
        // topHeight must leave room for gap + some bottom pipe
        const maxTopHeight = CANVAS_HEIGHT - MIN_GAP - 50;
        const topHeight = randomInt(MIN_TOP_HEIGHT, maxTopHeight);
        const gapSize = randomInt(MIN_GAP, GameConfig.INITIAL_GAP_SIZE);
        const pipeX = randomInt(100, CANVAS_WIDTH - PIPE_WIDTH - 10);
        return { topHeight, gapSize, pipeX };
    }

    function property({ topHeight, gapSize, pipeX }) {
        const collisionSystem = new CollisionSystem();
        const pipe = createMockPipe(pipeX, topHeight, gapSize, PIPE_WIDTH);

        // --- Test collision with top pipe section ---
        // Place player so its bounds clearly overlap the top rect
        // Top rect: y=0, height=topHeight. Player center inside top rect.
        const topOverlapY = randomInt(0, Math.max(0, topHeight - PLAYER_SIZE));
        const playerInTop = createMockPlayer(pipeX + 5, topOverlapY);

        collisionSystem.reset();
        const resultTop = collisionSystem.update(playerInTop, [pipe], CANVAS_HEIGHT);
        if (!resultTop.collided || resultTop.type !== 'pipe') {
            throw new Error(
                `[topHeight=${topHeight}, gapSize=${gapSize}, pipeX=${pipeX}] ` +
                `Expected pipe collision for player in top section at y=${topOverlapY}, ` +
                `got collided=${resultTop.collided}, type=${resultTop.type}`
            );
        }

        // --- Test collision with bottom pipe section ---
        // Bottom rect starts at topHeight + gapSize
        const bottomY = topHeight + gapSize;
        const bottomOverlapY = randomInt(bottomY, Math.max(bottomY, CANVAS_HEIGHT - PLAYER_SIZE));
        const playerInBottom = createMockPlayer(pipeX + 5, bottomOverlapY);

        collisionSystem.reset();
        const resultBottom = collisionSystem.update(playerInBottom, [pipe], CANVAS_HEIGHT);
        if (!resultBottom.collided || resultBottom.type !== 'pipe') {
            throw new Error(
                `[topHeight=${topHeight}, gapSize=${gapSize}, pipeX=${pipeX}] ` +
                `Expected pipe collision for player in bottom section at y=${bottomOverlapY}, ` +
                `got collided=${resultBottom.collided}, type=${resultBottom.type}`
            );
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 8a passed: pipe collisions detected across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Property 8b: Floor Collision Detection
// ---------------------------------------------------------------------------

/**
 * Sub-property 8b: For any player position with y ≤ 0, the CollisionSystem
 * SHALL detect a floor collision.
 *
 * Test strategy:
 * - Generate random player x positions and y positions ≤ 0
 * - Verify floor collision is detected with no pipes present
 *
 * **Validates: Requirements 4.2**
 */
function testProperty8b_FloorCollisionDetected() {
    console.log('Testing Property 8b: Floor Collision Detection');

    const ITERATIONS = 100;
    const CANVAS_HEIGHT = GameConfig.CANVAS_HEIGHT;
    const CANVAS_WIDTH = GameConfig.CANVAS_WIDTH;

    function generateInput() {
        return {
            x: randomFloat(0, CANVAS_WIDTH),
            // y <= 0 means at or below the floor
            y: randomFloat(-200, 0)
        };
    }

    function property({ x, y }) {
        const collisionSystem = new CollisionSystem();
        const player = createMockPlayer(x, y);

        const result = collisionSystem.update(player, [], CANVAS_HEIGHT);
        if (!result.collided || result.type !== 'floor') {
            throw new Error(
                `[x=${x.toFixed(2)}, y=${y.toFixed(2)}] ` +
                `Expected floor collision, got collided=${result.collided}, type=${result.type}`
            );
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 8b passed: floor collisions detected across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Property 8c: Ceiling Collision Detection
// ---------------------------------------------------------------------------

/**
 * Sub-property 8c: For any player position with y ≥ canvasHeight, the
 * CollisionSystem SHALL detect a ceiling collision.
 *
 * Test strategy:
 * - Generate random player x positions and y positions ≥ canvasHeight
 * - Verify ceiling collision is detected with no pipes present
 *
 * **Validates: Requirements 4.3**
 */
function testProperty8c_CeilingCollisionDetected() {
    console.log('Testing Property 8c: Ceiling Collision Detection');

    const ITERATIONS = 100;
    const CANVAS_HEIGHT = GameConfig.CANVAS_HEIGHT;
    const CANVAS_WIDTH = GameConfig.CANVAS_WIDTH;

    function generateInput() {
        return {
            x: randomFloat(0, CANVAS_WIDTH),
            // y >= canvasHeight means at or above the ceiling
            y: randomFloat(CANVAS_HEIGHT, CANVAS_HEIGHT + 200)
        };
    }

    function property({ x, y }) {
        const collisionSystem = new CollisionSystem();
        const player = createMockPlayer(x, y);

        const result = collisionSystem.update(player, [], CANVAS_HEIGHT);
        if (!result.collided || result.type !== 'ceiling') {
            throw new Error(
                `[x=${x.toFixed(2)}, y=${y.toFixed(2)}] ` +
                `Expected ceiling collision, got collided=${result.collided}, type=${result.type}`
            );
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 8c passed: ceiling collisions detected across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Property 8d: No Collision in Safe Zone
// ---------------------------------------------------------------------------

/**
 * Sub-property 8d: For any player position clearly inside the pipe gap (not
 * overlapping any pipe section, not touching floor or ceiling), the
 * CollisionSystem SHALL NOT detect a collision.
 *
 * Test strategy:
 * - Generate random pipe configurations
 * - Place the player clearly inside the gap (y between topHeight and bottomY,
 *   x not overlapping the pipe)
 * - Verify no collision is detected
 *
 * **Validates: Requirements 4.1, 4.2, 4.3**
 */
function testProperty8d_NoCollisionInSafeZone() {
    console.log('Testing Property 8d: No Collision in Safe Zone');

    const ITERATIONS = 100;
    const CANVAS_HEIGHT = GameConfig.CANVAS_HEIGHT;
    const CANVAS_WIDTH = GameConfig.CANVAS_WIDTH;
    const PLAYER_SIZE = GameConfig.PLAYER_SIZE;
    const PIPE_WIDTH = 60;
    const MIN_TOP_HEIGHT = 50;
    const MIN_GAP = GameConfig.MIN_GAP_SIZE; // 100

    function generateInput() {
        const maxTopHeight = CANVAS_HEIGHT - MIN_GAP - 50;
        const topHeight = randomInt(MIN_TOP_HEIGHT, maxTopHeight);
        const gapSize = randomInt(MIN_GAP, GameConfig.INITIAL_GAP_SIZE);
        const pipeX = randomInt(200, CANVAS_WIDTH - PIPE_WIDTH - 50);
        return { topHeight, gapSize, pipeX };
    }

    function property({ topHeight, gapSize, pipeX }) {
        const collisionSystem = new CollisionSystem();
        const pipe = createMockPipe(pipeX, topHeight, gapSize, PIPE_WIDTH);

        // Player is clearly to the left of the pipe (not overlapping horizontally)
        const safeX = randomFloat(10, pipeX - PLAYER_SIZE - 5);

        // Player y is inside the gap: topHeight < y < topHeight + gapSize - PLAYER_SIZE
        const gapTop = topHeight + 1;
        const gapBottom = topHeight + gapSize - PLAYER_SIZE - 1;

        // Only test if there's enough room in the gap for the player
        if (gapBottom <= gapTop) return;

        const safeY = randomFloat(gapTop, gapBottom);

        // Also ensure not touching floor (y > 0) or ceiling (y < CANVAS_HEIGHT)
        if (safeY <= 0 || safeY >= CANVAS_HEIGHT) return;

        const player = createMockPlayer(safeX, safeY);

        const result = collisionSystem.update(player, [pipe], CANVAS_HEIGHT);
        if (result.collided) {
            throw new Error(
                `[topHeight=${topHeight}, gapSize=${gapSize}, pipeX=${pipeX}] ` +
                `Unexpected collision for player in safe zone at x=${safeX.toFixed(2)}, y=${safeY.toFixed(2)}: ` +
                `type=${result.type}`
            );
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 8d passed: no false collisions in safe zone across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

function runCollisionPropertyTests() {
    console.log('Running Collision Detection Property-Based Tests...\n');

    let passed = 0;
    const total = 4;

    try {
        testProperty8a_PipeCollisionDetected();
        passed++;
    } catch (error) {
        console.error(`✗ Property 8a failed: ${error.message}`);
    }

    try {
        testProperty8b_FloorCollisionDetected();
        passed++;
    } catch (error) {
        console.error(`✗ Property 8b failed: ${error.message}`);
    }

    try {
        testProperty8c_CeilingCollisionDetected();
        passed++;
    } catch (error) {
        console.error(`✗ Property 8c failed: ${error.message}`);
    }

    try {
        testProperty8d_NoCollisionInSafeZone();
        passed++;
    } catch (error) {
        console.error(`✗ Property 8d failed: ${error.message}`);
    }

    const success = passed === total;
    if (success) {
        console.log(`\n✓ All collision property tests passed! (${passed}/${total})`);
    } else {
        console.log(`\n✗ ${total - passed} collision property test(s) failed. (${passed}/${total})`);
    }

    return { passed, total, success };
}

// ---------------------------------------------------------------------------
// Export / auto-run
// ---------------------------------------------------------------------------

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        testProperty8a_PipeCollisionDetected,
        testProperty8b_FloorCollisionDetected,
        testProperty8c_CeilingCollisionDetected,
        testProperty8d_NoCollisionInSafeZone,
        runCollisionPropertyTests
    };
} else if (typeof window !== 'undefined') {
    window.runCollisionPropertyTests = runCollisionPropertyTests;
    console.log('Collision property tests loaded. Run window.runCollisionPropertyTests() to execute.');
}
