/**
 * Flappy Kiro - Score Property-Based Tests
 *
 * Property 10: Score Increment Accuracy
 *   For any pipe that the ghost passes completely through, the scoring system
 *   SHALL increment the score by exactly 1 point, ensuring accurate score
 *   tracking for all successful pipe traversals.
 *   **Validates: Requirements 5.1**
 *
 * Property 11: High Score Persistence
 *   For any final score that exceeds the current high score, the system SHALL
 *   update and persist the new high score value, ensuring accurate record
 *   keeping across game sessions.
 *   **Validates: Requirements 5.4**
 *
 * Property 12: Survival Rate Calculation Accuracy
 *   For any set of game session data, the survival rate calculation SHALL equal
 *   (completed games / total attempts) × 100, ensuring mathematically correct
 *   statistical reporting.
 *   **Validates: Requirements 5.7**
 */

// ---------------------------------------------------------------------------
// localStorage mock for Node.js
// ---------------------------------------------------------------------------

function createLocalStorageMock() {
    const store = {};
    return {
        getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
        setItem(key, value) { store[key] = String(value); },
        removeItem(key) { delete store[key]; },
        clear() { Object.keys(store).forEach(k => delete store[k]); }
    };
}

// ---------------------------------------------------------------------------
// Minimal property-based testing harness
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
// Property 10: Score Increment Accuracy
// ---------------------------------------------------------------------------

/**
 * Property 10: Score Increment Accuracy
 *
 * For ANY number of pipes N (1–100) that the ghost passes through, calling
 * addPoint() exactly N times MUST result in currentScore === N.
 *
 * **Validates: Requirements 5.1**
 */
