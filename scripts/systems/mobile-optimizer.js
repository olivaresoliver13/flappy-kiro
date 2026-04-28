/**
 * Flappy Kiro - Mobile Optimizer
 * Handles mobile-specific optimizations: preventing accidental zoom/scroll bounce,
 * low-end device performance tuning, and touch UI feedback.
 * Validates: Requirements 6.4, 6.8
 */

class MobileOptimizer {
    /** Timestamp of the last touch, used to detect double-tap zoom attempts */
    static _lastTouchTime = 0;

    /**
     * Applies all mobile optimizations in one call.
     * Should be called once during game initialization on mobile devices.
     */
    static applyOptimizations() {
        if (!this.isMobile()) return;

        this.preventZoom();
        this.preventScrollBounce();

        if (this.isLowEndDevice()) {
            this.applyLowEndOptimizations();
        }
    }

    /**
     * Returns true if the current device is a mobile/touch device.
     * @returns {boolean}
     */
    static isMobile() {
        return (
            /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
                navigator.userAgent
            ) || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0)
        );
    }

    /**
     * Returns true if the device has limited hardware resources.
     * Considers devices with <= 2 CPU cores or <= 2 GB RAM as low-end.
     * @returns {boolean}
     */
    static isLowEndDevice() {
        const lowCPU =
            typeof navigator.hardwareConcurrency === 'number' &&
            navigator.hardwareConcurrency <= 2;
        const lowMemory =
            typeof navigator.deviceMemory === 'number' &&
            navigator.deviceMemory <= 2;
        return lowCPU || lowMemory;
    }

    /**
     * Prevents accidental zoom on mobile:
     * - Blocks gesture events (iOS pinch-zoom)
     * - Blocks double-tap zoom by cancelling rapid successive touches
     */
    static preventZoom() {
        // Block iOS gesture events (pinch-to-zoom)
        const blockGesture = (e) => e.preventDefault();
        document.addEventListener('gesturestart', blockGesture, { passive: false });
        document.addEventListener('gesturechange', blockGesture, { passive: false });
        document.addEventListener('gestureend', blockGesture, { passive: false });

        // Block double-tap zoom by detecting two taps within 300ms
        document.addEventListener(
            'touchend',
            (e) => {
                const now = Date.now();
                const timeSinceLast = now - MobileOptimizer._lastTouchTime;
                if (timeSinceLast < 300 && timeSinceLast > 0) {
                    e.preventDefault();
                }
                MobileOptimizer._lastTouchTime = now;
            },
            { passive: false }
        );
    }

    /**
     * Prevents iOS scroll bounce (rubber-band effect) and disables
     * touch-based text selection and default touch actions on the body.
     */
    static preventScrollBounce() {
        // Prevent overscroll/bounce on iOS and Android
        document.body.style.overscrollBehavior = 'none';

        // Disable default touch actions (pan, zoom) on the body
        document.body.style.touchAction = 'none';

        // Prevent text selection on touch devices
        document.body.style.webkitUserSelect = 'none';
        document.body.style.userSelect = 'none';

        // Prevent touchmove from scrolling the page
        document.addEventListener(
            'touchmove',
            (e) => e.preventDefault(),
            { passive: false }
        );
    }

    /**
     * Applies performance optimizations for low-end devices:
     * - Reduces the particle system's maximum particle count
     * - Limits the number of concurrent audio sources
     * Requires ParticleSystem and AudioSystem instances to be available
     * on the global `window` object (or passed via GameEngine).
     */
    static applyLowEndOptimizations() {
        // Reduce particles to the mobile cap defined in GameConfig
        if (typeof ParticleSystem !== 'undefined' && window.particleSystem) {
            window.particleSystem.setMaxParticles(GameConfig.MAX_PARTICLES_MOBILE);
        }

        // Limit concurrent audio sources to 2 for low-end devices
        if (typeof AudioSystem !== 'undefined' && window.audioSystem) {
            window.audioSystem.maxConcurrentSounds = 2;
        }

        console.log('Low-end device optimizations applied');
    }

    /**
     * Adds visual touch feedback to a DOM element.
     * Dims the element on touchstart and restores it on touchend/touchcancel.
     * @param {HTMLElement} element - The element to add feedback to
     */
    static addTouchFeedback(element) {
        if (!element) return;

        element.addEventListener('touchstart', () => {
            element.style.opacity = '0.6';
            element.style.transform = 'scale(0.96)';
            element.style.transition = 'opacity 0.1s, transform 0.1s';
        }, { passive: true });

        const restore = () => {
            element.style.opacity = '';
            element.style.transform = '';
        };

        element.addEventListener('touchend', restore, { passive: true });
        element.addEventListener('touchcancel', restore, { passive: true });
    }

    /**
     * Returns the primary touch target from a TouchEvent.
     * Falls back to the event target itself for non-touch events.
     * @param {TouchEvent|Event} event
     * @returns {EventTarget|null}
     */
    static getTouchTarget(event) {
        if (event && event.touches && event.touches.length > 0) {
            return document.elementFromPoint(
                event.touches[0].clientX,
                event.touches[0].clientY
            );
        }
        if (event && event.changedTouches && event.changedTouches.length > 0) {
            return document.elementFromPoint(
                event.changedTouches[0].clientX,
                event.changedTouches[0].clientY
            );
        }
        return event ? event.target : null;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MobileOptimizer;
}
