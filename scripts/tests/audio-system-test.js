/**
 * Flappy Kiro - Audio System Unit Tests
 * Tests unitarios para el sistema de audio
 * Requisitos: 4.7, 8.3, 8.4
 */

/**
 * Suite de tests para AudioSystem
 */
class AudioSystemTest {
    constructor() {
        this.testResults = [];
        this.audioSystem = null;
    }

    /**
     * Configura mocks de Web Audio API para Node.js
     * Los mocks son inyectados en el sandbox por run-tests.js antes de cargar este archivo.
     * En un entorno real de Node.js (global disponible) los define aquí mismo.
     */
    setupWebAudioMocks() {
        // Determine the root object available in this execution context
        // In vm sandbox: 'this' at module scope is the sandbox; we use a helper
        // In real Node.js: global is available
        const root = (typeof global !== 'undefined') ? global : {};

        // Only define mocks if not already injected (e.g. by run-tests.js sandbox setup)
        if (typeof MockGainNode === 'undefined') {
            root.MockGainNode = class MockGainNode {
                constructor() {
                    this.gain = {
                        value: 1.0,
                        exponentialRampToValueAtTime: function(value, time) {
                            this._rampValue = value;
                            this._rampTime = time;
                        }
                    };
                    this._connections = [];
                }
                connect(node) { this._connections.push(node); return node; }
            };

            root.MockBufferSource = class MockBufferSource {
                constructor() {
                    this.buffer = null;
                    this.onended = null;
                    this._started = false;
                    this._stopped = false;
                    this._connections = [];
                }
                connect(node) { this._connections.push(node); return node; }
                start() { this._started = true; if (this.onended) setTimeout(this.onended, 10); }
                stop() { this._stopped = true; }
            };

            root.MockConvolverNode = class MockConvolverNode {
                constructor() {
                    this.buffer = null;
                    this._connections = [];
                }
                connect(node) { this._connections.push(node); return node; }
            };

            root.MockAudioBuffer = class MockAudioBuffer {
                constructor(channels, length, sampleRate) {
                    this.numberOfChannels = channels;
                    this.length = length;
                    this.sampleRate = sampleRate;
                    this._data = Array.from({ length: channels }, () => new Float32Array(length));
                }
                getChannelData(channel) { return this._data[channel]; }
            };

            const MockGainNodeRef = root.MockGainNode;
            const MockBufferSourceRef = root.MockBufferSource;
            const MockConvolverNodeRef = root.MockConvolverNode;
            const MockAudioBufferRef = root.MockAudioBuffer;

            root.MockAudioContext = class MockAudioContext {
                constructor() {
                    this.state = 'running';
                    this.currentTime = 0;
                    this.sampleRate = 44100;
                    this.destination = { _type: 'destination' };
                    this._closed = false;
                }
                createGain() { return new MockGainNodeRef(); }
                createBufferSource() { return new MockBufferSourceRef(); }
                createConvolver() { return new MockConvolverNodeRef(); }
                createBuffer(channels, length, sampleRate) {
                    return new MockAudioBufferRef(channels, length, sampleRate);
                }
                resume() { this.state = 'running'; return Promise.resolve(); }
                suspend() { this.state = 'suspended'; return Promise.resolve(); }
                close() { this._closed = true; return Promise.resolve(); }
            };
        }
    }

    /**
     * Ejecuta todos los tests
     */
    runAllTests() {
        console.log('🧪 Ejecutando tests del AudioSystem...');

        this.setupWebAudioMocks();
        this.setUp();

        // Tests de inicialización
        this.testDefaultValues();
        this.testIsAvailableInitially();

        // Tests de degradación elegante
        this.testPlayWhenUnavailable();
        this.testPlayWhenDisabled();
        this.testDisable();
        this.testEnable();

        // Tests de controles de volumen
        this.testSetMasterVolume();
        this.testSetSFXVolume();
        this.testVolumeClamping();

        // Tests de gestión de sonidos
        this.testHasSoundUnknown();
        this.testGetLoadedSoundsEmpty();

        // Tests de efectos
        this.testFadeOutEffectNoContext();
        this.testFadeOutEffectWithContext();
        this.testReverbEffectNoContext();

        // Tests de destroy
        this.testDestroyClears();
        this.testDestroyNoContext();

        this.tearDown();
        this.printResults();

        const passed = this.testResults.filter(r => r.passed).length;
        const total = this.testResults.length;
        return { passed, total, success: passed === total };
    }

