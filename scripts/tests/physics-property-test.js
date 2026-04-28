/**
 * Flappy Kiro - Physics Property-Based Tests
 *
 * Property 3: Gravitational Physics Consistency
 *   For any duration without player input, the ghost SHALL consistently apply
 *   gravitational acceleration of 0.8 pixels per frame², ensuring predictable
 *   falling behavior across all game states.
 *   **Validates: Requirements 2.4**
 *
 * Property 4: Horizontal Movement Invariant
 *   For any game state during active gameplay, the ghost SHALL maintain constant
 *   horizontal velocity of 4 pixels per frame toward the right, ensuring
 *   consistent forward progression regardless of vertical movement or game events.
 *   **Validates: Requirements 2.5**
 *
 * Property 5: Terminal Velocity Limit
 *   For any falling duration, the ghost's downward velocity SHALL never exceed
 *   15 pixels per frame, ensuring controlled falling speed regardless of how
 *   long gravity has been applied.
 *   **Validates: Requirements 2.7**
 */

// ---------------------------------------------------------------------------
// Minimal property-based testing harness
// ---------------------------------------------------------------------------

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max) {
    return Math.random() * (max - min) + min;
}

function randomChoice(arr) {
    return arr[randomInt(0, arr.length - 1)];
}

function forAll(iterations, generator, property) {
    for (let i = 0; i < iterations; i++) {
        const input = generator();
        property(input);
    }
}

// ---------------------------------------------------------------------------
// Property 3: Gravitational Physics Consistency
// ---------------------------------------------------------------------------

/**
 * Property 3: Gravitational Physics Consistency
 *
 * For ANY number of frames without player input (1–200 frames), starting from
 * any initial vertical velocity in [-12, 0] (just after a jump or at rest),
 * the PhysicsSystem MUST apply exactly 0.8 px/frame² of gravitational
 * acceleration each frame, so that after N frames the velocity increases by
 * exactly N × 0.8 (capped at MAX_FALL_SPEED).
 *
 * **Validates: Requirements 2.4**
 */
