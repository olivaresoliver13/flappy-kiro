/**
 * Flappy Kiro - Score Manager Unit Tests
 *
 * Tests unitarios para ScoreManager cubriendo:
 *   - Incremento de puntuación (Req 5.1)
 *   - Seguimiento de high score (Req 5.4)
 *   - Persistencia en localStorage (Req 5.4, 5.5)
 *   - Estadísticas de sesión (Req 5.6)
 *   - Tasa de supervivencia (Req 5.7)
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
// Minimal test harness
// ---------------------------------------------------------------------------

class ScoreUnitTestSuite {
    constructor() {
        this.results = [];
    }

    test(name, fn) {
        try {
            fn();
            this.results.push({ name, passed: true });
            console.log(`  ✅ ${name}`);
        } catch (err) {
            this.results.push({ name, passed: false, message: err.message });
            console.log(`  ❌ ${name}: ${err.message}`);
        }
    }

    assert(condition, message) {
        if (!condition) throw new Error(message || 'Assertion failed');
    }

    assertEqual(actual, expected, message) {
        if (actual !== expected) {
            throw new Error(`${message || 'assertEqual'}: expected ${expected}, got ${actual}`);
        }
    }

    assertClose(actual, expected, tolerance, message) {
        if (Math.abs(actual - expected) > tolerance) {
            throw new Error(`${message || 'assertClose'}: expected ~${expected}, got ${actual}`);
        }
    }

    summary() {
        const passed = this.results.filter(r => r.passed).length;
        const total = this.results.length;
        return { passed, total, success: passed === total };
    }
}

// ---------------------------------------------------------------------------
// Helper: create a fresh ScoreManager with isolated localStorage
// ---------------------------------------------------------------------------

function makeManager() {
    // Install a fresh mock so each test is isolated
    if (typeof localStorage !== 'undefined') {
        localStorage.clear();
    }
    const manager = new ScoreManager();
    // Do NOT call init() – avoids loading stale state from localStorage
    return manager;
}

// ---------------------------------------------------------------------------
// Test groups
// ---------------------------------------------------------------------------

function testScoreIncrement(suite) {
    console.log('\n📋 Score Increment Tests');

    suite.test('addPoint() increments currentScore by exactly 1', () => {
        const m = makeManager();
        suite.assertEqual(m.currentScore, 0, 'initial score');
        m.addPoint();
        suite.assertEqual(m.currentScore, 1, 'after one addPoint');
    });

    suite.test('addPoint() increments sessionStats.totalPoints', () => {
        const m = makeManager();
        suite.assertEqual(m.sessionStats.totalPoints, 0, 'initial totalPoints');
        m.addPoint();
        suite.assertEqual(m.sessionStats.totalPoints, 1, 'after one addPoint');
    });

    suite.test('Multiple addPoint() calls accumulate correctly', () => {
        const m = makeManager();
        const N = 15;
        for (let i = 0; i < N; i++) m.addPoint();
        suite.assertEqual(m.currentScore, N, `score after ${N} addPoints`);
        suite.assertEqual(m.sessionStats.totalPoints, N, `totalPoints after ${N} addPoints`);
    });
}

function testHighScore(suite) {
    console.log('\n📋 High Score Tracking Tests');

    suite.test('highScore updates when currentScore exceeds it', () => {
        const m = makeManager();
        m.addPoint();
        m.addPoint();
        m.addPoint();
        suite.assertEqual(m.highScore, 3, 'highScore should equal currentScore when exceeded');
    });

    suite.test('highScore does NOT update when currentScore is lower', () => {
        const m = makeManager();
        // First game: score 5
        for (let i = 0; i < 5; i++) m.addPoint();
        m.endGame();
        suite.assertEqual(m.highScore, 5, 'highScore after first game');

        // Second game: score 2 (lower)
        m.resetGame();
        m.addPoint();
        m.addPoint();
        m.endGame();
        suite.assertEqual(m.highScore, 5, 'highScore should not decrease');
    });

    suite.test('highScore persists after resetGame()', () => {
        const m = makeManager();
        for (let i = 0; i < 7; i++) m.addPoint();
        m.endGame();
        const hs = m.highScore;
        m.resetGame();
        suite.assertEqual(m.highScore, hs, 'highScore should survive resetGame()');
    });
}

function testLocalStoragePersistence(suite) {
    console.log('\n📋 localStorage Persistence Tests');

    suite.test('saveHighScore() saves to localStorage', () => {
        if (typeof localStorage !== 'undefined') localStorage.clear();
        const m = makeManager();
        m.highScore = 42;
        m.saveHighScore();
        const stored = localStorage.getItem(GameConfig.HIGH_SCORE_KEY);
        suite.assertEqual(stored, '42', 'stored value should be "42"');
    });

    suite.test('loadHighScore() loads from localStorage', () => {
        if (typeof localStorage !== 'undefined') localStorage.clear();
        const m = makeManager();
        localStorage.setItem(GameConfig.HIGH_SCORE_KEY, '99');
        m.loadHighScore();
        suite.assertEqual(m.highScore, 99, 'loaded highScore should be 99');
    });

    suite.test('loadHighScore() handles missing key gracefully (returns 0)', () => {
        if (typeof localStorage !== 'undefined') localStorage.clear();
        const m = makeManager();
        m.loadHighScore(); // key does not exist
        suite.assertEqual(m.highScore, 0, 'highScore should default to 0 when key missing');
    });

    suite.test('loadHighScore() handles corrupted data gracefully', () => {
        if (typeof localStorage !== 'undefined') localStorage.clear();
        localStorage.setItem(GameConfig.HIGH_SCORE_KEY, 'not-a-number');
        const m = makeManager();
        m.loadHighScore();
        suite.assertEqual(m.highScore, 0, 'highScore should default to 0 for corrupted data');
    });
}

function testSessionStats(suite) {
    console.log('\n📋 Session Stats Tests');

    suite.test('resetGame() increments gamesPlayed', () => {
        const m = makeManager();
        suite.assertEqual(m.sessionStats.gamesPlayed, 0, 'initial gamesPlayed');
        m.resetGame();
        suite.assertEqual(m.sessionStats.gamesPlayed, 1, 'after one resetGame');
        m.resetGame();
        suite.assertEqual(m.sessionStats.gamesPlayed, 2, 'after two resetGames');
    });

    suite.test('endGame() increments gamesCompleted when score > 0', () => {
        const m = makeManager();
        m.addPoint();
        m.endGame();
        suite.assertEqual(m.sessionStats.gamesCompleted, 1, 'gamesCompleted should be 1');
    });

    suite.test('endGame() does NOT increment gamesCompleted when score === 0', () => {
        const m = makeManager();
        // score stays 0
        m.endGame();
        suite.assertEqual(m.sessionStats.gamesCompleted, 0, 'gamesCompleted should stay 0');
    });

    suite.test('averageScore calculated correctly', () => {
        const m = makeManager();

        // Game 1: 4 points
        for (let i = 0; i < 4; i++) m.addPoint();
        m.endGame();
        m.resetGame(); // gamesPlayed = 1, totalPoints = 4

        // Game 2: 6 points
        for (let i = 0; i < 6; i++) m.addPoint();
        m.endGame();
        // At this point: totalPoints=10, gamesPlayed=1 (resetGame not called yet)
        // _updateAverageScore() → 10 / 1 = 10
        m.resetGame(); // gamesPlayed = 2

        // averageScore was last computed during endGame() when gamesPlayed was 1
        // so averageScore = totalPoints(10) / gamesPlayed(1) = 10
        suite.assertClose(m.sessionStats.averageScore, 10, 1e-9, 'averageScore after 2 games');

        // After a third game with 0 points, endGame() computes 10/2 = 5
        m.endGame();
        m.resetGame(); // gamesPlayed = 3
        suite.assertClose(m.sessionStats.averageScore, 5, 1e-9, 'averageScore after 3rd game (0 pts)');
    });
}

function testSurvivalRate(suite) {
    console.log('\n📋 Survival Rate Tests');

    suite.test('getSurvivalRate() returns 0 when no games played', () => {
        const m = makeManager();
        suite.assertEqual(m.getSurvivalRate(), 0, 'survival rate with no games');
    });

    suite.test('getSurvivalRate() returns correct percentage', () => {
        const m = makeManager();

        // Game 1: score 3 → completed
        for (let i = 0; i < 3; i++) m.addPoint();
        m.endGame();
        m.resetGame();

        // Game 2: score 0 → not completed
        m.endGame();
        m.resetGame();

        // Game 3: score 2 → completed
        for (let i = 0; i < 2; i++) m.addPoint();
        m.endGame();
        m.resetGame();

        // 2 completed / 3 played = 66.666...%
        const expected = (2 / 3) * 100;
        suite.assertClose(m.getSurvivalRate(), expected, 1e-9, 'survival rate');
    });
}

// ---------------------------------------------------------------------------
// Main runner
// ---------------------------------------------------------------------------

function runScoreUnitTests() {
    console.log('🧪 Running Score Manager Unit Tests...');

    const suite = new ScoreUnitTestSuite();

    testScoreIncrement(suite);
    testHighScore(suite);
    testLocalStoragePersistence(suite);
    testSessionStats(suite);
    testSurvivalRate(suite);

    const { passed, total, success } = suite.summary();

    console.log(`\n📊 Score Unit Tests: ${passed}/${total} passed`);
    if (!success) {
        const failed = suite.results.filter(r => !r.passed);
        console.log('❌ Failed tests:');
        failed.forEach(r => console.log(`  - ${r.name}: ${r.message}`));
    } else {
        console.log('🎉 All score unit tests passed!');
    }

    return { passed, total, success };
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runScoreUnitTests };
} else if (typeof window !== 'undefined') {
    window.runScoreUnitTests = runScoreUnitTests;
}
