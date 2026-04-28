/**
 * Flappy Kiro - Input Manager
 * Handles keyboard, mouse, and touch input across all platforms
 */

class InputManager {
    constructor() {
        this.keys = new Set();
        this.mousePosition = new Vector2(0, 0);
        this.touches = new Map();
        this.inputEvents = [];
        this.gameEngine = null;
        
        // Input state
        this.isMouseDown = false;
        this.isTouchActive = false;
        
        // Event listeners
        this.boundHandlers = {
            keyDown: this.handleKeyDown.bind(this),
            keyUp: this.handleKeyUp.bind(this),
            mouseDown: this.handleMouseDown.bind(this),
            mouseUp: this.handleMouseUp.bind(this),
            mouseMove: this.handleMouseMove.bind(this),
            touchStart: this.handleTouchStart.bind(this),
            touchEnd: this.handleTouchEnd.bind(this),
            touchMove: this.handleTouchMove.bind(this),
            contextMenu: this.handleContextMenu.bind(this)
        };
    }

    init(gameEngine = null) {
        this.gameEngine = gameEngine;
        this.setupEventListeners();
        console.log('Input Manager initialized');
    }

    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', this.boundHandlers.keyDown);
        document.addEventListener('keyup', this.boundHandlers.keyUp);
        
        // Mouse events
        document.addEventListener('mousedown', this.boundHandlers.mouseDown);
        document.addEventListener('mouseup', this.boundHandlers.mouseUp);
        document.addEventListener('mousemove', this.boundHandlers.mouseMove);
        
        // Touch events
        document.addEventListener('touchstart', this.boundHandlers.touchStart, { passive: false });
        document.addEventListener('touchend', this.boundHandlers.touchEnd, { passive: false });
        document.addEventListener('touchmove', this.boundHandlers.touchMove, { passive: false });
        
        // Prevent context menu on right click and long press
        document.addEventListener('contextmenu', this.boundHandlers.contextMenu);
        
