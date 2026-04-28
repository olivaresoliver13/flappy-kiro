/**
 * Flappy Kiro - Error Handler
 * Global error handling and recovery system
 */

class ErrorHandler {
    static instance = null;
    
    constructor() {
        if (ErrorHandler.instance) {
            return ErrorHandler.instance;
        }
        
        this.errorLog = [];
        this.maxLogSize = 100;
        this.recoveryStrategies = new Map();
        this.isInitialized = false;
        
        ErrorHandler.instance = this;
    }

    static getInstance() {
        if (!ErrorHandler.instance) {
            ErrorHandler.instance = new ErrorHandler();
        }
        return ErrorHandler.instance;
    }

    init() {
        if (this.isInitialized) return;
        
        console.log('Initializing Error Handler...');
        
        // Set up global error listeners
        this.setupGlobalErrorHandlers();
        
        // Register recovery strategies
        this.registerRecoveryStrategies();
        
        this.isInitialized = true;
        console.log('Error Handler initialized');
    }

    setupGlobalErrorHandlers() {
        // JavaScript errors
        window.addEventListener('error', (event) => {
            const error = new GameError(
                'JAVASCRIPT_ERROR',
                event.error ? event.error.message : event.message,
                event.filename
            );
            this.handleError(error);
        });

        // Unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            const error = new GameError(
                'PROMISE_REJECTION',
                event.reason ? event.reason.toString() : 'Unhandled promise rejection'
            );
            this.handleError(error);
        });

        // Resource loading errors
        window.addEventListener('error', (event) => {
            if (event.target !== window) {
                const error = new GameError(
                    'RESOURCE_LOAD_ERROR',
                    `Failed to load resource: ${event.target.src || event.target.href}`,
                    event.target.src || event.target.href
                );
                this.handleError(error);
            }
        }, true);
    }

    registerRecoveryStrategies() {
        // Asset loading failures
        this.recoveryStrategies.set('ASSET_LOAD_FAILED', (error) => {
            console.log(`Applying recovery for asset load failure: ${error.assetName}`);
            this.handleAssetLoadFailure(error);
        });

        // Audio unavailable
        this.recoveryStrategies.set('AUDIO_UNAVAILABLE', (error) => {
            console.log('Applying recovery for audio unavailable');
            this.handleAudioFailure(error);
        });

        // Storage unavailable
        this.recoveryStrategies.set('STORAGE_UNAVAILABLE', (error) => {
            console.log('Applying recovery for storage unavailable');
            this.handleStorageFailure(error);
        });

        // Performance issues
        this.recoveryStrategies.set('PERFORMANCE_DEGRADATION', (error) => {
            console.log('Applying recovery for performance degradation');
            this.handlePerformanceDegradation(error);
        });

        // Generic errors
        this.recoveryStrategies.set('GENERIC_ERROR', (error) => {
            console.log('Applying generic error recovery');
            this.handleGenericError(error);
        });
    }

    handleError(error) {
        // Log the error
        this.logError(error);
        
        console.error('Game Error:', error);
        
        // Apply recovery strategy
        const strategy = this.recoveryStrategies.get(error.type) || 
                        this.recoveryStrategies.get('GENERIC_ERROR');
        
        if (strategy) {
            try {
                strategy(error);
            } catch (recoveryError) {
                console.error('Error in recovery strategy:', recoveryError);
                this.handleGenericError(error);
            }
        }
        
        // Emit error event for other systems to handle
        this.emitErrorEvent(error);
    }

    logError(error) {
        this.errorLog.push({
            ...error,
            timestamp: Date.now(),
            userAgent: navigator.userAgent,
            url: window.location.href
        });
        
        // Limit log size
        if (this.errorLog.length > this.maxLogSize) {
            this.errorLog.shift();
        }
    }

    emitErrorEvent(error) {
        const event = new CustomEvent('gameError', {
            detail: error
        });
        window.dispatchEvent(event);
    }

    // Recovery strategy implementations
    handleAssetLoadFailure(error) {
        if (window.game && window.game.getAssetManager()) {
            // Asset manager will handle placeholder creation
            console.log(`Using placeholder for failed asset: ${error.assetName}`);
        }
        
        this.showUserNotification(
            `Asset "${error.assetName}" failed to load. Using placeholder.`,
            'warning'
        );
    }

    handleAudioFailure(error) {
        if (window.game && window.game.getAudioSystem()) {
            window.game.getAudioSystem().disable();
        }
        
        this.showUserNotification(
            'Audio unavailable - running in silent mode',
            'info'
        );
    }

    handleStorageFailure(error) {
        // Switch to memory-only storage
        if (window.StorageManager) {
            window.StorageManager.useMemoryFallback();
        }
        
        this.showUserNotification(
            'Local storage unavailable - progress will not be saved',
            'warning'
        );
    }

    handlePerformanceDegradation(error) {
        if (window.game && window.game.performanceMonitor) {
            // Performance monitor will handle optimizations
            console.log('Performance optimizations applied automatically');
        }
        
        this.showUserNotification(
            'Performance optimizations applied',
            'info'
        );
    }

    handleGenericError(error) {
        console.log('Applying generic error recovery');
        
        // Try to continue gracefully
        this.showUserNotification(
            'An error occurred, but the game will continue',
            'error'
        );
        
        // If too many errors, suggest reload
        const recentErrors = this.errorLog.filter(
            e => Date.now() - e.timestamp < 60000 // Last minute
        );
        
        if (recentErrors.length > 5) {
            this.showUserNotification(
                'Multiple errors detected. Consider reloading the page.',
                'error',
                10000
            );
        }
    }

    showUserNotification(message, type = 'info', duration = 5000) {
        const notification = document.createElement('div');
        notification.textContent = message;
        
        const colors = {
            info: '#4a90e2',
            warning: '#f5a623',
            error: '#d0021b'
        };
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${colors[type] || colors.info};
            color: white;
            padding: 12px 16px;
            border-radius: 6px;
            font-size: 14px;
            font-family: Arial, sans-serif;
            z-index: 10000;
            max-width: 300px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            transition: opacity 0.3s ease, transform 0.3s ease;
            transform: translateX(100%);
        `;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 10);
        
        // Remove after duration
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, duration);
    }

    // Utility methods
    getErrorLog() {
        return [...this.errorLog];
    }

    getRecentErrors(timeWindow = 300000) { // 5 minutes default
        const cutoff = Date.now() - timeWindow;
        return this.errorLog.filter(error => error.timestamp > cutoff);
    }

    clearErrorLog() {
        this.errorLog = [];
        console.log('Error log cleared');
    }

    getErrorStats() {
        const errorTypes = {};
        this.errorLog.forEach(error => {
            errorTypes[error.type] = (errorTypes[error.type] || 0) + 1;
        });
        
        return {
            totalErrors: this.errorLog.length,
            errorTypes,
            recentErrors: this.getRecentErrors().length
        };
    }

    // Debug methods
    simulateError(type = 'GENERIC_ERROR', message = 'Simulated error') {
        const error = new GameError(type, message);
        this.handleError(error);
    }

    getDebugInfo() {
        return {
            isInitialized: this.isInitialized,
            errorCount: this.errorLog.length,
            recentErrorCount: this.getRecentErrors().length,
            registeredStrategies: Array.from(this.recoveryStrategies.keys()),
            errorStats: this.getErrorStats()
        };
    }

    // Cleanup
    destroy() {
        // Remove event listeners would go here if we stored references
        this.errorLog = [];
        this.recoveryStrategies.clear();
        this.isInitialized = false;
        
        console.log('Error Handler destroyed');
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ErrorHandler;
}