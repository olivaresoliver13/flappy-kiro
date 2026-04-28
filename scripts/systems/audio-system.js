/**
 * Flappy Kiro - Audio System
 * Handles audio playback with Web Audio API and graceful degradation
 */

class AudioSystem {
    constructor() {
        this.audioContext = null;
        this.sounds = new Map();
        this.masterVolume = GameConfig.MASTER_VOLUME;
        this.sfxVolume = GameConfig.SFX_VOLUME;
        this._available = false;
        this.isEnabled = true;
        this.activeSources = new Set();
        this.maxConcurrentSounds = GameConfig.MAX_CONCURRENT_SOUNDS;
    }

    async init() {
        console.log('Initializing Audio System...');

        // Respect capability detection from the compatibility layer
        const caps = window.gameCapabilities;
        if (caps && !caps.webAudio) {
            console.warn('AudioSystem: Web Audio API not available (detected by CompatibilityLayer)');
            this.handleAudioUnavailable();
            return;
        }

        try {
            // Resolve AudioContext constructor (vendor-prefixed for older Safari/Chrome)
            const AudioContextClass = (caps && caps.audioContextClass)
                ? caps.audioContextClass
                : (window.AudioContext || window.webkitAudioContext);

            if (!AudioContextClass) {
                throw new Error('AudioContext not available');
            }

            this.audioContext = new AudioContextClass();

            // Handle browser autoplay policy - resume on user interaction
            if (this.audioContext.state === 'suspended') {
                console.log('AudioContext suspended, will resume on user interaction');
                this.setupAutoplayHandler();
            }

            await this.loadSounds();
            this._available = true;
            console.log('Audio System initialized successfully');

        } catch (error) {
            console.warn('Audio not available:', error);
            this._available = false;
            this.handleAudioUnavailable();
        }
    }

    setupAutoplayHandler() {
        const resumeAudio = () => {
            if (this.audioContext && this.audioContext.state === 'suspended') {
                this.audioContext.resume().then(() => {
                    console.log('AudioContext resumed');
                });
            }

            // Remove listeners after first interaction
            document.removeEventListener('click', resumeAudio);
            document.removeEventListener('touchstart', resumeAudio);
            document.removeEventListener('keydown', resumeAudio);
        };

        document.addEventListener('click', resumeAudio);
        document.addEventListener('touchstart', resumeAudio);
        document.addEventListener('keydown', resumeAudio);
    }

    async loadSounds() {
        const soundsToLoad = [
            { name: 'jump', url: GameConfig.JUMP_SOUND },
            { name: 'game_over', url: GameConfig.GAME_OVER_SOUND }
        ];

        const loadPromises = soundsToLoad.map(sound => this.loadSound(sound.name, sound.url));
        await Promise.allSettled(loadPromises);
    }

    async loadSound(name, url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);

