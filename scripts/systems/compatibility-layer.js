/**
 * Flappy Kiro - Compatibility Layer
 * Detects browser capabilities, applies polyfills, and provides graceful degradation
 * Supports: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+, Chrome Mobile, Safari Mobile
 */

class CompatibilityLayer {
    constructor() {
        this._capabilities = null;
        this._unsupportedFeatures = [];
        this._initialized = false;
    }

    /**
     * Run all detections and apply polyfills.
     * Must be called before any other game initialization.
     */
    init() {
        if (this._initialized) return;

        this.applyPolyfills();
        this._capabilities = this._detectCapabilities();
        this._unsupportedFeatures = this._computeUnsupportedFeatures();
        this._initialized = true;

        console.log('CompatibilityLayer: initialized', this._capabilities);
        return this;
    }

    /**
     * Returns true if the minimum requirements to run the game are met.
     * Minimum: Canvas 2D + requestAnimationFrame + basic ES6
     */
    isSupported() {
        if (!this._initialized) this.init();
        const caps = this._capabilities;
        return caps.canvas2d && caps.requestAnimationFrame && caps.es6;
    }

    /**
     * Returns the full capabilities object.
     */
    getCapabilities() {
        if (!this._initialized) this.init();
        return Object.assign({}, this._capabilities);
    }

    /**
     * Returns an array of unsupported CRITICAL feature names.
     */
    getUnsupportedFeatures() {
        if (!this._initialized) this.init();
        return this._unsupportedFeatures.slice();
    }

    /**
     * Apply all necessary polyfills to the global scope.
     */
    applyPolyfills() {
        this._polyfillRequestAnimationFrame();
        this._polyfillPerformanceNow();
        this._polyfillArrayMethods();
        this._polyfillObjectAssign();
        this._polyfillPromise();
    }

    // ─── Private: Detection ──────────────────────────────────────────────────

    _detectCapabilities() {
        return {
            // Critical
            canvas2d:              this._detectCanvas2d(),
            requestAnimationFrame: typeof window.requestAnimationFrame === 'function',
            es6:                   this._detectES6(),

            // Optional
            webAudio:              this._detectWebAudio(),
            audioContextClass:     this._resolveAudioContextClass(),
            localStorage:          this._detectLocalStorage(),
            performanceNow:        typeof performance !== 'undefined' && typeof performance.now === 'function',
            touchEvents:           this._detectTouchEvents(),
            cssTransforms:         this._detectCSSTransforms(),
            pointerEvents:         typeof window.PointerEvent !== 'undefined',
            isMobile:              this._detectMobile(),
        };
    }

    _detectCanvas2d() {
        try {
            const canvas = document.createElement('canvas');
            return !!(canvas && canvas.getContext && canvas.getContext('2d'));
        } catch (e) {
            return false;
        }
    }

    _detectES6() {
        try {
            // Arrow functions, const/let, classes, template literals
            // eslint-disable-next-line no-new-func
            new Function('const f = () => {}; class C {}; let x = `t`;');
            return true;
        } catch (e) {
            return false;
        }
    }

    _detectWebAudio() {
        return !!(window.AudioContext || window.webkitAudioContext);
    }

    /**
     * Returns the AudioContext constructor (vendor-prefixed if needed), or null.
     */
    _resolveAudioContextClass() {
        if (typeof window.AudioContext !== 'undefined') return window.AudioContext;
        if (typeof window.webkitAudioContext !== 'undefined') return window.webkitAudioContext;
        return null;
    }

    _detectLocalStorage() {
        try {
            const key = '__compat_test__';
            localStorage.setItem(key, '1');
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            // SecurityError (blocked by browser settings) or QuotaExceededError
            return false;
        }
    }

    _detectTouchEvents() {
        return 'ontouchstart' in window ||
               (navigator.maxTouchPoints > 0) ||
               (navigator.msMaxTouchPoints > 0);
    }

    _detectCSSTransforms() {
        const el = document.createElement('div');
        const props = ['transform', 'WebkitTransform', 'MozTransform', 'msTransform'];
        return props.some(p => typeof el.style[p] !== 'undefined');
    }

