/**
 * Flappy Kiro - State Manager
 * Manages game state transitions and state-specific logic
 */

class StateManager {
    constructor(gameEngine) {
        this.gameEngine = gameEngine;
        this.states = new Map();
        this.currentState = null;
        this.previousState = null;
        this.transitionTime = 0;
        this.isTransitioning = false;
        this.transitionDuration = GameConfig.TRANSITION_DURATION; // 300ms
        this.transitionAlpha = 0;
        this.transitionType = 'fade'; // 'fade', 'slide', 'death'
        this.deathAnimationTime = 0;
        this.deathAnimationDuration = 1000; // 1 second death animation
    }

    init() {
        // Register self on the game engine so state classes can access it
        if (this.gameEngine && !this.gameEngine.stateManager) {
            this.gameEngine.stateManager = this;
        }

        // Create and register all game states
        this.registerState(GameState.LOADING, new LoadingState(this.gameEngine));
        this.registerState(GameState.MENU, new MenuState(this.gameEngine));
        this.registerState(GameState.PLAYING, new PlayingState(this.gameEngine));
        this.registerState(GameState.PAUSED, new PausedState(this.gameEngine));
        this.registerState(GameState.GAME_OVER, new GameOverState(this.gameEngine));
        
        // Start in loading state
        this.setState(GameState.LOADING);
    }

    registerState(stateName, stateInstance) {
        this.states.set(stateName, stateInstance);
    }

    setState(newState, transitionType = 'fade') {
        if (this.currentState === newState) return;
        
        console.log(`State transition: ${this.currentState} -> ${newState} (${transitionType})`);
        
        // Special handling for death transition
        if (newState === GameState.GAME_OVER && this.currentState === GameState.PLAYING) {
            this.transitionType = 'death';
            this.deathAnimationTime = 0;
        } else {
            this.transitionType = transitionType;
        }
        
        // Exit current state
        if (this.currentState && this.states.has(this.currentState)) {
            this.states.get(this.currentState).exit();
        }
        
        this.previousState = this.currentState;
        this.currentState = newState;
        
        // Enter new state
        if (this.states.has(newState)) {
            this.states.get(newState).enter();
        }
        
        this.isTransitioning = true;
        this.transitionTime = 0;
        this.transitionAlpha = 0;
    }

    getCurrentState() {
        return this.currentState;
    }

    getPreviousState() {
        return this.previousState;
    }
    
    isInTransition() {
        return this.isTransitioning;
    }
    
    getTransitionProgress() {
        if (!this.isTransitioning) return 0;
        
        if (this.transitionType === 'death') {
            return Math.min(this.deathAnimationTime / this.deathAnimationDuration, 1);
        } else {
            return Math.min(this.transitionTime / this.transitionDuration, 1);
        }
    }
    
    getTransitionType() {
        return this.transitionType;
    }
    
    // Method to trigger death transition with animation
    triggerGameOver() {
        this.setState(GameState.GAME_OVER, 'death');
    }
    
    // Method to pause game (can be called from input manager)
    pauseGame() {
        if (this.currentState === GameState.PLAYING) {
            this.setState(GameState.PAUSED, 'fade');
        }
    }
    
    // Method to resume game
    resumeGame() {
        if (this.currentState === GameState.PAUSED) {
            this.setState(GameState.PLAYING, 'fade');
        }
    }

    update(deltaTime) {
        if (this.isTransitioning) {
            this.transitionTime += deltaTime;
            
            // Handle death animation separately
            if (this.transitionType === 'death') {
                this.deathAnimationTime += deltaTime;
                
                // Death animation progress (0 to 1)
                const deathProgress = Math.min(this.deathAnimationTime / this.deathAnimationDuration, 1);
                
                // Complete death animation and transition to game over
                if (deathProgress >= 1) {
                    this.isTransitioning = false;
                    this.transitionTime = 0;
                    this.deathAnimationTime = 0;
                }
            } else {
                // Normal transition handling
                const progress = Math.min(this.transitionTime / this.transitionDuration, 1);
                
                // Calculate transition alpha for fade effects
                if (this.transitionType === 'fade') {
                    this.transitionAlpha = Math.sin(progress * Math.PI); // Smooth fade in/out
                } else {
                    this.transitionAlpha = progress;
                }
                
                // Complete transition
                if (progress >= 1) {
                    this.isTransitioning = false;
                    this.transitionTime = 0;
                    this.transitionAlpha = 0;
                }
            }
        }
        
        // Update current state
        if (this.currentState && this.states.has(this.currentState)) {
            this.states.get(this.currentState).update(deltaTime);
        }
    }