    setUp() {
        this.audioSystem = new AudioSystem();
    }

    tearDown() {
        this.audioSystem = null;
    }

    recordTest(name, passed, message = '') {
        this.testResults.push({ name, passed, message });
        const status = passed ? '✅' : '❌';
        console.log(`${status} ${name}${message ? ': ' + message : ''}`);
    }

    // -------------------------------------------------------------------------
    // Tests de inicialización
    // -------------------------------------------------------------------------

    testDefaultValues() {
        const passed =
            this.audioSystem.masterVolume === 1.0 &&
            this.audioSystem.sfxVolume === 0.8 &&
            this.audioSystem.isEnabled === true &&
            this.audioSystem.audioContext === null;

        this.recordTest('Default values (masterVolume=1.0, sfxVolume=0.8)', passed,
            passed ? '' : `masterVolume=${this.audioSystem.masterVolume}, sfxVolume=${this.audioSystem.sfxVolume}`);
    }

    testIsAvailableInitially() {
        const passed = this.audioSystem.isAvailable() === false;
        this.recordTest('isAvailable() returns false initially', passed,
            passed ? '' : `Expected false, got ${this.audioSystem.isAvailable()}`);
    }

    // -------------------------------------------------------------------------
    // Tests de degradación elegante
    // -------------------------------------------------------------------------

    testPlayWhenUnavailable() {
        // _available is false by default (no init called)
        const result = this.audioSystem.play('jump');
        const passed = result === null;
        this.recordTest('play() returns null when audio unavailable', passed,
            passed ? '' : `Expected null, got ${result}`);
    }

    testPlayWhenDisabled() {
        // Simulate available but disabled
        this.audioSystem._available = true;
        this.audioSystem.isEnabled = false;
        const result = this.audioSystem.play('jump');
        const passed = result === null;
        // Restore
        this.audioSystem._available = false;
        this.audioSystem.isEnabled = true;
        this.recordTest('play() returns null when disabled', passed,
            passed ? '' : `Expected null, got ${result}`);
    }

    testDisable() {
        this.audioSystem.enable();
        this.audioSystem.disable();
        const passed = this.audioSystem.isEnabled === false;
        this.recordTest('disable() sets isEnabled to false', passed,
            passed ? '' : `isEnabled=${this.audioSystem.isEnabled}`);
        // Restore
        this.audioSystem.isEnabled = true;
    }

    testEnable() {
        this.audioSystem.isEnabled = false;
        this.audioSystem.enable();
        const passed = this.audioSystem.isEnabled === true;
        this.recordTest('enable() sets isEnabled to true', passed,
            passed ? '' : `isEnabled=${this.audioSystem.isEnabled}`);
    }

    // -------------------------------------------------------------------------
    // Tests de controles de volumen
    // -------------------------------------------------------------------------

    testSetMasterVolume() {
        this.audioSystem.setMasterVolume(0.5);
        const passed = this.audioSystem.masterVolume === 0.5;
        this.recordTest('setMasterVolume(0.5) sets masterVolume to 0.5', passed,
            passed ? '' : `masterVolume=${this.audioSystem.masterVolume}`);
        // Restore
        this.audioSystem.masterVolume = 1.0;
    }

    testSetSFXVolume() {
        this.audioSystem.setSFXVolume(0.3);
        const passed = this.audioSystem.sfxVolume === 0.3;
        this.recordTest('setSFXVolume(0.3) sets sfxVolume to 0.3', passed,
            passed ? '' : `sfxVolume=${this.audioSystem.sfxVolume}`);
        // Restore
        this.audioSystem.sfxVolume = 0.8;
    }

    testVolumeClamping() {
        this.audioSystem.setMasterVolume(2.0);
        const clampedHigh = this.audioSystem.masterVolume === 1.0;

        this.audioSystem.setMasterVolume(-0.5);
        const clampedLow = this.audioSystem.masterVolume === 0.0;

        const passed = clampedHigh && clampedLow;
        this.recordTest('Volume clamped to 0-1 range', passed,
            passed ? '' : `clampedHigh=${clampedHigh}, clampedLow=${clampedLow}`);
        // Restore
        this.audioSystem.masterVolume = 1.0;
    }