            this.sounds.set(name, audioBuffer);
            console.log(`Loaded sound: ${name}`);

        } catch (error) {
            console.warn(`Failed to load sound ${name}:`, error);
            // Store null as silent placeholder so the key exists
            this.sounds.set(name, null);
        }
    }

    play(soundName, volume = 1.0, options = {}) {
        if (!this._available || !this.isEnabled) {
            return null;
        }

        const buffer = this.sounds.get(soundName);
        if (!buffer) {
            // Sound key missing or null placeholder — fail silently
            return null;
        }

        // Limit concurrent sounds
        if (this.activeSources.size >= this.maxConcurrentSounds) {
            console.log('Max concurrent sounds reached, skipping playback');
            return null;
        }

        try {
            // Resume context if suspended (browser autoplay policy)
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }

            const source = this.audioContext.createBufferSource();
            const gainNode = this.audioContext.createGain();

            source.buffer = buffer;
            gainNode.gain.value = volume * this.sfxVolume * this.masterVolume;

            // Connect base audio graph (effects may rewire source connections)
            gainNode.connect(this.audioContext.destination);

            // Apply special effects based on sound name (may override source→gainNode wiring)
            const effectsApplied = this._applyEffects(soundName, source, gainNode, options);

            // Only connect source directly if no effect rewired it
            if (!effectsApplied) {
                source.connect(gainNode);
            }

            // Track active source
            this.activeSources.add(source);

            // Clean up when sound ends
            source.onended = () => {
                this.activeSources.delete(source);
            };

            source.start();

            return source;

        } catch (error) {
            console.warn(`Error playing sound ${soundName}:`, error);
            return null;
        }
    }

    _applyEffects(soundName, source, gainNode, options) {
        switch (soundName) {
            case 'jump':
                // Ghost echo reverb effect — rewires source connections
                this._addReverbToSource(source, gainNode);
                return true; // signals that source wiring was handled

            case 'game_over':
                // Dramatic fade out — source wiring unchanged
                const fadeOutDuration = options.fadeOutDuration || 2.0;
                this.addFadeOutEffect(gainNode, fadeOutDuration * 1000);
                return false;

            default:
                return false;
        }
    }

    /**
     * Adds reverb effect to a gainNode (public API for external use).
     * Connects a convolver-based reverb in parallel with the dry signal.
     * @param {GainNode} gainNode - The gain node to apply reverb to
     */
    addReverbEffect(gainNode) {
        if (!this.audioContext) return;

        try {
            const convolver = this.audioContext.createConvolver();

            // 0.5s impulse response with exponential decay for ghostly reverb
            const impulseLength = this.audioContext.sampleRate * 0.5;
            const impulse = this.audioContext.createBuffer(2, impulseLength, this.audioContext.sampleRate);

            for (let channel = 0; channel < 2; channel++) {
                const channelData = impulse.getChannelData(channel);
                for (let i = 0; i < impulseLength; i++) {
                    const decay = Math.exp(-3 * i / impulseLength);
                    channelData[i] = (Math.random() * 2 - 1) * decay;
                }
            }

            convolver.buffer = impulse;

            // Wet signal through convolver
            const wetGain = this.audioContext.createGain();
            wetGain.gain.value = 0.3; // 30% wet

            gainNode.connect(convolver);
            convolver.connect(wetGain);
            wetGain.connect(this.audioContext.destination);

        } catch (error) {
            console.warn('Failed to add reverb effect:', error);
        }
    }

    /**
     * Internal reverb that wires source → dry/wet split → gainNode.
     * Used during play() so the reverb feeds into the main gain chain.
     */
    _addReverbToSource(source, gainNode) {
        try {
            const convolver = this.audioContext.createConvolver();

            // 0.5s impulse response with exponential decay for ghostly echo
            const impulseLength = this.audioContext.sampleRate * 0.5;
            const impulse = this.audioContext.createBuffer(2, impulseLength, this.audioContext.sampleRate);

            for (let channel = 0; channel < 2; channel++) {
                const channelData = impulse.getChannelData(channel);
                for (let i = 0; i < impulseLength; i++) {
                    // Exponential decay: e^(-decay * t) where t = i/sampleRate
                    const decay = Math.exp(-3 * i / impulseLength);
                    channelData[i] = (Math.random() * 2 - 1) * decay;
                }
            }

            convolver.buffer = impulse;

            const dryGain = this.audioContext.createGain();
            const wetGain = this.audioContext.createGain();

            dryGain.gain.value = 0.7; // 70% dry
            wetGain.gain.value = 0.3; // 30% wet

            source.connect(dryGain);
            source.connect(convolver);
            convolver.connect(wetGain);

            dryGain.connect(gainNode);
            wetGain.connect(gainNode);

        } catch (error) {
            console.warn('Failed to add reverb to source:', error);
            // Fallback: connect source directly so audio still plays
            source.connect(gainNode);
        }
    }

    /**
     * Adds a fade-out effect to a gainNode over the given duration.
     * @param {GainNode} gainNode - The gain node to fade out
     * @param {number} duration - Duration in milliseconds
     */
    addFadeOutEffect(gainNode, duration) {
        if (!this.audioContext || !gainNode) return;

        try {
            const currentTime = this.audioContext.currentTime;
            const durationSeconds = duration / 1000;
            gainNode.gain.exponentialRampToValueAtTime(0.01, currentTime + durationSeconds);
        } catch (error) {
            console.warn('Failed to add fade out effect:', error);
        }
    }

    // Volume controls
    setMasterVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        console.log(`Master volume set to: ${this.masterVolume}`);
    }

    setSFXVolume(volume) {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
        console.log(`SFX volume set to: ${this.sfxVolume}`);
    }

    getMasterVolume() {
        return this.masterVolume;
    }

    getSFXVolume() {
        return this.sfxVolume;
    }

    // Enable/disable audio
    enable() {
        this.isEnabled = true;
        console.log('Audio enabled');
    }

    disable() {
        this.isEnabled = false;
        this.stopAll();
        console.log('Audio disabled');
    }

    /**
     * Returns true if the Web Audio API is available and initialized.
     * @returns {boolean}
     */
    isAvailable() {
        return this._available;
    }

    isAudioEnabled() {
        return this.isEnabled;
    }

    // Playback control
    stopAll() {
        this.activeSources.forEach(source => {
            try {
                source.stop();
            } catch (error) {
                // Source might already be stopped
            }
        });
        this.activeSources.clear();
    }

    pauseAll() {
        if (this.audioContext && this.audioContext.state === 'running') {
            this.audioContext.suspend();
        }
    }

    resumeAll() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    // Error handling — graceful degradation when audio is unavailable
    handleAudioUnavailable() {
        console.log('Running in silent mode - audio unavailable');
        this._available = false;
        this.isEnabled = false;

        // Non-intrusive notification
        try {
            const notification = document.createElement('div');
            notification.textContent = 'Audio unavailable - running in silent mode';
            notification.style.cssText = `
                position: fixed;
                top: 10px;
                right: 10px;
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 10px;
                border-radius: 4px;
                font-size: 12px;
                z-index: 1000;
            `;
            document.body.appendChild(notification);

            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 3000);
        } catch (e) {
            // DOM may not be available in test environments
        }
    }

    // Utility methods
    getActiveSourceCount() {
        return this.activeSources.size;
    }

    getLoadedSounds() {
        return Array.from(this.sounds.keys());
    }

    hasSound(name) {
        return this.sounds.has(name);
    }

    // Debug information
    getDebugInfo() {
        return {
            isAvailable: this._available,
            isEnabled: this.isEnabled,
            masterVolume: this.masterVolume,
            sfxVolume: this.sfxVolume,
            activeSources: this.activeSources.size,
            loadedSounds: this.sounds.size,
            contextState: this.audioContext ? this.audioContext.state : 'none'
        };
    }

    // Cleanup
    destroy() {
        this.stopAll();

        if (this.audioContext) {
            this.audioContext.close();
        }

        this.sounds.clear();
        console.log('Audio System destroyed');
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AudioSystem;
}