function testProperty10_ScoreIncrementAccuracy() {
    console.log('Testing Property 10: Score Increment Accuracy');

    const ITERATIONS = 100;

    function generateInput() {
        return { pipes: randomInt(1, 100) };
    }

    function property({ pipes }) {
        // Fresh manager with mocked localStorage each iteration
        if (typeof localStorage !== 'undefined') localStorage.clear();

        const manager = new ScoreManager();
        // Do NOT call init() to avoid loading stale localStorage state

        for (let i = 0; i < pipes; i++) {
            manager.addPoint();
        }

        if (manager.currentScore !== pipes) {
            throw new Error(
                `[pipes=${pipes}] Expected currentScore=${pipes}, got ${manager.currentScore}`
            );
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 10 passed: score increments by exactly 1 per addPoint() ` +
        `across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Property 11: High Score Persistence
// ---------------------------------------------------------------------------

/**
 * Property 11: High Score Persistence
 *
 * For ANY sequence of game sessions with varying scores, after each endGame()
 * call the highScore MUST equal the maximum score seen so far. After a reset(),
 * the in-memory highScore is cleared, but the value persisted in localStorage
 * (via saveHighScore) MUST equal the all-time maximum.
 *
 * **Validates: Requirements 5.4**
 */
function testProperty11_HighScorePersistence() {
    console.log('Testing Property 11: High Score Persistence');

    const ITERATIONS = 100;

    function generateInput() {
        const numGames = randomInt(2, 10);
        const scores = Array.from({ length: numGames }, () => randomInt(0, 50));
        return { scores };
    }

    function property({ scores }) {
        if (typeof localStorage !== 'undefined') localStorage.clear();

        const manager = new ScoreManager();
        // Start fresh – no init() so localStorage is empty

        let expectedHighScore = 0;

        for (const score of scores) {
            // Simulate a game: add `score` points then end the game
            for (let i = 0; i < score; i++) {
                manager.addPoint();
            }

            manager.endGame();

            // The high score should be the running maximum of all scores > 0
            if (score > expectedHighScore) {
                expectedHighScore = score;
            }

            if (manager.highScore !== expectedHighScore) {
                throw new Error(
                    `[scores=${JSON.stringify(scores)}, after score=${score}] ` +
                    `Expected highScore=${expectedHighScore}, got ${manager.highScore}`
                );
            }

            manager.resetGame();
        }

        // After reset(), in-memory highScore is NOT cleared (reset() only resets currentScore
        // and sessionStats). Verify the persisted value matches the expected high score.
        const persisted = localStorage.getItem(GameConfig.HIGH_SCORE_KEY);
        if (expectedHighScore > 0) {
            const persistedValue = persisted !== null ? parseInt(persisted, 10) : 0;
            if (persistedValue !== expectedHighScore) {
                throw new Error(
                    `[scores=${JSON.stringify(scores)}] ` +
                    `Expected persisted highScore=${expectedHighScore}, got ${persistedValue}`
                );
            }
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 11 passed: high score updated and persisted correctly ` +
        `across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Property 12: Survival Rate Calculation Accuracy
// ---------------------------------------------------------------------------

/**
 * Property 12: Survival Rate Calculation Accuracy
 *
 * For ANY set of game sessions (1–20 games, each with 0–30 points), the value
 * returned by getSurvivalRate() MUST equal
 *   (gamesCompleted / gamesPlayed) * 100
 * where gamesCompleted counts games that ended with score > 0.
 *
 * **Validates: Requirements 5.7**
 */
function testProperty12_SurvivalRateCalculationAccuracy() {
    console.log('Testing Property 12: Survival Rate Calculation Accuracy');

    const ITERATIONS = 100;

    function generateInput() {
        const numGames = randomInt(1, 20);
        const scores = Array.from({ length: numGames }, () => randomInt(0, 30));
        return { scores };
    }

    function property({ scores }) {
        if (typeof localStorage !== 'undefined') localStorage.clear();

        const manager = new ScoreManager();

        let gamesPlayed = 0;
        let gamesCompleted = 0;

        for (const score of scores) {
            for (let i = 0; i < score; i++) {
                manager.addPoint();
            }

            manager.endGame();

            // endGame() increments gamesCompleted only when currentScore > 0
            if (score > 0) gamesCompleted++;

            manager.resetGame(); // increments gamesPlayed
            gamesPlayed++;
        }

        const expectedRate = gamesPlayed > 0 ? (gamesCompleted / gamesPlayed) * 100 : 0;
        const actualRate = manager.getSurvivalRate();

        const tolerance = 1e-9;
        if (Math.abs(actualRate - expectedRate) > tolerance) {
            throw new Error(
                `[scores=${JSON.stringify(scores)}] ` +
                `Expected survivalRate=${expectedRate}, got ${actualRate} ` +
                `(gamesCompleted=${gamesCompleted}, gamesPlayed=${gamesPlayed})`
            );
        }
    }

    forAll(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 12 passed: survival rate equals (completed/played)*100 ` +
        `across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

function runScorePropertyTests() {
    console.log('Running Score Property-Based Tests...\n');

    let passed = 0;
    let total = 3;

    try {
        testProperty10_ScoreIncrementAccuracy();
        passed++;
    } catch (error) {
        console.error(`✗ Property 10 failed: ${error.message}`);
    }

    try {
        testProperty11_HighScorePersistence();
        passed++;
    } catch (error) {
        console.error(`✗ Property 11 failed: ${error.message}`);
    }

    try {
        testProperty12_SurvivalRateCalculationAccuracy();
        passed++;
    } catch (error) {
        console.error(`✗ Property 12 failed: ${error.message}`);
    }

    const success = passed === total;
    if (success) {
        console.log('\n✓ All score property tests passed!');
    } else {
        console.error(`\n✗ ${total - passed} score property test(s) failed.`);
    }

    return { passed, total, success };
}

// ---------------------------------------------------------------------------
// Export / auto-run
// ---------------------------------------------------------------------------

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runScorePropertyTests };
} else if (typeof window !== 'undefined') {
    window.runScorePropertyTests = runScorePropertyTests;
    console.log('Score property tests loaded. Run window.runScorePropertyTests() to execute.');
}