        // Prevent default behaviors that interfere with game
        this.preventDefaultBehaviors();
    }

    preventDefaultBehaviors() {
        // Prevent spacebar from scrolling page
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
            }
        });
        
        // Prevent touch behaviors on mobile
        document.addEventListener('touchstart', (e) => {
            e.preventDefault();
        }, { passive: false });
        
        document.addEventListener('touchmove', (e) => {
            e.preventDefault();
        }, { passive: false });
        
        document.addEventListener('touchend', (e) => {
            e.preventDefault();
        }, { passive: false });
        
        // Prevent zoom gestures
        document.addEventListener('gesturestart', (e) => e.preventDefault());
        document.addEventListener('gesturechange', (e) => e.preventDefault());
        document.addEventListener('gestureend', (e) => e.preventDefault());
        
        // Additional mobile optimizations
        this.applyMobileOptimizations();
    }

    applyMobileOptimizations() {
        // Detect if we're on mobile
        const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        if (isMobile) {
            // Prevent scroll bounce on iOS
            document.body.style.overscrollBehavior = 'none';
            document.body.style.touchAction = 'none';
            
            // Prevent double-tap zoom
            let lastTouchEnd = 0;
            document.addEventListener('touchend', (e) => {
                const now = (new Date()).getTime();
                if (now - lastTouchEnd <= 300) {
                    e.preventDefault();
                }
                lastTouchEnd = now;
            }, false);
            
            // Prevent pinch zoom
            document.addEventListener('touchmove', (e) => {
                if (e.touches.length > 1) {
                    e.preventDefault();
                }
            }, { passive: false });
            
            // Prevent context menu on long press
            document.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                return false;
            });
            
            // Prevent text selection
            document.body.style.userSelect = 'none';
            document.body.style.webkitUserSelect = 'none';
            document.body.style.mozUserSelect = 'none';
            document.body.style.msUserSelect = 'none';
            
            console.log('Mobile optimizations applied');
        }
    }

    // Keyboard handlers
    handleKeyDown(event) {
        // Ignore key repeat events (browser fires keydown repeatedly when held)
        if (event.repeat) return;

        this.keys.add(event.code);
        
        // Create input event for jump actions
        if (event.code === 'Space') {
            this.addInputEvent(new InputEvent(InputType.KEYBOARD, event.code));
            this.handleJump();
        }
        
        // Handle pause/resume
        if (event.code === 'Escape') {
            this.handlePauseToggle();
        }
    }

    handleKeyUp(event) {
        this.keys.delete(event.code);
    }

    // Mouse handlers
    handleMouseDown(event) {
        this.isMouseDown = true;
        this.updateMousePosition(event);
        
        // Create input event for jump
        this.addInputEvent(new InputEvent(InputType.MOUSE, null, this.mousePosition.clone()));
        this.handleJump();
    }

    handleMouseUp(event) {
        this.isMouseDown = false;
        this.updateMousePosition(event);
    }

    handleMouseMove(event) {
        this.updateMousePosition(event);
    }

    updateMousePosition(event) {
        if (this.gameEngine) {
            const canvas = this.gameEngine.getCanvas();
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            
            this.mousePosition.set(
                (event.clientX - rect.left) * scaleX,
                (event.clientY - rect.top) * scaleY
            );
        }
    }

    // Touch handlers
    handleTouchStart(event) {
        event.preventDefault();
        this.isTouchActive = true;
        
        // Store touch information
        for (let i = 0; i < event.changedTouches.length; i++) {
            const touch = event.changedTouches[i];
            this.touches.set(touch.identifier, {
                id: touch.identifier,
                position: this.getTouchPosition(touch),
                startTime: performance.now()
            });
        }
        
        // Create input event for jump (use first touch)
        if (event.changedTouches.length > 0) {
            const touchPos = this.getTouchPosition(event.changedTouches[0]);
            this.addInputEvent(new InputEvent(InputType.TOUCH, null, touchPos));
            this.handleJump();
        }
    }

    handleTouchEnd(event) {
        event.preventDefault();
        
        // Remove ended touches
        for (let i = 0; i < event.changedTouches.length; i++) {
            const touch = event.changedTouches[i];
            this.touches.delete(touch.identifier);
        }
        
        if (this.touches.size === 0) {
            this.isTouchActive = false;
        }
    }

    handleTouchMove(event) {
        event.preventDefault();
        
        // Update touch positions
        for (let i = 0; i < event.changedTouches.length; i++) {
            const touch = event.changedTouches[i];
            const touchData = this.touches.get(touch.identifier);
            if (touchData) {
                touchData.position = this.getTouchPosition(touch);
            }
        }
    }

    getTouchPosition(touch) {
        if (this.gameEngine) {
            const canvas = this.gameEngine.getCanvas();
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            
            return new Vector2(
                (touch.clientX - rect.left) * scaleX,
                (touch.clientY - rect.top) * scaleY
            );
        }
        return new Vector2(touch.clientX, touch.clientY);
    }

    handleContextMenu(event) {
        event.preventDefault();
    }

    handlePauseToggle() {
        if (!this.gameEngine) return;
        
        const currentState = this.gameEngine.getCurrentState();
        if (currentState === GameState.PLAYING) {
            this.gameEngine.pause();
        } else if (currentState === GameState.PAUSED) {
            this.gameEngine.resume();
        }
    }

    handleJump() {
        // Emit normalized jump event through GameEvents system
        if (typeof GameEvents !== 'undefined') {
            GameEvents.emit('player-jump');
        }
    }

    // Input event management
    addInputEvent(inputEvent) {
        this.inputEvents.push(inputEvent);
        
        // Forward to state manager immediately
        if (this.gameEngine && this.gameEngine.stateManager) {
            this.gameEngine.stateManager.handleInput(inputEvent);
        }
    }

    update(deltaTime) {
        // Process and clear input events
        this.inputEvents.length = 0;
    }

    // Query methods
    isKeyPressed(keyCode) {
        return this.keys.has(keyCode);
    }

    isMousePressed() {
        return this.isMouseDown;
    }

    isTouchPressed() {
        return this.isTouchActive;
    }

    getMousePosition() {
        return this.mousePosition.clone();
    }

    getTouchCount() {
        return this.touches.size;
    }

    getTouch(id) {
        return this.touches.get(id);
    }

    getAllTouches() {
        return Array.from(this.touches.values());
    }

    // Utility methods
    isJumpInput() {
        return this.isKeyPressed('Space') || this.isMousePressed() || this.isTouchPressed();
    }

    isMobile() {
        return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    // Input normalization - converts all input types to standardized format
    normalizeInputEvent(inputEvent) {
        const normalizedEvent = {
            type: inputEvent.type,
            isJump: this.isJumpAction(inputEvent),
            position: inputEvent.position ? inputEvent.position.clone() : null,
            timestamp: inputEvent.timestamp
        };
        
        return normalizedEvent;
    }

    isJumpAction(inputEvent) {
        switch (inputEvent.type) {
            case InputType.KEYBOARD:
                return inputEvent.key === 'Space';
            case InputType.MOUSE:
            case InputType.TOUCH:
                return true; // Any mouse click or touch is a jump
            default:
                return false;
        }
    }

    // Cleanup
    destroy() {
        // Remove all event listeners
        document.removeEventListener('keydown', this.boundHandlers.keyDown);
        document.removeEventListener('keyup', this.boundHandlers.keyUp);
        document.removeEventListener('mousedown', this.boundHandlers.mouseDown);
        document.removeEventListener('mouseup', this.boundHandlers.mouseUp);
        document.removeEventListener('mousemove', this.boundHandlers.mouseMove);
        document.removeEventListener('touchstart', this.boundHandlers.touchStart);
        document.removeEventListener('touchend', this.boundHandlers.touchEnd);
        document.removeEventListener('touchmove', this.boundHandlers.touchMove);
        document.removeEventListener('contextmenu', this.boundHandlers.contextMenu);
        
        // Clear state
        this.keys.clear();
        this.touches.clear();
        this.inputEvents.length = 0;
        
        console.log('Input Manager destroyed');
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = InputManager;
}