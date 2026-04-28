/**
 * Flappy Kiro - Game Loop Core
 * Implements fixed timestep updates with interpolation for consistent 60 FPS
 * Provides frame rate monitoring and performance degradation detection
 */

class GameLoop {
    constructor(gameEngine) {
        this.gameEngine = gameEngine;
        
        // Timing configuration
        this.targetFPS = GameConfig.TARGET_FPS;
        this.frameTime = GameConfig.FRAME_TIME; // 16.67ms for 60 FPS
        this.maxFrameTime = 100; // Cap delta time to prevent spiral of death
        
        // Loop state
        this.isRunning = false;
        this.lastTime = 0;
        this.accumulator = 0;
        this.currentTime = 0;
        this.deltaTime = 0;
        
        // Frame rate monitoring
        this.frameCount = 0;
        this.lastFPSUpdate = 0;
        this.currentFPS = 0;
        this.fpsHistory = [];
        this.maxFPSHistory = 60; // Store 1 second of FPS data
        
        // Performance monitoring
        this.performanceMode = PerformanceMode.HIGH;
        this.lastPerformanceCheck = 0;
        this.performanceCheckInterval = 1000; // Check every second
        this.lowFPSThreshold = GameConfig.MIN_FPS;
        this.degradationDetected = false;
        
        // Execution order tracking
        this.executionPhases = {
            input: false,
            update: false,
            render: false
        };
        
        // Bind methods to preserve context
        this.loop = this.loop.bind(this);
        this.start = this.start.bind(this);
        this.stop = this.stop.bind(this);
    }

    /**
     * Start the game loop
     */
    start() {
        if (this.isRunning) {
            console.warn('GameLoop: Already running');
            return;
        }
        
        console.log('GameLoop: Iniciando con FPS objetivo:', this.targetFPS);
        this.isRunning = true;
        this.lastTime = performance.now();
        this.accumulator = 0;
        this.frameCount = 0;
        this.lastFPSUpdate = this.lastTime;
        this.lastPerformanceCheck = this.lastTime;
        this._rafId = null;
        
        // Reset execution phases
        this.resetExecutionPhases();
        
        // Start the loop (requestAnimationFrame is polyfilled if needed)
        this._rafId = requestAnimationFrame(this.loop);
    }

    /**
     * Stop the game loop
     */
    stop() {
        if (!this.isRunning) {
            console.warn('GameLoop: Already stopped');
            return;
        }
        
        console.log('GameLoop: Deteniendo');
        this.isRunning = false;

        // Cancel any pending animation frame (polyfill-safe)
        if (this._rafId != null) {
            const cancel = window.cancelAnimationFrame || window.clearTimeout;
            cancel(this._rafId);
            this._rafId = null;
        }

        this.resetExecutionPhases();
    }

    /**
     * Pause the game loop (stops updates but continues rendering)
     */
    pause() {
        if (!this.isRunning) return;
        
        console.log('GameLoop: Pausado');
        // Don't stop the loop, just skip updates
        // This allows rendering to continue for pause screens
    }

    /**
     * Resume the game loop
     */
    resume() {
        if (!this.isRunning) {
            this.start();
            return;
        }
        
        console.log('GameLoop: Reanudado');
        // Reset timing to prevent large delta time
        this.lastTime = performance.now();
        this.accumulator = 0;
    }

    /**
     * Main game loop with fixed timestep and interpolation
     */
    loop(currentTime) {
        if (!this.isRunning) return;
        
        // Calculate delta time and clamp it
        this.currentTime = currentTime;
        this.deltaTime = Math.min(currentTime - this.lastTime, this.maxFrameTime);
        this.lastTime = currentTime;
        
        // Add to accumulator for fixed timestep
        this.accumulator += this.deltaTime;
        
        // Update FPS monitoring
        this.updateFPSMonitoring(currentTime);
        
        // Check for performance degradation
        this.checkPerformanceDegradation(currentTime);
        
        // Reset execution phases for this frame
        this.resetExecutionPhases();
        
        // Fixed timestep updates - ensures consistent physics
        // Cap at 2 steps max to prevent spiral of death on slow devices
        let steps = 0;
        while (this.accumulator >= this.frameTime && steps < 2) {
            // Execute in strict order: input → update → render preparation
            this.executeInputPhase(this.frameTime);
            this.executeUpdatePhase(this.frameTime);
            
            this.accumulator -= this.frameTime;
            steps++;
        }
        // Discard leftover accumulator if we hit the cap
        if (steps >= 2) {
            this.accumulator = 0;
        }
        
        // Calculate interpolation factor for smooth rendering
        const alpha = this.accumulator / this.frameTime;
        
        // Execute render phase with interpolation
        this.executeRenderPhase(alpha);
        
        // Continue the loop
        this._rafId = requestAnimationFrame(this.loop);
    }

