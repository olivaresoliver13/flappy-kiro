/**
 * Flappy Kiro - Game Engine Core
 * Main game engine class that orchestrates all game systems
 */

class GameEngine {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // Core systems
        this.stateManager = null;
        this.inputManager = null;
        this.assetManager = null;
        this.audioSystem = null;
        this.renderer = null;
        this.performanceMonitor = null;
        this.viewportManager = null;
        
        // Game objects
        this.player = null;
        this.pipeSystem = null;
        this.physicsSystem = null;
        this.collisionSystem = null;
        this.scoreManager = null;
        this.particleSystem = null;
        this.background = null;
        
        // Game loop
        this.gameLoop = null;
        
        // Error handling
        this.errorHandler = ErrorHandler.getInstance();
        
        // Basic canvas setup (full init happens in initializeSystems)
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.textBaseline = 'top';
    }

    async init() {
        try {
            console.log('Initializing Flappy Kiro...');
            
            // Initialize error handling
            this.errorHandler.init();
            
            // Initialize core systems
            await this.initializeSystems();
            
            // Set up event listeners
            this.setupEventListeners();
            
            console.log('Game engine initialized successfully');
            return true;
            
        } catch (error) {
            this.errorHandler.handleError(new GameError('INIT_FAILED', error.message));
            return false;
        }
    }

    async initializeSystems() {
        // Initialize asset manager first
        this.assetManager = new AssetManager();
        await this.assetManager.init();
        
        // Initialize audio system
        this.audioSystem = new AudioSystem();
        await this.audioSystem.init();
        
        // Initialize viewport manager
        this.viewportManager = new ViewportManager(this.canvas);
        this.viewportManager.init();
        
        // Initialize input manager
        this.inputManager = new InputManager();
        this.inputManager.init(this);
        
        // Initialize physics system
        this.physicsSystem = new PhysicsSystem();
        
        // Initialize collision system
        this.collisionSystem = new CollisionSystem();
        
        // Initialize score manager
        this.scoreManager = new ScoreManager();
        this.scoreManager.init();
        
        // Initialize particle system
        this.particleSystem = new ParticleSystem(GameConfig.MAX_PARTICLES_DESKTOP);
        
        // Initialize background system
        this.background = new ParallaxBackground(GameConfig.CANVAS_WIDTH, GameConfig.CANVAS_HEIGHT);
        this.background.init();
        
        // Initialize renderer
        this.renderer = new Renderer(this.canvas);
        
        // Initialize performance monitor
        this.performanceMonitor = new PerformanceMonitor();
        
        // Create player (needs assetManager for sprite)
        this.player = new Player(100, GameConfig.CANVAS_HEIGHT / 2);
        this.player.init(this.assetManager);
        
        // Create pipe system
        this.pipeSystem = new PipeSystem(GameConfig.CANVAS_WIDTH, GameConfig.CANVAS_HEIGHT);
        
        // Initialize state manager (this will create game states)
        this.stateManager = new StateManager(this);
        this.stateManager.init();
        
        // Initialize game loop
        this.gameLoop = new GameLoop(this);
    }

    setupEventListeners() {
        // Handle visibility change (tab switching)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.pause();
            } else {
                this.resume();
            }
        });
        
        // Handle window focus/blur
        window.addEventListener('blur', () => this.pause());
        window.addEventListener('focus', () => this.resume());
        
        // Handle errors
        window.addEventListener('error', (event) => {
            this.errorHandler.handleError(new GameError('RUNTIME_ERROR', event.error.message));
        });
    }

    start() {
        if (this.gameLoop && this.gameLoop.isRunning) return;
        
        console.log('Starting game engine...');
        if (this.gameLoop) {
            this.gameLoop.start();
        }
    }

    pause() {
        if (!this.gameLoop || !this.gameLoop.isRunning) return;
        
        console.log('Game paused');
        this.gameLoop.pause();
        
        // Pause audio
        if (this.audioSystem) {
            this.audioSystem.pauseAll();
        }
        
        // Notify state manager
        if (this.stateManager && this.stateManager.getCurrentState() === GameState.PLAYING) {
            this.stateManager.setState(GameState.PAUSED);
        }
    }

    resume() {
        if (!this.gameLoop) return;
        
        console.log('Game resumed');
        this.gameLoop.resume();
        
        // Resume audio
        if (this.audioSystem) {
            this.audioSystem.resumeAll();
        }
        
        // Notify state manager
        if (this.stateManager && this.stateManager.getCurrentState() === GameState.PAUSED) {
            this.stateManager.setState(GameState.PLAYING);
        }
    }

    stop() {
        console.log('Game stopped');
        
        if (this.gameLoop) {
            this.gameLoop.stop();
        }
        
        // Stop all systems
        if (this.audioSystem) {
            this.audioSystem.stopAll();
        }
    }

    getFPS() {
        return this.gameLoop ? this.gameLoop.getCurrentFPS() : 0;
    }

    getAverageFPS() {
        return this.gameLoop ? this.gameLoop.getAverageFPS() : 0;
    }

    getLoopStats() {
        return this.gameLoop ? this.gameLoop.getLoopStats() : null;
    }

    // Public API methods
    getCurrentState() {
        return this.stateManager?.getCurrentState() || GameState.LOADING;
    }

    setState(newState) {
        if (this.stateManager) {
            this.stateManager.setState(newState);
        }
    }

    getCanvas() {
        return this.canvas;
    }

    getContext() {
        return this.ctx;
    }

    getRenderer() {
        return this.renderer;
    }

    getInputManager() {
        return this.inputManager;
    }

    getAudioSystem() {
        return this.audioSystem;
    }

    getAssetManager() {
        return this.assetManager;
    }

    getPerformanceMonitor() {
        return this.performanceMonitor;
    }

    getGameLoop() {
        return this.gameLoop;
    }

    // Utility methods
    screenToWorld(screenPos) {
        // Convert screen coordinates to world coordinates
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return new Vector2(
            (screenPos.x - rect.left) * scaleX,
            (screenPos.y - rect.top) * scaleY
        );
    }

    worldToScreen(worldPos) {
        // Convert world coordinates to screen coordinates
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = rect.width / this.canvas.width;
        const scaleY = rect.height / this.canvas.height;
        
        return new Vector2(
            worldPos.x * scaleX + rect.left,
            worldPos.y * scaleY + rect.top
        );
    }
}

/**
 * Viewport Manager for responsive design
 * NOTE: The full ViewportManager is defined in scripts/systems/viewport-manager.js
 * This stub is kept for backward compatibility only.
 */

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { GameEngine };
}