    _detectMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }

    _computeUnsupportedFeatures() {
        const caps = this._capabilities;
        const missing = [];
        if (!caps.canvas2d)              missing.push('canvas2d');
        if (!caps.requestAnimationFrame) missing.push('requestAnimationFrame');
        if (!caps.es6)                   missing.push('es6');
        return missing;
    }

    // ─── Private: Polyfills ──────────────────────────────────────────────────

    _polyfillRequestAnimationFrame() {
        if (typeof window.requestAnimationFrame === 'function') return;

        let lastTime = 0;
        window.requestAnimationFrame = function(callback) {
            const now = Date.now();
            const timeToCall = Math.max(0, 16 - (now - lastTime));
            const id = window.setTimeout(function() {
                callback(now + timeToCall);
            }, timeToCall);
            lastTime = now + timeToCall;
            return id;
        };

        window.cancelAnimationFrame = window.cancelAnimationFrame || function(id) {
            clearTimeout(id);
        };

        console.log('CompatibilityLayer: polyfilled requestAnimationFrame');
    }

    _polyfillPerformanceNow() {
        if (typeof performance !== 'undefined' && typeof performance.now === 'function') return;

        const startTime = Date.now();
        if (typeof window.performance === 'undefined') {
            window.performance = {};
        }
        window.performance.now = function() {
            return Date.now() - startTime;
        };

        console.log('CompatibilityLayer: polyfilled performance.now');
    }

    _polyfillArrayMethods() {
        // Array.prototype.forEach
        if (!Array.prototype.forEach) {
            Array.prototype.forEach = function(callback, thisArg) {
                for (let i = 0; i < this.length; i++) {
                    if (i in this) callback.call(thisArg, this[i], i, this);
                }
            };
        }

        // Array.prototype.filter
        if (!Array.prototype.filter) {
            Array.prototype.filter = function(callback, thisArg) {
                const result = [];
                for (let i = 0; i < this.length; i++) {
                    if (i in this && callback.call(thisArg, this[i], i, this)) {
                        result.push(this[i]);
                    }
                }
                return result;
            };
        }

        // Array.prototype.map
        if (!Array.prototype.map) {
            Array.prototype.map = function(callback, thisArg) {
                const result = new Array(this.length);
                for (let i = 0; i < this.length; i++) {
                    if (i in this) result[i] = callback.call(thisArg, this[i], i, this);
                }
                return result;
            };
        }

        // Array.prototype.find
        if (!Array.prototype.find) {
            Array.prototype.find = function(callback, thisArg) {
                for (let i = 0; i < this.length; i++) {
                    if (i in this && callback.call(thisArg, this[i], i, this)) {
                        return this[i];
                    }
                }
                return undefined;
            };
        }
    }

    _polyfillObjectAssign() {
        if (typeof Object.assign === 'function') return;

        Object.assign = function(target) {
            if (target == null) throw new TypeError('Cannot convert undefined or null to object');
            const to = Object(target);
            for (let i = 1; i < arguments.length; i++) {
                const source = arguments[i];
                if (source != null) {
                    for (const key in source) {
                        if (Object.prototype.hasOwnProperty.call(source, key)) {
                            to[key] = source[key];
                        }
                    }
                }
            }
            return to;
        };

        console.log('CompatibilityLayer: polyfilled Object.assign');
    }

    _polyfillPromise() {
        if (typeof window.Promise !== 'undefined') return;

        // Minimal Promise polyfill for basic then/catch chaining
        window.Promise = (function() {
            const PENDING = 'pending', FULFILLED = 'fulfilled', REJECTED = 'rejected';

            function Promise(executor) {
                this._state = PENDING;
                this._value = undefined;
                this._callbacks = [];

                const resolve = (value) => {
                    if (this._state !== PENDING) return;
                    this._state = FULFILLED;
                    this._value = value;
                    this._callbacks.forEach(cb => cb.onFulfilled && setTimeout(() => cb.onFulfilled(value), 0));
                };

                const reject = (reason) => {
                    if (this._state !== PENDING) return;
                    this._state = REJECTED;
                    this._value = reason;
                    this._callbacks.forEach(cb => cb.onRejected && setTimeout(() => cb.onRejected(reason), 0));
                };

                try {
                    executor(resolve, reject);
                } catch (e) {
                    reject(e);
                }
            }

            Promise.prototype.then = function(onFulfilled, onRejected) {
                return new Promise((resolve, reject) => {
                    const handle = (fn, fallback) => (value) => {
                        if (typeof fn !== 'function') { fallback(value); return; }
                        try { resolve(fn(value)); } catch (e) { reject(e); }
                    };

                    if (this._state === FULFILLED) {
                        setTimeout(() => handle(onFulfilled, resolve)(this._value), 0);
                    } else if (this._state === REJECTED) {
                        setTimeout(() => handle(onRejected, reject)(this._value), 0);
                    } else {
                        this._callbacks.push({
                            onFulfilled: handle(onFulfilled, resolve),
                            onRejected:  handle(onRejected, reject)
                        });
                    }
                });
            };

            Promise.prototype.catch = function(onRejected) {
                return this.then(null, onRejected);
            };

            Promise.resolve = function(value) {
                return new Promise(resolve => resolve(value));
            };

            Promise.reject = function(reason) {
                return new Promise((_, reject) => reject(reason));
            };

            Promise.all = function(promises) {
                return new Promise((resolve, reject) => {
                    const results = [];
                    let remaining = promises.length;
                    if (remaining === 0) { resolve(results); return; }
                    promises.forEach((p, i) => {
                        Promise.resolve(p).then(value => {
                            results[i] = value;
                            if (--remaining === 0) resolve(results);
                        }, reject);
                    });
                });
            };

            Promise.allSettled = function(promises) {
                return Promise.all(promises.map(p =>
                    Promise.resolve(p)
                        .then(value => ({ status: 'fulfilled', value }))
                        .catch(reason => ({ status: 'rejected', reason }))
                ));
            };

            return Promise;
        })();

        console.log('CompatibilityLayer: polyfilled Promise');
    }
}

// Singleton instance exposed globally so it can be used before module loading
window.compatibilityLayer = new CompatibilityLayer();

// Export for Node.js test environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CompatibilityLayer;
}