    /**
     * Execute input processing phase
     */
    executeInputPhase(deltaTime) {
        if (this.executionPhases.input) {
            console.warn('GameLoop: Input phase already executed this frame');
            return;
        }
        
        try {
            // Process input through the game engine
            if (this.gameEngine.inputManager) {
                this.gameEngine.inputManager.update(deltaTime);
            }
            
            this.executionPhases.input = true;
        } catch (error) {
            console.error('GameLoop: Error in input phase:', error);
            this.handlePhaseError('input', error);
        }
    }

    /**
     * Execute game state update phase
     */
    executeUpdatePhase(deltaTime) {
        if (this.executionPhases.update) {
            console.warn('GameLoop: Update phase already executed this frame');
            return;
        }
        
        if (!this.executionPhases.input) {
            console.error('GameLoop: Update phase called before input phase');
            return;
        }
        
        try {
            // Skip updates if game is paused
            const currentState = this.gameEngine.getCurrentState();
            if (currentState === GameState.PAUSED) {
                this.executionPhases.update = true;
                return;
            }
            
            // Update game state through the state manager
            if (this.gameEngine.stateManager) {
                this.gameEngine.stateManager.update(deltaTime);
            }
            
            this.executionPhases.update = true;
        } catch (error) {
            console.error('GameLoop: Error in update phase:', error);
            this.handlePhaseError('update', error);
        }
    }

    /**
     * Execute rendering phase with interpolation
     */
    executeRenderPhase(alpha) {
        if (this.executionPhases.render) {
            console.warn('GameLoop: Render phase already executed this frame');
            return;
        }
        
        try {
            // Clear the canvas
            if (this.gameEngine.renderer) {
                this.gameEngine.renderer.clear();
            }
            
            // Render current state with interpolation
            if (this.gameEngine.stateManager) {
                this.gameEngine.stateManager.render(this.gameEngine.renderer, alpha);
            }
            
            // Render debug information if enabled
            this.renderDebugInfo();
            
            this.executionPhases.render = true;
        } catch (error) {
            console.error('GameLoop: Error in render phase:', error);
            this.handlePhaseError('render', error);
        }
    }

    /**
     * Update FPS monitoring
     */
    updateFPSMonitoring(currentTime) {
        this.frameCount++;
        
        // Update FPS every second
        if (currentTime - this.lastFPSUpdate >= 1000) {
            this.currentFPS = this.frameCount;
            this.frameCount = 0;
            this.lastFPSUpdate = currentTime;
            
            // Add to history for averaging
            this.fpsHistory.push(this.currentFPS);
            if (this.fpsHistory.length > this.maxFPSHistory) {
                this.fpsHistory.shift();
            }
            
            // Update FPS display
            this.updateFPSDisplay();
        }
    }

    /**
     * Check for performance degradation and apply optimizations
     */
    checkPerformanceDegradation(currentTime) {
        if (currentTime - this.lastPerformanceCheck < this.performanceCheckInterval) {
            return;
        }
        
        this.lastPerformanceCheck = currentTime;
        
        // Calculate average FPS over recent history
        const averageFPS = this.getAverageFPS();
        
        // Detect performance degradation
        if (averageFPS < this.lowFPSThreshold && !this.degradationDetected) {
            console.warn(`GameLoop: Performance degradation detected (${averageFPS.toFixed(1)} FPS)`);
            this.degradationDetected = true;
            this.activatePerformanceMode();
        } else if (averageFPS >= this.targetFPS * 0.9 && this.degradationDetected) {
            // Performance recovered
            console.log(`GameLoop: Performance recovered (${averageFPS.toFixed(1)} FPS)`);
            this.degradationDetected = false;
            this.deactivatePerformanceMode();
        }
    }

    /**
     * Activate reduced performance mode
     */
    activatePerformanceMode() {
        console.log('GameLoop: Activating reduced performance mode');
        
        // Notify performance monitor
        if (this.gameEngine.performanceMonitor) {
            this.gameEngine.performanceMonitor.applyLowPerformanceSettings();
        }
        
        // Reduce target FPS to 30 for better stability
        this.targetFPS = 30;
        this.frameTime = 1000 / 30; // 33.33ms
        
        // Show user notification
        this.showPerformanceNotification('Modo de rendimiento activado para una jugabilidad más fluida');
    }

    /**
     * Deactivate reduced performance mode
     */
    deactivatePerformanceMode() {
        console.log('GameLoop: Deactivating reduced performance mode');
        
        // Restore target FPS
        this.targetFPS = GameConfig.TARGET_FPS;
        this.frameTime = GameConfig.FRAME_TIME;
        
        // Notify performance monitor
        if (this.gameEngine.performanceMonitor) {
            this.gameEngine.performanceMonitor.applyHighPerformanceSettings();
        }
        
        // Show user notification
        this.showPerformanceNotification('Modo de rendimiento desactivado');
    }