    render(renderer, alpha) {
        // Render current state
        if (this.currentState && this.states.has(this.currentState)) {
            this.states.get(this.currentState).render(renderer, alpha);
        }
        
        // Render transition effects
        if (this.isTransitioning) {
            this.renderTransitionEffect(renderer);
        }
    }
    
    renderTransitionEffect(renderer) {
        const ctx = renderer.ctx;
        const canvas = renderer.canvas;
        
        if (this.transitionType === 'death') {
            // Death animation effect
            const progress = Math.min(this.deathAnimationTime / this.deathAnimationDuration, 1);
            
            // Screen shake effect
            const shakeIntensity = (1 - progress) * 10;
            const shakeX = (Math.random() - 0.5) * shakeIntensity;
            const shakeY = (Math.random() - 0.5) * shakeIntensity;
            
            ctx.save();
            ctx.translate(shakeX, shakeY);
            
            // Red flash effect
            const flashAlpha = Math.sin(progress * Math.PI * 4) * (1 - progress) * 0.3;
            if (flashAlpha > 0) {
                ctx.fillStyle = `rgba(255, 0, 0, ${flashAlpha})`;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            
            // Fade to black at the end
            if (progress > 0.7) {
                const fadeAlpha = (progress - 0.7) / 0.3;
                ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            
            ctx.restore();
            
        } else if (this.transitionType === 'fade') {
            // Fade transition effect
            if (this.transitionAlpha > 0) {
                ctx.fillStyle = `rgba(0, 0, 0, ${this.transitionAlpha * 0.5})`;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
        }
        
        // Transition progress indicator (optional visual feedback)
        if (window.DEBUG_MODE && this.isTransitioning) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.font = '16px Arial';
            ctx.fillText(`Transition: ${this.transitionType} (${Math.round(this.transitionTime)}ms)`, 10, canvas.height - 30);
        }
    }

    handleInput(inputEvent) {
        if (this.currentState && this.states.has(this.currentState)) {
            this.states.get(this.currentState).handleInput(inputEvent);
        }
    }
}

/**
 * Base State Class
 */
class GameStateBase extends State {
    constructor(gameEngine) {
        super();
        this.gameEngine = gameEngine;
    }

    enter() {
        console.log(`Entering ${this.name} state`);
    }

    exit() {
        console.log(`Exiting ${this.name} state`);
    }

    update(deltaTime) {
        // Override in subclasses
    }

    render(renderer, alpha) {
        // Override in subclasses
    }

    handleInput(inputEvent) {
        // Override in subclasses
    }
}

/**
 * Loading State
 */
class LoadingState extends GameStateBase {
    constructor(gameEngine) {
        super(gameEngine);
        this.name = 'Loading';
        this.loadingProgress = 0;
    }

    enter() {
        super.enter();
        // Loading is handled by the game engine initialization
    }

    update(deltaTime) {
        // Simulate loading progress
        this.loadingProgress = Math.min(100, this.loadingProgress + deltaTime * 0.1);
    }

    render(renderer, alpha) {
        // Loading screen is handled by HTML/CSS
    }
}

/**
 * Menu State
 */
class MenuState extends GameStateBase {
    constructor(gameEngine) {
        super(gameEngine);
        this.name = 'Menu';
    }

    enter() {
        super.enter();
        this.updateHighScoreDisplay();

        // Show menu screen, hide others
        const menuScreen = document.getElementById('menu-screen');
        if (menuScreen) menuScreen.classList.remove('hidden');
        const hud = document.getElementById('game-hud');
        if (hud) hud.classList.add('hidden');
        const gameOverScreen = document.getElementById('game-over-screen');
        if (gameOverScreen) gameOverScreen.classList.add('hidden');
    }

    handleInput(inputEvent) {
        // Any input starts the game with 300ms transition
        if (inputEvent.type === InputType.KEYBOARD ||
            inputEvent.type === InputType.MOUSE ||
            inputEvent.type === InputType.TOUCH) {
            console.log('Primera acción detectada - iniciando juego con transición de 300ms');
            this.gameEngine.stateManager.setState(GameState.PLAYING, 'fade');
        }
    }

    updateHighScoreDisplay() {
        const highScore = this.gameEngine.scoreManager
            ? this.gameEngine.scoreManager.getHighScore()
            : parseInt(localStorage.getItem(GameConfig.HIGH_SCORE_KEY) || '0', 10);

        const valueEl = document.getElementById('high-score-value');
        if (valueEl) valueEl.textContent = highScore;

        // Detect touch device and mark body so CSS can show the right instructions
        const isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        if (isMobile) {
            document.body.classList.add('is-mobile');
        } else {
            document.body.classList.remove('is-mobile');
        }
    }

    render(renderer, alpha) {
        // Render animated background behind the HTML menu overlay
        const ge = this.gameEngine;
        if (ge.background) ge.background.render(renderer.ctx);
    }

    update(deltaTime) {
        const ge = this.gameEngine;
        if (ge.background) ge.background.update(deltaTime);
    }
}

/**
 * Playing State
 */
class PlayingState extends GameStateBase {
    constructor(gameEngine) {
        super(gameEngine);
        this.name = 'Playing';
    }

    enter() {
        super.enter();
        console.log('Iniciando jugabilidad...');

        const ge = this.gameEngine;

        // Reset all game systems for a fresh round
        if (ge.player) ge.player.reset(100, GameConfig.CANVAS_HEIGHT / 2);
        if (ge.pipeSystem) ge.pipeSystem.reset();
        if (ge.collisionSystem) ge.collisionSystem.reset();
        if (ge.scoreManager) ge.scoreManager.resetGame();
        if (ge.particleSystem) ge.particleSystem.reset();
        if (ge.background) ge.background.reset();
        if (ge.physicsSystem) {
            ge.physicsSystem.clear();
            if (ge.player) ge.physicsSystem.addEntity(ge.player.physics);
        }

        // Show HUD, hide other screens
        this._showHUD();

        // Listen for jump events to drive the player
        this._jumpListenerId = GameEvents.on('player-jump', () => {
            if (ge.player && ge.player.isAlive) {
                ge.player.jump();
                if (ge.audioSystem) ge.audioSystem.play('jump');
            }
        });

        // Listen for game-over event from collision system
        this._gameOverListenerId = GameEvents.on('game-over', (data) => {
            if (ge.stateManager.getCurrentState() === GameState.PLAYING) {
                if (ge.audioSystem) ge.audioSystem.play('game_over');
                if (ge.particleSystem && ge.player) {
                    ge.particleSystem.createDeathExplosion(ge.player.getCenter());
                }
                if (ge.scoreManager) ge.scoreManager.endGame();
                ge.stateManager.triggerGameOver();
            }
        });
    }

    exit() {
        super.exit();
        // Clean up event listeners
        if (this._jumpListenerId) {
            GameEvents.off('player-jump', this._jumpListenerId);
            this._jumpListenerId = null;
        }
        if (this._gameOverListenerId) {
            GameEvents.off('game-over', this._gameOverListenerId);
            this._gameOverListenerId = null;
        }
    }

    update(deltaTime) {
        const ge = this.gameEngine;
        const score = ge.scoreManager ? ge.scoreManager.getCurrentScore() : 0;

        // Update background parallax
        if (ge.background) ge.background.update(deltaTime);

        // Update physics
        if (ge.physicsSystem) ge.physicsSystem.update(deltaTime);

        // Update player
        if (ge.player) ge.player.update(deltaTime);

        // Update pipes
        if (ge.pipeSystem) ge.pipeSystem.update(deltaTime, score);

        // Update particles
        if (ge.particleSystem) ge.particleSystem.update(deltaTime);

        // Ghost trail effect
        if (ge.particleSystem && ge.player && ge.player.isAlive) {
            ge.particleSystem.createGhostTrail(ge.player.getCenter());
        }

        // Collision detection
        if (ge.collisionSystem && ge.player && ge.pipeSystem) {
            const pipes = ge.pipeSystem.getPipes();
            ge.collisionSystem.update(ge.player, pipes, GameConfig.CANVAS_HEIGHT);

            // Scoring: check if player passed pipes
            if (ge.scoreManager) {
                const passed = ge.collisionSystem.checkScoring(ge.player, pipes);
                passed.forEach(() => {
                    ge.scoreManager.addPoint();
                    this._updateScoreDisplay(ge.scoreManager.getCurrentScore());
                });
            }
        }

        // Update FPS counter (only visible in debug mode)
        this._updateFPSDisplay();
    }

    render(renderer, alpha) {
        const ge = this.gameEngine;
        const ctx = renderer.ctx;

        // Background
        if (ge.background) ge.background.render(ctx);

        // Pipes
        if (ge.pipeSystem) ge.pipeSystem.render(ctx);

        // Player
        if (ge.player) ge.player.render(renderer);

        // Particles
        if (ge.particleSystem) ge.particleSystem.render(ctx);
    }

    handleInput(inputEvent) {
        // Handle ESC key for pausing
        if (inputEvent.type === InputType.KEYBOARD && inputEvent.key === 'Escape') {
            console.log('ESC presionado - pausando juego');
            this.gameEngine.stateManager.pauseGame();
        }
        // Jump is handled via GameEvents ('player-jump') emitted by InputManager
    }

    // ── Private helpers ──────────────────────────────────────────────────────

    _showHUD() {
        const hud = document.getElementById('game-hud');
        if (hud) hud.classList.remove('hidden');
        const menuScreen = document.getElementById('menu-screen');
        if (menuScreen) menuScreen.classList.add('hidden');
        const gameOverScreen = document.getElementById('game-over-screen');
        if (gameOverScreen) gameOverScreen.classList.add('hidden');
        this._updateScoreDisplay(0);

        // Show high score in HUD
        const hudHighScore = document.getElementById('hud-high-score');
        if (hudHighScore) {
            const hs = this.gameEngine.scoreManager
                ? this.gameEngine.scoreManager.getHighScore()
                : parseInt(localStorage.getItem(GameConfig.HIGH_SCORE_KEY) || '0', 10);
            hudHighScore.textContent = hs > 0 ? `🏆 ${hs}` : '';
        }
    }

    _updateScoreDisplay(score) {
        const el = document.getElementById('current-score');
        if (el) el.textContent = score;
    }

    _updateFPSDisplay() {
        const fpsEl = document.getElementById('fps-counter');
        if (!fpsEl) return;
        const fps = this.gameEngine.getFPS ? Math.round(this.gameEngine.getFPS()) : 0;
        fpsEl.textContent = `${fps} FPS`;
    }
}

/**
 * Paused State
 */
class PausedState extends GameStateBase {
    constructor(gameEngine) {
        super(gameEngine);
        this.name = 'Paused';
    }

    enter() {
        super.enter();
        console.log('Juego pausado');
    }

    handleInput(inputEvent) {
        // Resume on any input except ESC (which should toggle pause)
        if (inputEvent.type === InputType.KEYBOARD && inputEvent.key === 'Escape') {
            // ESC toggles back to playing
            this.gameEngine.stateManager.resumeGame();
        } else if (inputEvent.type === InputType.MOUSE || inputEvent.type === InputType.TOUCH) {
            // Mouse/touch resumes game
            this.gameEngine.stateManager.resumeGame();
        }
    }

    render(renderer, alpha) {
        // Render the game underneath the pause overlay
        const ge = this.gameEngine;
        const ctx = renderer.ctx;
        if (ge.background) ge.background.render(ctx);
        if (ge.pipeSystem) ge.pipeSystem.render(ctx);
        if (ge.player) ge.player.render(renderer);
        if (ge.particleSystem) ge.particleSystem.render(ctx);

        // Show pause overlay with improved styling
        const canvas = renderer.canvas;
        
        // Semi-transparent dark overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Pause text with ghostly theme
        ctx.save();
        ctx.fillStyle = '#9b59b6'; // Purple color for ghost theme
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        
        // Main pause text with outline
        ctx.strokeText('PAUSADO', centerX, centerY);
        ctx.fillText('PAUSADO', centerX, centerY);
        
        // Instructions with smaller font
        ctx.font = '24px Arial';
        ctx.fillStyle = 'white';
        ctx.fillText('Presiona ESC o toca para continuar', centerX, centerY + 60);
        
        // Optional: Add a subtle pulsing effect
        const pulseAlpha = 0.5 + 0.3 * Math.sin(Date.now() * 0.003);
        ctx.fillStyle = `rgba(155, 89, 182, ${pulseAlpha})`;
        ctx.fillText('⏸', centerX, centerY - 80);
        
        ctx.restore();
    }
}

/**
 * Game Over State
 */
class GameOverState extends GameStateBase {
    constructor(gameEngine) {
        super(gameEngine);
        this.name = 'GameOver';
        this._restartBound = null;
    }

    enter() {
        super.enter();
        console.log('Fin del juego');
        this._showGameOverScreen();
    }

    exit() {
        super.exit();
        // Remove restart button listener
        const btn = document.getElementById('restart-btn');
        if (btn && this._restartBound) {
            btn.removeEventListener('click', this._restartBound);
            this._restartBound = null;
        }
        const gameOverScreen = document.getElementById('game-over-screen');
        if (gameOverScreen) gameOverScreen.classList.add('hidden');
    }

    _showGameOverScreen() {
        const ge = this.gameEngine;
        const scoreManager = ge.scoreManager;

        const currentScore = scoreManager ? scoreManager.getCurrentScore() : 0;
        const highScore = scoreManager ? scoreManager.getHighScore() : 0;
        const isNewRecord = currentScore > 0 && currentScore >= highScore;

        // Final score (big number)
        const finalScoreEl = document.getElementById('final-score');
        if (finalScoreEl) finalScoreEl.textContent = currentScore;

        // New record badge
        const newRecordEl = document.getElementById('new-record-badge');
        if (newRecordEl) {
            if (isNewRecord) {
                newRecordEl.classList.remove('hidden');
            } else {
                newRecordEl.classList.add('hidden');
            }
        }

        // High score line (only show when not a new record, to avoid redundancy)
        const hsDisplayEl = document.getElementById('high-score-display');
        if (hsDisplayEl) {
            hsDisplayEl.textContent = isNewRecord ? '' : `🏆 Récord: ${highScore}`;
        }

        // Session stats with structured rows
        const statsEl = document.getElementById('session-stats');
        if (statsEl && scoreManager) {
            const stats = scoreManager.getSessionStats();
            const survival = scoreManager.getSurvivalRate().toFixed(0);
            const avg = stats.averageScore ? stats.averageScore.toFixed(1) : '0.0';
            statsEl.innerHTML = `
                <div class="stat-row">
                    <span class="stat-label">Partidas jugadas</span>
                    <span class="stat-value">${stats.gamesPlayed}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Puntuación media</span>
                    <span class="stat-value">${avg}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">Tasa de supervivencia</span>
                    <span class="stat-value">${survival}%</span>
                </div>`;
        }

        // Show game over screen
        const gameOverScreen = document.getElementById('game-over-screen');
        if (gameOverScreen) gameOverScreen.classList.remove('hidden');

        // Hide HUD
        const hud = document.getElementById('game-hud');
        if (hud) hud.classList.add('hidden');

        // Wire up restart button
        const btn = document.getElementById('restart-btn');
        if (btn) {
            this._restartBound = () => this._restart();
            btn.addEventListener('click', this._restartBound);
        }
    }

    _restart() {
        this.gameEngine.stateManager.setState(GameState.PLAYING, 'fade');
    }

    handleInput(inputEvent) {
        // Space / click / touch restarts directly to PLAYING
        if (inputEvent.type === InputType.KEYBOARD ||
            inputEvent.type === InputType.MOUSE ||
            inputEvent.type === InputType.TOUCH) {
            console.log('Reiniciando desde Game Over');
            this._restart();
        }
    }

    render(renderer, alpha) {
        // Render the last game frame underneath the overlay
        const ge = this.gameEngine;
        const ctx = renderer.ctx;
        if (ge.background) ge.background.render(ctx);
        if (ge.pipeSystem) ge.pipeSystem.render(ctx);
        if (ge.player) ge.player.render(renderer);
        if (ge.particleSystem) ge.particleSystem.render(ctx);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        StateManager,
        LoadingState,
        MenuState,
        PlayingState,
        PausedState,
        GameOverState
    };
}