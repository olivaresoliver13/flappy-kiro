/**
 * Flappy Kiro - ViewportManager
 * Handles responsive canvas scaling, mobile detection, and fullscreen support.
 * Maintains 4:3 aspect ratio (800x600 base resolution).
 * 
 * Requirements: 6.2, 6.3, 6.5, 6.8
 */

class ViewportManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.baseWidth = GameConfig.CANVAS_WIDTH;   // 800
        this.baseHeight = GameConfig.CANVAS_HEIGHT; // 600
        this.aspectRatio = GameConfig.ASPECT_RATIO; // 4/3

        this._scale = 1;
        this._resizeHandler = this._onResize.bind(this);
        this._fullscreenChangeHandler = this._onFullscreenChange.bind(this);
    }

    /**
     * Initialise resize listeners and apply initial scaling.
     */
    init() {
        window.addEventListener('resize', this._resizeHandler);
        window.addEventListener('orientationchange', this._resizeHandler);

        // Fullscreen change events (vendor prefixes)
        document.addEventListener('fullscreenchange', this._fullscreenChangeHandler);
        document.addEventListener('webkitfullscreenchange', this._fullscreenChangeHandler);
        document.addEventListener('mozfullscreenchange', this._fullscreenChangeHandler);
        document.addEventListener('MSFullscreenChange', this._fullscreenChangeHandler);

        if (this.isMobile()) {
            this._applyMobileOptimizations();
        }

        this.setupCanvas(this.canvas);
    }

    /**
     * Scale canvas CSS size to fit its container while maintaining 4:3 aspect ratio.
     * Internal resolution stays at 800×600.
     * @param {HTMLCanvasElement} canvas
     */
    setupCanvas(canvas) {
        // Always keep internal resolution fixed
        canvas.width = this.baseWidth;
        canvas.height = this.baseHeight;

        const container = canvas.parentElement || document.body;
        const containerRect = container.getBoundingClientRect();

        let displayWidth = containerRect.width;
        let displayHeight = displayWidth / this.aspectRatio;

        if (displayHeight > containerRect.height) {
            displayHeight = containerRect.height;
            displayWidth = displayHeight * this.aspectRatio;
        }

        // Clamp to at least 1px to avoid degenerate states
        displayWidth = Math.max(1, Math.floor(displayWidth));
        displayHeight = Math.max(1, Math.floor(displayHeight));

        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayHeight}px`;

        // Centre the canvas inside its container
        canvas.style.display = 'block';
        canvas.style.margin = 'auto';

        this._scale = displayWidth / this.baseWidth;
    }

    /**
     * Returns true when running on a mobile / tablet device.
     * @returns {boolean}
     */
    isMobile() {
        return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i
            .test(navigator.userAgent);
    }

    /**
     * Returns the current CSS-to-canvas scale factor.
     * @returns {number}
     */
    getScale() {
        return this._scale;
    }

    /**
     * Returns the canvas bounding client rect.
     * @returns {DOMRect}
     */
    getCanvasRect() {
        return this.canvas.getBoundingClientRect();
    }

    /**
     * Converts screen (page) coordinates to canvas-space coordinates.
     * @param {number} x  Screen X
     * @param {number} y  Screen Y
     * @returns {{ x: number, y: number }}
     */
    screenToCanvas(x, y) {
        const rect = this.getCanvasRect();
        return {
            x: (x - rect.left) / this._scale,
            y: (y - rect.top) / this._scale
        };
    }

    /**
     * Requests fullscreen mode (primarily for mobile).
     * Supports vendor-prefixed APIs.
     * @returns {Promise|undefined}
     */
    requestFullscreen() {
        const el = document.documentElement;
        const fn = el.requestFullscreen
            || el.webkitRequestFullscreen
            || el.mozRequestFullScreen
            || el.msRequestFullscreen;

        if (fn) {
            return fn.call(el);
        }
    }

    /**
     * Exits fullscreen mode.
     * @returns {Promise|undefined}
     */
    exitFullscreen() {
        const fn = document.exitFullscreen
            || document.webkitExitFullscreen
            || document.mozCancelFullScreen
            || document.msExitFullscreen;

        if (fn) {
            return fn.call(document);
        }
    }

    /**
     * Returns true when the document is currently in fullscreen.
     * @returns {boolean}
     */
    isFullscreen() {
        return !!(
            document.fullscreenElement
            || document.webkitFullscreenElement
            || document.mozFullScreenElement
            || document.msFullscreenElement
        );
    }

    /**
     * Removes all event listeners added by this manager.
     */
    destroy() {
        window.removeEventListener('resize', this._resizeHandler);
        window.removeEventListener('orientationchange', this._resizeHandler);

        document.removeEventListener('fullscreenchange', this._fullscreenChangeHandler);
        document.removeEventListener('webkitfullscreenchange', this._fullscreenChangeHandler);
        document.removeEventListener('mozfullscreenchange', this._fullscreenChangeHandler);
        document.removeEventListener('MSFullscreenChange', this._fullscreenChangeHandler);
    }

    // ─── Private helpers ────────────────────────────────────────────────────────

    _onResize() {
        this.setupCanvas(this.canvas);
    }

    _onFullscreenChange() {
        // Re-scale after entering/exiting fullscreen
        this.setupCanvas(this.canvas);
    }

    /**
     * Apply mobile-specific optimisations (req 6.3, 6.4).
     */
    _applyMobileOptimizations() {
        // Prevent scroll bounce on iOS
        document.body.style.overscrollBehavior = 'none';
        document.body.style.overflow = 'hidden';

        // Prevent accidental zoom gestures
        const preventGesture = (e) => e.preventDefault();
        document.addEventListener('gesturestart', preventGesture, { passive: false });
        document.addEventListener('gesturechange', preventGesture, { passive: false });
        document.addEventListener('gestureend', preventGesture, { passive: false });
    }
}

// Export for Node.js / test environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ViewportManager };
}
