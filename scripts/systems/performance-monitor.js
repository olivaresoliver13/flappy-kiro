/**
 * Flappy Kiro - Performance Monitor
 * Monitors game performance and applies optimizations automatically
 */

class PerformanceMonitor {
    constructor() {
        this.frameCount = 0;
        this.lastFPSCheck = 0;
        this.currentFPS = 60;
        this.averageFPS = 60;
        this.fpsHistory = [];
        this.maxHistoryLength = 60; // 1 second at 60fps
        
        this.performanceMode = PerformanceMode.HIGH;
        this.lastPerformanceCheck = 0;
        this.performanceCheckInterval = GameConfig.PERFORMANCE_CHECK_INTERVAL;
        
        // Memory tracking
        this.memoryUsage = 0;
        this.lastMemoryCheck = 0;
        this.memoryCheckInterval = 5000; // Check every 5 seconds
        
        // Performance thresholds
        this.lowFPSThreshold = 30;
        this.mediumFPSThreshold = 45;
        this.highFPSThreshold = 55;
        
        // Optimization flags
        this.optimizationsApplied = {
            particleReduction: false,
            qualityReduction: false,
            backgroundSimplification: false
        };
    }

    update() {
        const now = performance.now();
        
        this.updateFPS(now);
        this.updateMemoryUsage(now);
        this.checkPerformance(now);
    }

    updateFPS(currentTime) {
        this.frameCount++;
        
        if (currentTime - this.lastFPSCheck >= 1000) {
            this.currentFPS = this.frameCount;
            this.frameCount = 0;
            this.lastFPSCheck = currentTime;
            
            // Add to history
            this.fpsHistory.push(this.currentFPS);
            if (this.fpsHistory.length > this.maxHistoryLength) {
                this.fpsHistory.shift();
            }
            
            // Calculate average FPS
            this.averageFPS = this.fpsHistory.reduce((sum, fps) => sum + fps, 0) / this.fpsHistory.length;
        }
    }

    updateMemoryUsage(currentTime) {
        if (currentTime - this.lastMemoryCheck >= this.memoryCheckInterval) {
            this.lastMemoryCheck = currentTime;
            
            if (performance.memory) {
                // Convert bytes to MB
                this.memoryUsage = performance.memory.usedJSHeapSize / (1024 * 1024);
            } else {
                // Estimate memory usage if performance.memory is not available
                this.memoryUsage = this.estimateMemoryUsage();
            }
        }
    }

    estimateMemoryUsage() {
        // Rough estimation based on game objects and assets
        // This is a fallback when performance.memory is not available
        let estimated = 10; // Base game engine overhead
        
        // Add estimates for loaded assets, game objects, etc.
        // This will be more accurate when we have actual game objects
        
        return estimated;
    }

    checkPerformance(currentTime) {
        if (currentTime - this.lastPerformanceCheck < this.performanceCheckInterval) {
            return;
        }
        
        this.lastPerformanceCheck = currentTime;
        this.adjustPerformanceMode();
        
        // Check memory usage
        if (this.memoryUsage > GameConfig.MAX_MEMORY_MB) {
            console.warn(`High memory usage detected: ${this.memoryUsage.toFixed(1)}MB`);
            this.applyMemoryOptimizations();
        }
    }

    /**
     * Checks current FPS and switches between high/medium/low performance modes.
     * Emits 'performance-degraded' event when FPS drops below the minimum threshold.
     */
    adjustPerformanceMode() {
        const previousMode = this.performanceMode;
        
        // Determine performance mode based on average FPS
        if (this.averageFPS < this.lowFPSThreshold) {
            this.performanceMode = PerformanceMode.LOW;
        } else if (this.averageFPS < this.mediumFPSThreshold) {
            this.performanceMode = PerformanceMode.MEDIUM;
        } else if (this.averageFPS >= this.highFPSThreshold) {
            this.performanceMode = PerformanceMode.HIGH;
        }
        
        // Apply optimizations if performance mode changed
        if (previousMode !== this.performanceMode) {
            this.applyPerformanceOptimizations();
        }
        
        // Emit degraded event when FPS is critically low
        if (this.isPerformanceDegraded()) {
            if (typeof GameEvents !== 'undefined') {
                GameEvents.emit('performance-degraded', {
                    currentFPS: this.currentFPS,
                    averageFPS: this.averageFPS,
                    mode: this.performanceMode
                });
            }
        }
    }

    /**
     * Returns true if the current FPS is below the minimum threshold (30 FPS).
     * @returns {boolean}
     */
    isPerformanceDegraded() {
        return this.currentFPS < GameConfig.MIN_FPS;
    }

    applyPerformanceOptimizations() {
        console.log(`Performance mode changed to: ${this.performanceMode}`);
        
        switch (this.performanceMode) {
            case PerformanceMode.LOW:
                this.applyLowPerformanceSettings();
                break;
            case PerformanceMode.MEDIUM:
                this.applyMediumPerformanceSettings();
                break;
            case PerformanceMode.HIGH:
                this.applyHighPerformanceSettings();
                break;
        }
        
        // Notify user of performance changes
        this.showPerformanceNotification();
    }

