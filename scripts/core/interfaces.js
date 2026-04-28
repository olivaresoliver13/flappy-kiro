/**
 * Flappy Kiro - Core Interfaces and Enums
 * TypeScript-style interfaces implemented as JavaScript classes and constants
 */

// Game States Enum
const GameState = {
    LOADING: 'loading',
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'game_over'
};

// Performance Modes Enum
const PerformanceMode = {
    HIGH: 'high',
    MEDIUM: 'medium',
    LOW: 'low'
};

// Input Types Enum
const InputType = {
    KEYBOARD: 'keyboard',
    MOUSE: 'mouse',
    TOUCH: 'touch'
};

// Audio States Enum
const AudioState = {
    AVAILABLE: 'available',
    UNAVAILABLE: 'unavailable',
    DISABLED: 'disabled'
};

/**
 * Rectangle interface for collision detection
 */
class Rectangle {
    constructor(x = 0, y = 0, width = 0, height = 0) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    get left() { return this.x; }
    get right() { return this.x + this.width; }
    get top() { return this.y; }
    get bottom() { return this.y + this.height; }
    get centerX() { return this.x + this.width / 2; }
    get centerY() { return this.y + this.height / 2; }

    intersects(other) {
        return !(this.right < other.left || 
                this.left > other.right || 
                this.bottom < other.top || 
                this.top > other.bottom);
    }

    contains(x, y) {
        return x >= this.left && x <= this.right && 
               y >= this.top && y <= this.bottom;
    }

    clone() {
        return new Rectangle(this.x, this.y, this.width, this.height);
    }
}

/**
 * Physics Component interface
 */
class PhysicsComponent {
    constructor() {
        this.position = new Vector2(0, 0);
        this.velocity = new Vector2(0, 0);
        this.acceleration = new Vector2(0, 0);
        this.mass = 1.0;
    }

    applyForce(force) {
        // F = ma, so a = F/m
        const acceleration = force.divide(this.mass);
        this.acceleration.addMut(acceleration);
    }

    update(deltaTime) {
        // Update velocity with acceleration
        this.velocity.addMut(this.acceleration.multiply(deltaTime));
        
        // Update position with velocity
        this.position.addMut(this.velocity.multiply(deltaTime));
        
        // Reset acceleration for next frame
        this.acceleration.set(0, 0);
    }
}

/**
 * Collider interface for collision detection
 */
class Collider {
    constructor(bounds, isTrigger = false, onCollision = null) {
        this.bounds = bounds instanceof Rectangle ? bounds : new Rectangle();
        this.isTrigger = isTrigger;
        this.onCollision = onCollision;
        this.enabled = true;
    }

    updateBounds(x, y, width, height) {
        this.bounds.x = x;
        this.bounds.y = y;
        this.bounds.width = width;
        this.bounds.height = height;
    }
}

/**
 * Renderable interface for objects that can be drawn
 */
class Renderable {
    constructor() {
        this.visible = true;
        this.layer = 0; // For z-ordering
        this.alpha = 1.0;
    }

    render(renderer) {
        // To be implemented by subclasses
        throw new Error('render() method must be implemented');
    }
}

/**
 * Game Object base class combining common interfaces
 */
class GameObject extends Renderable {
    constructor(x = 0, y = 0) {
        super();
        this.position = new Vector2(x, y);
        this.active = true;
        this.id = GameObject.generateId();
    }

    static generateId() {
        return '_' + Math.random().toString(36).substr(2, 9);
    }

    update(deltaTime) {
        // To be implemented by subclasses
    }

    destroy() {
        this.active = false;
    }
}

/**
 * State interface for game state management
 */
class State {
    constructor(name) {
        this.name = name;
    }

    enter() {
        // Called when entering this state
    }

    exit() {
        // Called when exiting this state
    }

    update(deltaTime) {
        // Called every frame while in this state
    }

    render(renderer) {
        // Called every frame for rendering
    }

    handleInput(inputEvent) {
        // Called when input events occur
    }
}

/**
 * Input Event structure
 */
class InputEvent {
    constructor(type, key = null, position = null) {
        this.type = type; // InputType enum value
        this.key = key;   // For keyboard events
        this.position = position; // Vector2 for mouse/touch events
        this.timestamp = performance.now();
    }
}

