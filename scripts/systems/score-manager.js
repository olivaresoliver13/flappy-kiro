/**
 * Flappy Kiro - Score Manager
 * Handles scoring, high score persistence, and session statistics
 */

class ScoreManager {
    constructor() {
        this.currentScore = 0;
        this.highScore = 0;
        this.sessionStats = {
            gamesPlayed: 0,
            gamesCompleted: 0,
            totalPoints: 0,
            averageScore: 0
        };
    }

    /**
     * Initialize the score manager by loading persisted data
     */
    init() {
        this.loadHighScore();
        this.loadStats();
    }

    /**
     * Increment current score by 1 point
     * Checks for new high score and emits score-update event
     */
    addPoint() {
        this.currentScore++;
        this.sessionStats.totalPoints++;

        if (this.currentScore > this.highScore) {
            this.highScore = this.currentScore;
            GameEvents.emit('new-high-score', { score: this.highScore });
        }

        GameEvents.emit('score-update', { score: this.currentScore, highScore: this.highScore });
    }

    /**
     * Reset current score to 0 and increment games played counter
     */
    resetGame() {
        this.currentScore = 0;
        this.sessionStats.gamesPlayed++;
    }

    /**
     * Called when a game ends - updates session stats and saves if new high score
     */
    endGame() {
        if (this.currentScore > 0) {
            this.sessionStats.gamesCompleted++;
        }

        this._updateAverageScore();

        if (this.currentScore >= this.highScore && this.currentScore > 0) {
            this.saveHighScore();
        }

        this.saveStats();
    }

    /**
     * Returns the current score
     * @returns {number}
     */
    getCurrentScore() {
        return this.currentScore;
    }

    /**
     * Returns the all-time high score
     * @returns {number}
     */
    getHighScore() {
        return this.highScore;
    }

    /**
     * Returns the session statistics object
     * @returns {Object}
     */
    getSessionStats() {
        return this.sessionStats;
    }

    /**
     * Returns the survival rate as a percentage
     * Calculated as (gamesCompleted / gamesPlayed) * 100
     * @returns {number}
     */
    getSurvivalRate() {
        if (this.sessionStats.gamesPlayed === 0) return 0;
        return (this.sessionStats.gamesCompleted / this.sessionStats.gamesPlayed) * 100;
    }

    /**
     * Saves the high score to localStorage with graceful degradation
     */
    saveHighScore() {
        try {
            localStorage.setItem(GameConfig.HIGH_SCORE_KEY, String(this.highScore));
        } catch (e) {
            console.warn('ScoreManager: Could not save high score to localStorage', e);
        }
    }

    /**
     * Loads the high score from localStorage with graceful degradation
     */
    loadHighScore() {
        try {
            const stored = localStorage.getItem(GameConfig.HIGH_SCORE_KEY);
            if (stored !== null) {
                const parsed = parseInt(stored, 10);
                this.highScore = isNaN(parsed) ? 0 : parsed;
            }
        } catch (e) {
            console.warn('ScoreManager: Could not load high score from localStorage', e);
            this.highScore = 0;
        }
    }

    /**
     * Saves session stats to localStorage
     */
    saveStats() {
        try {
            localStorage.setItem(GameConfig.STATS_KEY, JSON.stringify(this.sessionStats));
        } catch (e) {
            console.warn('ScoreManager: Could not save stats to localStorage', e);
        }
    }

    /**
     * Loads session stats from localStorage
     */
    loadStats() {
        try {
            const stored = localStorage.getItem(GameConfig.STATS_KEY);
            if (stored !== null) {
                const parsed = JSON.parse(stored);
                this.sessionStats = {
                    gamesPlayed: parsed.gamesPlayed || 0,
                    gamesCompleted: parsed.gamesCompleted || 0,
                    totalPoints: parsed.totalPoints || 0,
                    averageScore: parsed.averageScore || 0
                };
            }
        } catch (e) {
            console.warn('ScoreManager: Could not load stats from localStorage', e);
        }
    }

    /**
     * Full reset including current score and session stats
     */
    reset() {
        this.currentScore = 0;
        this.sessionStats = {
            gamesPlayed: 0,
            gamesCompleted: 0,
            totalPoints: 0,
            averageScore: 0
        };
    }

    // --- Private helpers ---

    _updateAverageScore() {
        const { gamesPlayed, totalPoints } = this.sessionStats;
        this.sessionStats.averageScore = gamesPlayed > 0 ? totalPoints / gamesPlayed : 0;
    }
}

// Expose globally in browser context
if (typeof window !== 'undefined') {
    window.ScoreManager = ScoreManager;
}

// Export for Node.js / test environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ScoreManager;
}