    applyLowPerformanceSettings() {
        // Reduce particle count
        if (window.ParticleSystem && !this.optimizationsApplied.particleReduction) {
            window.ParticleSystem.setMaxParticles(25);
            this.optimizationsApplied.particleReduction = true;
        }
        
        // Reduce rendering quality
        if (window.game && window.game.getRenderer() && !this.optimizationsApplied.qualityReduction) {
            window.game.getRenderer().setQuality('low');
            this.optimizationsApplied.qualityReduction = true;
        }
        
        // Simplify background
        if (window.ParallaxBackground && !this.optimizationsApplied.backgroundSimplification) {
            window.ParallaxBackground.disableLayer(0); // Disable most expensive layer
            this.optimizationsApplied.backgroundSimplification = true;
        }
        
        console.log('Applied low performance optimizations');
    }

    applyMediumPerformanceSettings() {
        // Moderate particle reduction
        if (window.ParticleSystem) {
            window.ParticleSystem.setMaxParticles(50);
        }
        
        // Medium rendering quality
        if (window.game && window.game.getRenderer()) {
            window.game.getRenderer().setQuality('medium');
        }
        
        // Reset some optimizations
        this.optimizationsApplied.backgroundSimplification = false;
        
        console.log('Applied medium performance optimizations');
    }

    applyHighPerformanceSettings() {
        // Full particle count
        if (window.ParticleSystem) {
            const maxParticles = this.isMobile() ? 
                GameConfig.MAX_PARTICLES_MOBILE : 
                GameConfig.MAX_PARTICLES_DESKTOP;
            window.ParticleSystem.setMaxParticles(maxParticles);
        }
        
        // High rendering quality
        if (window.game && window.game.getRenderer()) {
            window.game.getRenderer().setQuality('high');
        }
        
        // Enable all background layers
        if (window.ParallaxBackground) {
            window.ParallaxBackground.enableAllLayers();
        }
        
        // Reset optimization flags
        Object.keys(this.optimizationsApplied).forEach(key => {
            this.optimizationsApplied[key] = false;
        });
        
        console.log('Applied high performance settings');
    }

    applyMemoryOptimizations() {
        console.log('Applying memory optimizations...');
        
        // Force garbage collection if available
        if (window.gc) {
            window.gc();
        }
        
        // Clear unused assets
        if (window.game && window.game.getAssetManager()) {
            // This would clear unused assets - implementation depends on asset manager
        }
        
        // Reduce object pools
        if (window.ObjectPool) {
            window.ObjectPool.reduceSize();
        }
    }

    showPerformanceNotification() {
        const messages = {
            [PerformanceMode.LOW]: 'Performance mode: Low (optimizations applied)',
            [PerformanceMode.MEDIUM]: 'Performance mode: Medium',
            [PerformanceMode.HIGH]: 'Performance mode: High'
        };
        
        const message = messages[this.performanceMode];
        if (message) {
            this.showNotification(message, 3000);
        }
    }

    showNotification(message, duration = 3000) {
        // Create notification element
        const notification = document.createElement('div');
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 50px;
            right: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 10px;
            border-radius: 4px;
            font-size: 12px;
            z-index: 1000;
            transition: opacity 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        // Remove after duration
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, duration);
    }

    // Utility methods
    isMobile() {
        return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    isLowEndDevice() {
        return navigator.hardwareConcurrency <= 2 || 
               (navigator.deviceMemory && navigator.deviceMemory <= 2);
    }

    // Getters
    getCurrentFPS() {
        return this.currentFPS;
    }

    getAverageFPS() {
        return this.averageFPS;
    }

    getPerformanceMode() {
        return this.performanceMode;
    }

    getMemoryUsage() {
        return this.memoryUsage;
    }

    getFPSHistory() {
        return [...this.fpsHistory];
    }

    // Performance metrics
    getPerformanceMetrics() {
        return this.getPerformanceStats();
    }

    /**
     * Returns an object with all current performance stats.
     * @returns {{ currentFPS: number, averageFPS: number, performanceMode: string, memoryUsage: number, isPerformanceDegraded: boolean, optimizationsApplied: Object }}
     */
    getPerformanceStats() {
        return {
            currentFPS: this.currentFPS,
            averageFPS: this.averageFPS,
            performanceMode: this.performanceMode,
            memoryUsage: this.memoryUsage,
            isPerformanceDegraded: this.isPerformanceDegraded(),
            optimizationsApplied: { ...this.optimizationsApplied }
        };
    }

    // Debug information
    getDebugInfo() {
        return {
            fps: {
                current: this.currentFPS,
                average: this.averageFPS.toFixed(1),
                history: this.fpsHistory.slice(-10) // Last 10 readings
            },
            performance: {
                mode: this.performanceMode,
                optimizations: this.optimizationsApplied
            },
            memory: {
                usage: this.memoryUsage.toFixed(1),
                limit: GameConfig.MAX_MEMORY_MB
            },
            device: {
                isMobile: this.isMobile(),
                isLowEnd: this.isLowEndDevice(),
                cores: navigator.hardwareConcurrency || 'unknown',
                memory: navigator.deviceMemory || 'unknown'
            }
        };
    }

    // Reset performance tracking
    reset() {
        this.frameCount = 0;
        this.fpsHistory = [];
        this.averageFPS = 60;
        this.performanceMode = PerformanceMode.HIGH;
        
        Object.keys(this.optimizationsApplied).forEach(key => {
            this.optimizationsApplied[key] = false;
        });
        
        console.log('Performance monitor reset');
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PerformanceMonitor;
}