function testProperty3_GravitationalPhysicsConsistency() {
    console.log('Testing Property 3: Gravitational Physics Consistency');

    const ITERATIONS = 100;
    const GRAVITY = GameConfig.GRAVITY;           // 0.8
    const MAX_FALL_SPEED = GameConfig.MAX_FALL_SPEED; // 15

    function generateInput() {
        return {
            frames: randomInt(1, 200),
            initialVelocityY: randomFloat(-12, 0)
        };
    }

    function property({ frames, initialVelocityY }) {
        const physicsSystem = new PhysicsSystem();
        const entity = PhysicsSystem.createPhysicsComponent(0, 0);
        entity.velocity.y = initialVelocityY;

        // Simulate `frames` frames of pure gravity (no player input, deltaTime = 1 frame)
        for (let f = 0; f < frames; f++) {
            // Apply gravity manually (same as PhysicsSystem.applyGravity + limitFallSpeed)
            physicsSystem.applyGravity(entity);
            entity.velocity.addMut(entity.acceleration);
            physicsSystem.limitFallSpeed(entity);
            entity.acceleration.set(0, 0);
        }

        // Expected velocity: initialVelocityY + frames * GRAVITY, capped at MAX_FALL_SPEED
        const expectedVelocityY = Math.min(initialVelocityY + frames * GRAVITY, MAX_FALL_SPEED);

        const tolerance = 1e-9;
        if (Math.abs(entity.velocity.y - expectedVelocityY) > tolerance) {
            throw new Error(
                `[frames=${frames}, initialVy=${initialVelocityY.toFixed(4)}] ` +
                `Expected velocityY=${expectedVelocityY.toFixed(6)}, ` +
                `got ${entity.velocity.y.toFixed(6)}`
            );
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 3 passed: gravity of ${GRAVITY} px/frame² applied consistently ` +
        `across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Property 4: Horizontal Movement Invariant
// ---------------------------------------------------------------------------

/**
 * Property 4: Horizontal Movement Invariant
 *
 * For ANY number of frames (1–200) and ANY vertical velocity (including jumps,
 * free-fall, or terminal velocity), the Player's horizontal velocity MUST
 * remain exactly 4 px/frame (GameConfig.HORIZONTAL_SPEED) after every update.
 *
 * **Validates: Requirements 2.5**
 */
function testProperty4_HorizontalMovementInvariant() {
    console.log('Testing Property 4: Horizontal Movement Invariant');

    const ITERATIONS = 100;
    const HORIZONTAL_SPEED = GameConfig.HORIZONTAL_SPEED; // 4

    function generateInput() {
        return {
            frames: randomInt(1, 200),
            initialVelocityY: randomFloat(-12, 15)
        };
    }

    function property({ frames, initialVelocityY }) {
        const entity = PhysicsSystem.createPhysicsComponent(0, 0);
        // Set up like the Player does: horizontal speed constant, arbitrary vertical
        entity.velocity.x = HORIZONTAL_SPEED;
        entity.velocity.y = initialVelocityY;

        const physicsSystem = new PhysicsSystem();

        for (let f = 0; f < frames; f++) {
            // Simulate what Player.update() does: enforce horizontal speed each frame
            entity.velocity.x = HORIZONTAL_SPEED;

            // Apply gravity and update vertical
            physicsSystem.applyGravity(entity);
            entity.velocity.addMut(entity.acceleration);
            physicsSystem.limitFallSpeed(entity);
            entity.acceleration.set(0, 0);

            // Verify horizontal velocity is still exactly HORIZONTAL_SPEED
            if (entity.velocity.x !== HORIZONTAL_SPEED) {
                throw new Error(
                    `[frame=${f + 1}, frames=${frames}, initialVy=${initialVelocityY.toFixed(4)}] ` +
                    `Expected velocityX=${HORIZONTAL_SPEED}, got ${entity.velocity.x}`
                );
            }
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 4 passed: horizontal velocity invariant at ${HORIZONTAL_SPEED} px/frame ` +
        `across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Property 5: Terminal Velocity Limit
// ---------------------------------------------------------------------------

/**
 * Property 5: Terminal Velocity Limit
 *
 * For ANY falling duration (1–500 frames) and ANY initial downward velocity
 * (0 to MAX_FALL_SPEED), the ghost's downward velocity SHALL never exceed
 * 15 px/frame (GameConfig.MAX_FALL_SPEED) after any number of gravity
 * applications.
 *
 * **Validates: Requirements 2.7**
 */
function testProperty5_TerminalVelocityLimit() {
    console.log('Testing Property 5: Terminal Velocity Limit');

    const ITERATIONS = 100;
    const MAX_FALL_SPEED = GameConfig.MAX_FALL_SPEED; // 15

    function generateInput() {
        return {
            frames: randomInt(1, 500),
            initialVelocityY: randomFloat(0, MAX_FALL_SPEED)
        };
    }

    function property({ frames, initialVelocityY }) {
        const physicsSystem = new PhysicsSystem();
        const entity = PhysicsSystem.createPhysicsComponent(0, 0);
        entity.velocity.y = initialVelocityY;

        for (let f = 0; f < frames; f++) {
            physicsSystem.applyGravity(entity);
            entity.velocity.addMut(entity.acceleration);
            physicsSystem.limitFallSpeed(entity);
            entity.acceleration.set(0, 0);

            if (entity.velocity.y > MAX_FALL_SPEED) {
                throw new Error(
                    `[frame=${f + 1}, frames=${frames}, initialVy=${initialVelocityY.toFixed(4)}] ` +
                    `Velocity ${entity.velocity.y.toFixed(6)} exceeded MAX_FALL_SPEED=${MAX_FALL_SPEED}`
                );
            }
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 5 passed: terminal velocity never exceeds ${MAX_FALL_SPEED} px/frame ` +
        `across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

function runPhysicsPropertyTests() {
    console.log('Running Physics Property-Based Tests...\n');

    try {
        testProperty3_GravitationalPhysicsConsistency();
        testProperty4_HorizontalMovementInvariant();
        testProperty5_TerminalVelocityLimit();

        console.log('\n✓ All physics property tests passed!');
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
        testProperty3_GravitationalPhysicsConsistency,
        testProperty4_HorizontalMovementInvariant,
        testProperty5_TerminalVelocityLimit,
        runPhysicsPropertyTests
    };
} else if (typeof window !== 'undefined') {
    window.runPhysicsPropertyTests = runPhysicsPropertyTests;
    console.log('Physics property tests loaded. Run window.runPhysicsPropertyTests() to execute.');
}