    /**
     * Handle errors in execution phases
     */
    handlePhaseError(phase, error) {
        console.error(`GameLoop: Critical error in ${phase} phase:`, error);
        
        // Notify error handler
        if (this.gameEngine.errorHandler) {
            this.gameEngine.errorHandler.handleError(
                new GameError(`GAMELOOP_${phase.toUpperCase()}_ERROR`, error.message)
            );
        }
        
        // Continue execution to prevent complete freeze
        this.executionPhases[phase] = true;
    }

    /**
     * Reset execution phases for new frame
     */
    resetExecutionPhases() {
        this.executionPhases.input = false;
        this.executionPhases.update = false;
        this.executionPhases.render = false;
    }

    /**
     * Render debug information
     */
    renderDebugInfo() {
        if (!window.DEBUG_MODE || !this.gameEngine.renderer) return;
        
        const ctx = this.gameEngine.renderer.ctx;
        const canvas = this.gameEngine.renderer.canvas;
        
        // Debug overlay background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(10, 10, 250, 120);
        
        // Debug text
        ctx.fillStyle = '#00ff00';
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        
        let y = 25;
        const lineHeight = 15;
        
        ctx.fillText(`FPS: ${this.currentFPS} (Target: ${this.targetFPS})`, 15, y);
        y += lineHeight;
        
        ctx.fillText(`Avg FPS: ${this.getAverageFPS().toFixed(1)}`, 15, y);
        y += lineHeight;
        
        ctx.fillText(`Frame Time: ${this.frameTime.toFixed(2)}ms`, 15, y);
        y += lineHeight;
        
        ctx.fillText(`Delta: ${this.deltaTime.toFixed(2)}ms`, 15, y);
        y += lineHeight;
        
        ctx.fillText(`Accumulator: ${this.accumulator.toFixed(2)}ms`, 15, y);
        y += lineHeight;
        
        ctx.fillText(`Performance: ${this.degradationDetected ? 'DEGRADED' : 'NORMAL'}`, 15, y);
        y += lineHeight;
        
        // Execution phases
        const phases = Object.entries(this.executionPhases)
            .map(([phase, executed]) => `${phase}:${executed ? '✓' : '✗'}`)
            .join(' ');
        ctx.fillText(`Phases: ${phases}`, 15, y);
    }

    /**
     * Update FPS display in UI
     */
    updateFPSDisplay() {
        const fpsElement = document.getElementById('fps-counter');
        if (fpsElement) {
            const avgFPS = this.getAverageFPS();
            fpsElement.textContent = `FPS: ${this.currentFPS} (${avgFPS.toFixed(1)} avg)`;
            
            // Color code based on performance
            if (avgFPS < this.lowFPSThreshold) {
                fpsElement.style.color = '#ff4444';
            } else if (avgFPS < this.targetFPS * 0.8) {
                fpsElement.style.color = '#ffaa44';
            } else {
                fpsElement.style.color = '#44ff44';
            }
        }
    }

    /**
     * Show performance notification to user
     */
    showPerformanceNotification(message) {
        console.log(`GameLoop: ${message}`);
        
        // Use performance monitor's notification system if available
        if (this.gameEngine.performanceMonitor && 
            typeof this.gameEngine.performanceMonitor.showNotification === 'function') {
            this.gameEngine.performanceMonitor.showNotification(message, 3000);
        }
    }

    // Getters and utility methods
    
    /**
     * Get current FPS
     */
    getCurrentFPS() {
        return this.currentFPS;
    }

    /**
     * Get average FPS over recent history
     */
    getAverageFPS() {
        if (this.fpsHistory.length === 0) return this.targetFPS;
        
        const sum = this.fpsHistory.reduce((acc, fps) => acc + fps, 0);
        return sum / this.fpsHistory.length;
    }

    /**
     * Get current frame time in milliseconds
     */
    getFrameTime() {
        return this.frameTime;
    }

    /**
     * Get target FPS
     */
    getTargetFPS() {
        return this.targetFPS;
    }

    /**
     * Check if performance degradation is detected
     */
    isPerformanceDegraded() {
        return this.degradationDetected;
    }

    /**
     * Get execution phase status
     */
    getExecutionPhases() {
        return { ...this.executionPhases };
    }

    /**
     * Get loop statistics
     */
    getLoopStats() {
        return {
            isRunning: this.isRunning,
            currentFPS: this.currentFPS,
            averageFPS: this.getAverageFPS(),
            targetFPS: this.targetFPS,
            frameTime: this.frameTime,
            deltaTime: this.deltaTime,
            accumulator: this.accumulator,
            degradationDetected: this.degradationDetected,
            executionPhases: this.getExecutionPhases()
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameLoop;
}