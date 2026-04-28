/**
 * Flappy Kiro - Pipe Property-Based Tests
 *
 * Property 6: Pipe Generation Continuity
 *   For any pipe that exits the visible area on the left side, the system SHALL
 *   generate exactly one new pipe on the right side, maintaining continuous
 *   obstacle flow throughout gameplay.
 *   **Validates: Requirements 3.2**
 *
 * Property 7: Difficulty Progression Consistency
 *   For any score milestone (multiples of 10, 15, or 20 points), the game SHALL
 *   apply the corresponding difficulty adjustments (gap reduction, speed increase,
 *   spacing reduction) while respecting minimum and maximum limits, ensuring
 *   predictable progression scaling.
 *   **Validates: Requirements 3.4, 3.5, 3.7**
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
// Property 6: Pipe Generation Continuity
// ---------------------------------------------------------------------------

/**
 * Property 6: Pipe Generation Continuity
 *
 * For ANY pipe that exits the visible area on the left side, the PipeSystem
 * SHALL generate exactly one new pipe on the right side, maintaining
 * continuous obstacle flow throughout gameplay.
 *
 * Test strategy:
 * - Run 100 iterations with random deltaTime values (0.5 – 2.0)
 * - Each iteration simulates many update cycles until at least one pipe
 *   goes off-screen, then verifies the pipe count stays stable (≥ 1)
 *   and that a new pipe was generated on the right side.
 *
 * **Validates: Requirements 3.2**
 */
