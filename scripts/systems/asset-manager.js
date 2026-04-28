/**
 * Flappy Kiro - Asset Manager
 * Handles loading and management of game assets with graceful degradation
 * Requirements: 4.6, 8.1
 */

class AssetManager {
    constructor() {
        // Unified assets map: name -> HTMLImageElement or placeholder
        this.assets = new Map();
        // Track which assets are fully loaded
        this.loadedAssets = new Set();
        // Track failed assets (using placeholders)
        this.failedAssets = new Set();
        // Progress tracking
        this.totalCount = 0;
        this.loadedCount = 0;
        // Progress callbacks
        this.progressCallbacks = [];
        // Legacy support: separate sounds map
        this.sounds = new Map();
    }

    /**
     * Preloads a list of assets
     * @param {Array<{name: string, url: string, type: string}>} assetList
     * @returns {Promise<void>}
     */
    async preload(assetList) {
        if (!assetList || assetList.length === 0) {
            this._notifyProgress(1);
            if (typeof GameEvents !== 'undefined') {
                GameEvents.emit('assets-loaded', { total: 0, failed: 0 });
            }
            return;
        }

        this.totalCount += assetList.length;
        const promises = assetList.map(asset => {
            const type = (asset.type || 'image').toLowerCase();
            if (type === 'image') {
                return this.loadImage(asset.name, asset.url);
            }
            // For audio/other types, register and count as loaded
            return this._registerSound(asset.name, asset.url);
        });

        await Promise.allSettled(promises);

        const failedCount = this.failedAssets.size;
        if (typeof GameEvents !== 'undefined') {
            GameEvents.emit('assets-loaded', {
                total: this.totalCount,
                failed: failedCount
            });
        }
    }

    /**
     * Loads an image asset, falls back to placeholder on error
     * @param {string} name - Asset identifier
     * @param {string} url - Image URL
     * @returns {Promise<HTMLImageElement>}
     */
    async loadImage(name, url) {
        return new Promise((resolve) => {
            const img = new Image();

            img.onload = () => {
                this.assets.set(name, img);
                this.loadedAssets.add(name);
                this.loadedCount++;
                this._notifyProgress(this.getLoadingProgress());
                console.log(`AssetManager: Loaded image "${name}"`);
                resolve(img);
            };

            img.onerror = () => {
                console.warn(`AssetManager: Failed to load image "${name}" from ${url}`);
                const placeholder = this.usePlaceholder(name);
                this.loadedCount++;
                this._notifyProgress(this.getLoadingProgress());

                // Emit failure event via GameEvents
                if (typeof GameEvents !== 'undefined') {
                    GameEvents.emit('asset-load-failed', { name, url });
                }

                resolve(placeholder);
            };

            img.src = url;
        });
    }

    /**
     * Returns the loaded image or a placeholder if not found
     * @param {string} name - Asset identifier
     * @returns {HTMLImageElement}
     */
    getImage(name) {
        if (this.assets.has(name)) {
            return this.assets.get(name);
        }
        console.warn(`AssetManager: Image "${name}" not found, creating placeholder`);
        return this.usePlaceholder(name);
    }

    /**
     * Creates and stores a placeholder for a failed or missing asset
     * @param {string} name - Asset identifier
     * @returns {HTMLImageElement}
     */
    usePlaceholder(name) {
        const placeholder = this.createPlaceholderImage(32, 32, '#6a4c93');
        this.assets.set(name, placeholder);
        this.failedAssets.add(name);
        console.log(`AssetManager: Using placeholder for "${name}"`);
        return placeholder;
    }

    /**
     * Creates a canvas-based placeholder image
     * @param {number} width
     * @param {number} height
     * @param {string} color - Fill color
     * @returns {HTMLImageElement}
     */
    createPlaceholderImage(width = 32, height = 32, color = '#6a4c93') {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');

        // Background
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, width, height);

        // Inner highlight
        ctx.fillStyle = '#b19cd9';
        ctx.fillRect(2, 2, width - 4, height - 4);

        // Question mark
        ctx.fillStyle = '#ffffff';
        ctx.font = `${Math.floor(height * 0.5)}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', width / 2, height / 2);

        const img = new Image();
        img.src = canvas.toDataURL();
        return img;
    }

    /**
     * Returns true if the asset has been loaded (real or placeholder)
     * @param {string} name - Asset identifier
     * @returns {boolean}
     */
    isLoaded(name) {
        return this.assets.has(name);
    }

    /**
     * Returns loading progress as a value between 0 and 1
     * @returns {number}
     */
    getLoadingProgress() {
        if (this.totalCount === 0) return 1;
        return Math.min(this.loadedCount / this.totalCount, 1);
    }

    /**
     * Registers a callback to be called on loading progress updates
     * @param {Function} callback - Called with progress value (0-1)
     */
    onProgress(callback) {
        if (typeof callback === 'function') {
            this.progressCallbacks.push(callback);
        }
    }

    /**
     * Clears all loaded assets and resets state
     */
    reset() {
        this.assets.clear();
        this.loadedAssets.clear();
        this.failedAssets.clear();
        this.sounds.clear();
        this.totalCount = 0;
        this.loadedCount = 0;
        this.progressCallbacks = [];
        console.log('AssetManager: Reset complete');
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    _notifyProgress(progress) {
        this.progressCallbacks.forEach(cb => {
            try { cb(progress); } catch (e) { /* ignore */ }
        });
    }

    async _registerSound(name, url) {
        this.sounds.set(name, { url, loaded: false });
        this.loadedCount++;
        this._notifyProgress(this.getLoadingProgress());
        console.log(`AssetManager: Registered sound "${name}"`);
    }

    // -------------------------------------------------------------------------
    // Legacy / convenience API (kept for backward compatibility)
    // -------------------------------------------------------------------------

    async init() {
        console.log('AssetManager: Initializing...');
        const assetList = [
            { name: 'ghosty', url: 'assets/ghosty.png', type: 'image' },
            { name: 'jump', url: 'assets/jump.wav', type: 'audio' },
            { name: 'game_over', url: 'assets/game_over.wav', type: 'audio' }
        ];
        await this.preload(assetList);
        console.log('AssetManager: Initialization complete');
        return true;
    }

    hasImage(name) {
        return this.assets.has(name) && !this.failedAssets.has(name);
    }

    hasSound(name) {
        return this.sounds.has(name);
    }

    getSound(name) {
        return this.sounds.get(name) || null;
    }

    getSoundUrl(name) {
        const sound = this.getSound(name);
        return sound ? sound.url : null;
    }

    isLoadingComplete() {
        return this.totalCount === 0 || this.loadedCount >= this.totalCount;
    }

    getImageNames() {
        return Array.from(this.assets.keys());
    }

    getSoundNames() {
        return Array.from(this.sounds.keys());
    }

    unloadImage(name) {
        this.assets.delete(name);
        this.loadedAssets.delete(name);
        this.failedAssets.delete(name);
    }

    /** @deprecated Use reset() */
    clear() {
        this.reset();
    }

    getDebugInfo() {
        return {
            assetsLoaded: this.assets.size,
            soundsLoaded: this.sounds.size,
            loadingProgress: this.getLoadingProgress(),
            isComplete: this.isLoadingComplete(),
            failedAssets: Array.from(this.failedAssets)
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AssetManager;
}
