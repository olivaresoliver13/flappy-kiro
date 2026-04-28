/**
 * Flappy Kiro - Storage Manager
 * localStorage with in-memory fallback
 */

class StorageManager {
    static instance = null;

    constructor() {
        if (StorageManager.instance) {
            return StorageManager.instance;
        }

        this._memoryStore = new Map();
        this._useMemory = !this.isAvailable();

        StorageManager.instance = this;
    }

    static getInstance() {
        if (!StorageManager.instance) {
            StorageManager.instance = new StorageManager();
        }
        return StorageManager.instance;
    }

    /**
     * Returns true if localStorage is available and functional.
     * Handles SecurityError (blocked by browser settings) and QuotaExceededError.
     */
    isAvailable() {
        try {
            const testKey = '__storage_test__';
            localStorage.setItem(testKey, '1');
            localStorage.removeItem(testKey);
            return true;
        } catch (e) {
            // SecurityError: localStorage blocked by browser/privacy settings
            // QuotaExceededError: storage quota exceeded
            if (e && (e.name === 'SecurityError' || e.code === 18)) {
                console.warn('StorageManager: localStorage blocked by browser security settings');
            }
            return false;
        }
    }

    /**
     * Gets a value from storage, returning defaultValue if not found
     */
    get(key, defaultValue = null) {
        if (this._useMemory) {
            return this._memoryStore.has(key) ? this._memoryStore.get(key) : defaultValue;
        }

        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return defaultValue;
            return JSON.parse(raw);
        } catch (e) {
            return defaultValue;
        }
    }

    /**
     * Sets a value in storage
     */
    set(key, value) {
        if (this._useMemory) {
            this._memoryStore.set(key, value);
            return;
        }

        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            // localStorage failed (e.g. quota exceeded), fall back to memory
            this.useMemoryFallback();
            this._memoryStore.set(key, value);
        }
    }

    /**
     * Removes a key from storage
     */
    remove(key) {
        if (this._useMemory) {
            this._memoryStore.delete(key);
            return;
        }

        try {
            localStorage.removeItem(key);
        } catch (e) {
            this._memoryStore.delete(key);
        }
    }

    /**
     * Clears all stored values
     */
    clear() {
        if (this._useMemory) {
            this._memoryStore.clear();
            return;
        }

        try {
            localStorage.clear();
        } catch (e) {
            this._memoryStore.clear();
        }
    }

    /**
     * Switches to in-memory storage (called when localStorage is unavailable)
     */
    useMemoryFallback() {
        if (!this._useMemory) {
            // Migrate existing localStorage data to memory if possible
            try {
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key !== null) {
                        const raw = localStorage.getItem(key);
                        try {
                            this._memoryStore.set(key, JSON.parse(raw));
                        } catch (e) {
                            this._memoryStore.set(key, raw);
                        }
                    }
                }
            } catch (e) {
                // Migration failed, start fresh in memory
            }
            this._useMemory = true;
            console.warn('StorageManager: switched to in-memory fallback');
        }
    }

    /**
     * Alias for useMemoryFallback
     */
    useMemoryMode() {
        this.useMemoryFallback();
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StorageManager;
}