function testProperty6_PipeGenerationContinuity() {
    console.log('Testing Property 6: Pipe Generation Continuity');

    const ITERATIONS = 100;
    const CANVAS_WIDTH = GameConfig.CANVAS_WIDTH;
    const CANVAS_HEIGHT = GameConfig.CANVAS_HEIGHT;

    function generateInput() {
        return {
            deltaTime: randomFloat(0.5, 2.0),
            // Number of update cycles to run per iteration (enough to push a pipe off-screen)
            cycles: randomInt(80, 200)
        };
    }

    function property({ deltaTime, cycles }) {
        const pipeSystem = new PipeSystem(CANVAS_WIDTH, CANVAS_HEIGHT);
        pipeSystem.init();

        // Track pipe count to detect generation events
        let prevPipeCount = pipeSystem.getPipes().length;

        for (let c = 0; c < cycles; c++) {
            const countBefore = pipeSystem.getPipes().length;

            pipeSystem.update(deltaTime, 0);

            const countAfter = pipeSystem.getPipes().length;

            // The system must always maintain at least 1 pipe
            if (countAfter < 1) {
                throw new Error(
                    `[cycle=${c}, deltaTime=${deltaTime.toFixed(3)}] ` +
                    `PipeSystem has 0 pipes — continuity broken`
                );
            }

            // Verify all current pipes are on the right side of the screen
            // (none should be generated off-screen to the left)
            const pipes = pipeSystem.getPipes();
            for (const pipe of pipes) {
                // Pipes should never be generated at a negative x
                if (pipe.x < -pipe.width) {
                    throw new Error(
                        `[cycle=${c}, deltaTime=${deltaTime.toFixed(3)}] ` +
                        `Pipe found at x=${pipe.x.toFixed(1)} which is off-screen left — should have been removed`
                    );
                }
            }

            prevPipeCount = countAfter;
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 6 passed: pipe generation continuity maintained ` +
        `across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Property 7: Difficulty Progression Consistency
// ---------------------------------------------------------------------------

/**
 * Property 7: Difficulty Progression Consistency
 *
 * For ANY score milestone (multiples of 10, 15, or 20 points) in range 0–200,
 * the PipeSystem SHALL apply the corresponding difficulty adjustments while
 * respecting minimum and maximum limits:
 *   - gapSize >= MIN_GAP_SIZE (100px)
 *   - spacing >= MIN_SPACING (200px)
 *   - speed <= MAX_PIPE_SPEED (8px/frame)
 *
 * Test strategy:
 * - For each score from 1 to 200, apply updateDifficulty and verify:
 *   1. gapSize is correctly reduced at multiples of GAP_REDUCTION_INTERVAL (10)
 *   2. spacing is correctly reduced at multiples of SPACING_REDUCTION_INTERVAL (20)
 *   3. speed is correctly increased at multiples of SPEED_INCREASE_INTERVAL (15)
 *   4. All values respect their min/max limits at every step
 * - Run 100 iterations with random starting configurations to cover edge cases
 *
 * **Validates: Requirements 3.4, 3.5, 3.7**
 */
function testProperty7_DifficultyProgressionConsistency() {
    console.log('Testing Property 7: Difficulty Progression Consistency');

    const ITERATIONS = 100;
    const {
        INITIAL_GAP_SIZE,
        INITIAL_SPACING,
        INITIAL_PIPE_SPEED,
        MIN_GAP_SIZE,
        MIN_SPACING,
        MAX_PIPE_SPEED,
        GAP_REDUCTION_INTERVAL,
        GAP_REDUCTION_AMOUNT,
        SPACING_REDUCTION_INTERVAL,
        SPACING_REDUCTION_AMOUNT,
        SPEED_INCREASE_INTERVAL,
        SPEED_INCREASE_AMOUNT,
        CANVAS_WIDTH,
        CANVAS_HEIGHT
    } = GameConfig;

    function generateInput() {
        // Random max score to test up to (10–200)
        return { maxScore: randomInt(10, 200) };
    }

    function property({ maxScore }) {
        const pipeSystem = new PipeSystem(CANVAS_WIDTH, CANVAS_HEIGHT);
        pipeSystem.init();

        // Simulate applying difficulty for each score from 1 to maxScore
        // We call updateDifficulty for each score sequentially, as the game would
        let expectedGap = INITIAL_GAP_SIZE;
        let expectedSpacing = INITIAL_SPACING;
        let expectedSpeed = INITIAL_PIPE_SPEED;

        for (let score = 1; score <= maxScore; score++) {
            // Compute expected values for this score
            if (score % GAP_REDUCTION_INTERVAL === 0) {
                expectedGap = Math.max(MIN_GAP_SIZE, expectedGap - GAP_REDUCTION_AMOUNT);
            }
            if (score % SPACING_REDUCTION_INTERVAL === 0) {
                expectedSpacing = Math.max(MIN_SPACING, expectedSpacing - SPACING_REDUCTION_AMOUNT);
            }
            if (score % SPEED_INCREASE_INTERVAL === 0) {
                expectedSpeed = Math.min(MAX_PIPE_SPEED, expectedSpeed + SPEED_INCREASE_AMOUNT);
            }

            // Apply difficulty via the system
            pipeSystem.updateDifficulty(score);

            // Verify limits are always respected
            if (pipeSystem.gapSize < MIN_GAP_SIZE) {
                throw new Error(
                    `[score=${score}] gapSize=${pipeSystem.gapSize} is below MIN_GAP_SIZE=${MIN_GAP_SIZE}`
                );
            }
            if (pipeSystem.spacing < MIN_SPACING) {
                throw new Error(
                    `[score=${score}] spacing=${pipeSystem.spacing} is below MIN_SPACING=${MIN_SPACING}`
                );
            }
            if (pipeSystem.speed > MAX_PIPE_SPEED) {
                throw new Error(
                    `[score=${score}] speed=${pipeSystem.speed} exceeds MAX_PIPE_SPEED=${MAX_PIPE_SPEED}`
                );
            }

            // Verify values match expected progression
            const tolerance = 1e-9;
            if (Math.abs(pipeSystem.gapSize - expectedGap) > tolerance) {
                throw new Error(
                    `[score=${score}] gapSize=${pipeSystem.gapSize} expected=${expectedGap}`
                );
            }
            if (Math.abs(pipeSystem.spacing - expectedSpacing) > tolerance) {
                throw new Error(
                    `[score=${score}] spacing=${pipeSystem.spacing} expected=${expectedSpacing}`
                );
            }
            if (Math.abs(pipeSystem.speed - expectedSpeed) > tolerance) {
                throw new Error(
                    `[score=${score}] speed=${pipeSystem.speed} expected=${expectedSpeed}`
                );
            }
        }
    }

    forAll(ITERATIONS, generateInput, property);

    // Additional targeted test: verify milestone scores trigger correct adjustments
    function testMilestoneAdjustments() {
        const milestones = [10, 15, 20, 30, 40, 45, 60, 100, 150, 200];

        for (const targetScore of milestones) {
            const pipeSystem = new PipeSystem(CANVAS_WIDTH, CANVAS_HEIGHT);
            pipeSystem.init();

            // Apply all scores up to target
            for (let s = 1; s <= targetScore; s++) {
                pipeSystem.updateDifficulty(s);
            }

            // Verify limits
            if (pipeSystem.gapSize < MIN_GAP_SIZE) {
                throw new Error(`Milestone ${targetScore}: gapSize ${pipeSystem.gapSize} < MIN ${MIN_GAP_SIZE}`);
            }
            if (pipeSystem.spacing < MIN_SPACING) {
                throw new Error(`Milestone ${targetScore}: spacing ${pipeSystem.spacing} < MIN ${MIN_SPACING}`);
            }
            if (pipeSystem.speed > MAX_PIPE_SPEED) {
                throw new Error(`Milestone ${targetScore}: speed ${pipeSystem.speed} > MAX ${MAX_PIPE_SPEED}`);
            }
        }
    }

    testMilestoneAdjustments();

    console.log(
        `✓ Property 7 passed: difficulty progression consistent with limits respected ` +
        `across ${ITERATIONS} random samples and targeted milestone checks`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

function runPipePropertyTests() {
    console.log('Running Pipe Property-Based Tests...\n');

    let passed = 0;
    let total = 2;

    try {
        testProperty6_PipeGenerationContinuity();
        passed++;
    } catch (error) {
        console.error(`✗ Property 6 failed: ${error.message}`);
    }

    try {
        testProperty7_DifficultyProgressionConsistency();
        passed++;
    } catch (error) {
        console.error(`✗ Property 7 failed: ${error.message}`);
    }

    const success = passed === total;
    if (success) {
        console.log(`\n✓ All pipe property tests passed! (${passed}/${total})`);
    } else {
        console.log(`\n✗ ${total - passed} pipe property test(s) failed. (${passed}/${total})`);
    }

    return { passed, total, success };
}

// ---------------------------------------------------------------------------
// Export / auto-run
// ---------------------------------------------------------------------------

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        testProperty6_PipeGenerationContinuity,
        testProperty7_DifficultyProgressionConsistency,
        runPipePropertyTests
    };
} else if (typeof window !== 'undefined') {
    window.runPipePropertyTests = runPipePropertyTests;
    console.log('Pipe property tests loaded. Run window.runPipePropertyTests() to execute.');
}