    // -------------------------------------------------------------------------
    // Tests de gestión de sonidos
    // -------------------------------------------------------------------------

    testHasSoundUnknown() {
        const passed = this.audioSystem.hasSound('nonexistent') === false;
        this.recordTest('hasSound() returns false for unknown sounds', passed,
            passed ? '' : 'Expected false for unknown sound');
    }

    testGetLoadedSoundsEmpty() {
        const sounds = this.audioSystem.getLoadedSounds();
        const passed = Array.isArray(sounds) && sounds.length === 0;
        this.recordTest('getLoadedSounds() returns empty array initially', passed,
            passed ? '' : `Got: ${JSON.stringify(sounds)}`);
    }

    // -------------------------------------------------------------------------
    // Tests de efectos
    // -------------------------------------------------------------------------

    testFadeOutEffectNoContext() {
        // Should not throw when audioContext is null
        let threw = false;
        try {
            const mockGain = new MockGainNode();
            this.audioSystem.addFadeOutEffect(mockGain, 2000);
        } catch (e) {
            threw = true;
        }
        this.recordTest('addFadeOutEffect() works gracefully when audioContext is null', !threw,
            threw ? 'Threw an exception' : '');
    }

    testFadeOutEffectWithContext() {
        // Set up a mock context
        this.audioSystem.audioContext = new MockAudioContext();
        const mockGain = new MockGainNode();

        let called = false;
        mockGain.gain.exponentialRampToValueAtTime = function(value, time) {
            called = true;
        };

        this.audioSystem.addFadeOutEffect(mockGain, 2000);
        const passed = called;
        this.recordTest('addFadeOutEffect() calls exponentialRampToValueAtTime when context available', passed,
            passed ? '' : 'exponentialRampToValueAtTime was not called');

        // Restore
        this.audioSystem.audioContext = null;
    }

    testReverbEffectNoContext() {
        // Should not throw when audioContext is null
        let threw = false;
        try {
            const mockGain = new MockGainNode();
            this.audioSystem.addReverbEffect(mockGain);
        } catch (e) {
            threw = true;
        }
        this.recordTest('addReverbEffect() works gracefully when audioContext is null', !threw,
            threw ? 'Threw an exception' : '');
    }

    // -------------------------------------------------------------------------
    // Tests de destroy
    // -------------------------------------------------------------------------

    testDestroyClears() {
        // Add some sounds to the map
        this.audioSystem.sounds.set('jump', null);
        this.audioSystem.sounds.set('game_over', null);

        this.audioSystem.destroy();
        const passed = this.audioSystem.sounds.size === 0;
        this.recordTest('destroy() clears sounds map', passed,
            passed ? '' : `sounds.size=${this.audioSystem.sounds.size}`);

        // Recreate for subsequent tests
        this.audioSystem = new AudioSystem();
    }

    testDestroyNoContext() {
        // Should not throw when audioContext is null
        let threw = false;
        try {
            this.audioSystem.destroy();
        } catch (e) {
            threw = true;
        }
        this.recordTest('destroy() works when audioContext is null', !threw,
            threw ? 'Threw an exception' : '');

        // Recreate for any remaining tests
        this.audioSystem = new AudioSystem();
    }

    // -------------------------------------------------------------------------
    // Resumen
    // -------------------------------------------------------------------------

    printResults() {
        const totalTests = this.testResults.length;
        const passedTests = this.testResults.filter(r => r.passed).length;
        const failedTests = totalTests - passedTests;

        console.log('\n📊 Resumen de Tests del AudioSystem:');
        console.log(`✅ Pasaron: ${passedTests}/${totalTests}`);
        console.log(`❌ Fallaron: ${failedTests}/${totalTests}`);

        if (failedTests > 0) {
            console.log('\n❌ Tests fallidos:');
            this.testResults
                .filter(r => !r.passed)
                .forEach(r => console.log(`  - ${r.name}: ${r.message}`));
        }

        console.log(`\n${failedTests === 0 ? '🎉' : '⚠️'} Tests del AudioSystem ${failedTests === 0 ? 'completados exitosamente' : 'completados con errores'}\n`);
    }
}

function runAudioSystemTests() {
    const tester = new AudioSystemTest();
    return tester.runAllTests();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AudioSystemTest, runAudioSystemTests };
}