/**
 * Game Configuration constants
 */
const GameConfig = {
    // Canvas settings
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 600,
    ASPECT_RATIO: 4/3,
    
    // Performance settings
    TARGET_FPS: 60,
    MIN_FPS: 30,
    FRAME_TIME: 1000 / 60, // 16.67ms
    
    // Physics constants
    GRAVITY: 0.18,          // pixels per frame²
    MAX_FALL_SPEED: 4,      // pixels per frame
    JUMP_FORCE: -3.8,       // pixels per frame
    HORIZONTAL_SPEED: 0,    // pipes move, player stays horizontally
    
    // Player settings
    PLAYER_SIZE: 32,        // 32x32 hitbox
    PLAYER_SPRITE: 'assets/ghosty.png',
    
    // Pipe settings — start very slow, speed up with score
    INITIAL_GAP_SIZE: 200,  // pixels
    INITIAL_SPACING: 450,   // pixels
    INITIAL_PIPE_SPEED: 0.8, // pixels per frame (very slow start)
    MIN_GAP_SIZE: 130,      // pixels
    MIN_SPACING: 260,       // pixels
    MAX_PIPE_SPEED: 4.0,    // pixels per frame (reached at high score)
    
    // Difficulty progression — speed is the main driver
    GAP_REDUCTION_INTERVAL: 15,    // every 15 points
    GAP_REDUCTION_AMOUNT: 5,       // pixels
    SPACING_REDUCTION_INTERVAL: 20, // every 20 points
    SPACING_REDUCTION_AMOUNT: 10,   // pixels
    SPEED_INCREASE_INTERVAL: 5,     // every 5 points (frequent speed bumps)
    SPEED_INCREASE_AMOUNT: 0.2,     // pixels per frame per bump
    
    // Audio settings
    JUMP_SOUND: 'assets/jump.wav',
    GAME_OVER_SOUND: 'assets/game_over.wav',
    MASTER_VOLUME: 1.0,
    SFX_VOLUME: 0.8,
    
    // UI timing
    GAME_OVER_DELAY: 100,   // ms
    TRANSITION_DURATION: 300, // ms
    
    // Storage keys
    HIGH_SCORE_KEY: 'flappy-kiro-high-score',
    SETTINGS_KEY: 'flappy-kiro-settings',
    STATS_KEY: 'flappy-kiro-stats',
    
    // Debug settings
    DEBUG_DRAW_HITBOXES: false,
    
    // Performance thresholds
    MAX_MEMORY_MB: 50,
    MAX_LOAD_TIME_MS: 3000,
    PERFORMANCE_CHECK_INTERVAL: 1000, // ms
    
    // Mobile optimizations
    MAX_PARTICLES_MOBILE: 50,
    MAX_PARTICLES_DESKTOP: 100,
    MAX_CONCURRENT_SOUNDS: 3
};

/**
 * Session Statistics structure
 */
class SessionStats {
    constructor() {
        this.gamesPlayed = 0;
        this.totalPoints = 0;
        this.totalPlayTime = 0;
        this.highScore = 0;
        this.averageScore = 0;
        this.survivalRate = 0;
        this.startTime = Date.now();
    }

    updateStats() {
        this.averageScore = this.gamesPlayed > 0 ? this.totalPoints / this.gamesPlayed : 0;
        this.survivalRate = this.gamesPlayed > 0 ? (this.totalPoints / this.gamesPlayed) * 100 : 0;
        this.totalPlayTime = Date.now() - this.startTime;
    }

    reset() {
        this.gamesPlayed = 0;
        this.totalPoints = 0;
        this.totalPlayTime = 0;
        this.averageScore = 0;
        this.survivalRate = 0;
        this.startTime = Date.now();
    }
}

/**
 * Game Error class for error handling
 */
class GameError extends Error {
    constructor(type, message, assetName = null) {
        super(message);
        this.type = type;
        this.assetName = assetName;
        this.timestamp = Date.now();
    }
}

// Export all interfaces and constants for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        GameState,
        PerformanceMode,
        InputType,
        AudioState,
        Rectangle,
        PhysicsComponent,
        Collider,
        Renderable,
        GameObject,
        State,
        InputEvent,
        GameConfig,
        SessionStats,
        GameError
    };
}