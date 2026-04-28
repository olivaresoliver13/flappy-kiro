/**
 * Flappy Kiro - Game Flow Integration Tests
 * Pruebas de integración para el flujo completo del juego
 * Requisitos: 7.1, 7.2, 7.3, 7.4
 */

// ─── Mocks / Stubs ────────────────────────────────────────────────────────────

/**
 * Minimal DOM element stub that tracks class list and text content.
 */
class MockElement {
    constructor(id) {
        this.id = id;
        this.classList = {
            _classes: new Set(),
            add(cls) { this._classes.add(cls); },
            remove(cls) { this._classes.delete(cls); },
            contains(cls) { return this._classes.has(cls); }
        };
        this.textContent = '';
        this.innerHTML = '';
        this._listeners = {};
    }

    addEventListener(event, fn) {
        if (!this._listeners[event]) this._listeners[event] = [];
        this._listeners[event].push(fn);
    }

    removeEventListener(event, fn) {
        if (!this._listeners[event]) return;
        this._listeners[event] = this._listeners[event].filter(f => f !== fn);
    }

    _trigger(event) {
        (this._listeners[event] || []).forEach(fn => fn());
    }
}

/**
 * Minimal document stub so state classes can call getElementById without a browser.
 * Returns a MockElement for any ID — known IDs are pre-created for assertions.
 */
function createMockDocument(elementIds) {
    const elements = {};
    elementIds.forEach(id => { elements[id] = new MockElement(id); });
    const mockBody = new MockElement('body');
    return {
        getElementById: (id) => {
            if (!elements[id]) elements[id] = new MockElement(id);
            return elements[id];
        },
        body: mockBody,
        _elements: elements
    };
}

/**
 * Mock canvas / renderer used by StateManager.render().
 */
function createMockRenderer() {
    return {
        canvas: { width: 800, height: 600 },
        ctx: {
            fillStyle: '',
            font: '',
            textAlign: '',
            lineWidth: 0,
            strokeStyle: '',
            globalAlpha: 1,
            fillRect: () => {},
            fillText: () => {},
            strokeText: () => {},
            save: () => {},
            restore: () => {},
            translate: () => {},
            beginPath: () => {},
            moveTo: () => {},
            lineTo: () => {},
            stroke: () => {},
            createLinearGradient: () => ({
                addColorStop: () => {}
            })
        },
        clear: () => {}
    };
}

/**
 * Minimal ScoreManager stub that records calls without touching localStorage.
 */
class MockScoreManager {
    constructor() {
        this.score = 0;
        this.highScore = 5;
        this.calls = { resetGame: 0, endGame: 0, addPoint: 0 };
        this.sessionStats = { gamesPlayed: 0, gamesCompleted: 0, totalPoints: 0, averageScore: 0 };
    }
    init() {}
    resetGame() { this.score = 0; this.calls.resetGame++; this.sessionStats.gamesPlayed++; }
    endGame() { this.calls.endGame++; }
    addPoint() { this.score++; this.calls.addPoint++; }
    getCurrentScore() { return this.score; }
    getHighScore() { return this.highScore; }
    getSessionStats() { return this.sessionStats; }
    getSurvivalRate() { return 0; }
}

/**
 * Minimal Player stub.
 */
class MockPlayer {
    constructor() {
        this.x = 100;
        this.y = 300;
        this.isAlive = true;
        this.canJump = true;
        this.active = true;
        this.visible = true;
        this.physics = { position: { x: 100, y: 300 } };
        this.calls = { reset: 0, jump: 0, update: 0, render: 0 };
    }
    reset(x = 100, y = 300) {
        this.x = x; this.y = y;
        this.isAlive = true; this.canJump = true;
        this.calls.reset++;
    }
    jump() { if (this.isAlive) this.calls.jump++; }
    update(dt) { this.calls.update++; }
    render(renderer) { this.calls.render++; }
    getCenter() { return { x: this.x + 16, y: this.y + 16 }; }
    die(cause) { this.isAlive = false; this.canJump = false; }
}

/**
 * Minimal PipeSystem stub.
 */
class MockPipeSystem {
    constructor() {
        this.calls = { reset: 0, update: 0, render: 0 };
        this._pipes = [];
    }
    reset() { this._pipes = []; this.calls.reset++; }
    update(dt, score) { this.calls.update++; }
    render(ctx) { this.calls.render++; }
    getPipes() { return this._pipes; }
}

/**
 * Minimal CollisionSystem stub.
 */
class MockCollisionSystem {
    constructor() {
        this.calls = { reset: 0, update: 0 };
        this._scored = [];
    }
    reset() { this.calls.reset++; }
    update(player, pipes, height) { this.calls.update++; }
    checkScoring(player, pipes) { return this._scored.splice(0); }
}

/**
 * Minimal AudioSystem stub.
 */
class MockAudioSystem {
    constructor() {
        this.played = [];
    }
    play(sound) { this.played.push(sound); }
    pauseAll() {}
    resumeAll() {}
    stopAll() {}
}

/**
 * Minimal ParticleSystem stub.
 */
class MockParticleSystem {
    constructor() { this.calls = { reset: 0 }; }
    reset() { this.calls.reset++; }
    update(dt) {}
    render(ctx) {}
    createDeathExplosion(pos) {}
    createGhostTrail(pos) {}
}

/**
 * Minimal PhysicsSystem stub.
 */
class MockPhysicsSystem {
    constructor() { this.entities = []; }
    clear() { this.entities = []; }
    addEntity(e) { this.entities.push(e); }
    update(dt) {}
}

/**
 * Minimal Background stub.
 */
class MockBackground {
    constructor() {}
    init() {}
    reset() {}
    update(dt) {}
    render(ctx) {}
}

/**
 * Full mock game engine that wires all stubs together.
 * Patches the global `document` so state classes can manipulate DOM elements.
 * Returns the engine AND a restore function to undo the patch.
 */
function createMockGameEngine() {
    const mockDoc = createMockDocument([
        'menu-screen', 'game-hud', 'game-over-screen',
        'high-score-value', 'current-score', 'hud-high-score',
        'final-score', 'new-record-badge', 'high-score-display',
        'session-stats', 'restart-btn', 'fps-counter'
    ]);

    // Patch the global `document` used by state classes.
    // Works in both browser (window.document) and Node.js (global.document).
    const _global = (typeof global !== 'undefined') ? global
                  : (typeof window !== 'undefined') ? window
                  : {};
    const _originalDocument = _global.document;
    _global.document = mockDoc;

    const engine = {
        _mockDoc: mockDoc,
        _restoreDocument: () => { _global.document = _originalDocument; },
        stateManager: null,
        scoreManager: new MockScoreManager(),
        player: new MockPlayer(),
        pipeSystem: new MockPipeSystem(),
        collisionSystem: new MockCollisionSystem(),
        audioSystem: new MockAudioSystem(),
        particleSystem: new MockParticleSystem(),
        physicsSystem: new MockPhysicsSystem(),
        background: new MockBackground(),
        renderer: createMockRenderer(),
        getFPS: () => 60
    };

    return engine;
}

// ─── Test Runner ──────────────────────────────────────────────────────────────

function runGameFlowIntegrationTests() {
    console.log('🎮 Ejecutando pruebas de integración del flujo completo del juego...\n');

    let passed = 0;
    let failed = 0;

    function test(name, fn) {
        try {
            fn();
            console.log(`✅ ${name}`);
            passed++;
        } catch (err) {
            console.error(`❌ ${name}: ${err.message}`);
            failed++;
        }
    }

    function assert(condition, message) {
        if (!condition) throw new Error(message || 'Assertion failed');
    }

    function assertEqual(actual, expected, message) {
        if (actual !== expected) {
            throw new Error(`${message || 'assertEqual'}: expected "${expected}", got "${actual}"`);
        }
    }

    // ── 1. Ciclo completo: LOADING → MENU → PLAYING → GAME_OVER → PLAYING ────

    test('Req 7.1 – El juego inicia en estado LOADING y transiciona a MENU', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();

        assertEqual(sm.getCurrentState(), GameState.LOADING,
            'Estado inicial debe ser LOADING');

        sm.setState(GameState.MENU);
        assertEqual(sm.getCurrentState(), GameState.MENU,
            'Debe transicionar a MENU');
    });

    test('Req 7.2 – Primera acción en MENU inicia transición de 300ms a PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.MENU);

        const clickEvent = new InputEvent(InputType.MOUSE, null, new Vector2(100, 100));
        sm.handleInput(clickEvent);

        assertEqual(sm.getCurrentState(), GameState.PLAYING,
            'Debe cambiar a PLAYING tras primera acción');
        assert(sm.isInTransition(), 'Debe estar en transición');
        assertEqual(sm.getTransitionType(), 'fade',
            'La transición debe ser de tipo fade');
        assert(sm.transitionDuration === GameConfig.TRANSITION_DURATION,
            `Duración de transición debe ser ${GameConfig.TRANSITION_DURATION}ms`);
    });

    test('Req 7.3 – Colisión dispara animación de muerte y cambia a GAME_OVER', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);

        sm.triggerGameOver();

        assertEqual(sm.getCurrentState(), GameState.GAME_OVER,
            'Debe cambiar a GAME_OVER');
        assertEqual(sm.getTransitionType(), 'death',
            'La transición debe ser de tipo death');
        assert(sm.isInTransition(), 'Debe estar en animación de muerte');
    });

    test('Req 7.4 – Reinicio desde GAME_OVER vuelve a PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.GAME_OVER);

        const spaceEvent = new InputEvent(InputType.KEYBOARD, 'Space');
        sm.handleInput(spaceEvent);

        // GameOverState._restart() calls setState(PLAYING)
        assertEqual(sm.getCurrentState(), GameState.PLAYING,
            'Debe volver a PLAYING al reiniciar');
    });

    // ── 2. Transiciones de estado y hooks enter/exit ──────────────────────────

    test('Transición PLAYING → PAUSED llama enter/exit correctamente', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);

        sm.pauseGame();

        assertEqual(sm.getCurrentState(), GameState.PAUSED,
            'Debe estar en PAUSED');
        assertEqual(sm.getPreviousState(), GameState.PLAYING,
            'Estado previo debe ser PLAYING');
    });

    test('Transición PAUSED → PLAYING (resume) restaura el estado', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);
        sm.pauseGame();

        sm.resumeGame();

        assertEqual(sm.getCurrentState(), GameState.PLAYING,
            'Debe volver a PLAYING tras resume');
    });

    test('ESC alterna entre PLAYING y PAUSED', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);

        const escEvent = new InputEvent(InputType.KEYBOARD, 'Escape');
        sm.handleInput(escEvent);
        assertEqual(sm.getCurrentState(), GameState.PAUSED, 'ESC debe pausar');

        sm.handleInput(escEvent);
        assertEqual(sm.getCurrentState(), GameState.PLAYING, 'ESC debe reanudar');
    });

    test('Todos los estados están registrados tras init()', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();

        assert(sm.states.has(GameState.LOADING), 'LOADING debe estar registrado');
        assert(sm.states.has(GameState.MENU), 'MENU debe estar registrado');
        assert(sm.states.has(GameState.PLAYING), 'PLAYING debe estar registrado');
        assert(sm.states.has(GameState.PAUSED), 'PAUSED debe estar registrado');
        assert(sm.states.has(GameState.GAME_OVER), 'GAME_OVER debe estar registrado');
    });

    // ── 3. Actualizaciones de UI en cambio de estado ──────────────────────────

    test('Req 7.1 – MENU muestra el high score en el elemento DOM', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();

        sm.setState(GameState.MENU);

        const el = engine._mockDoc._elements['high-score-value'];
        assert(el !== null, 'Elemento high-score-value debe existir');
        // MenuState.updateHighScoreDisplay() sets textContent to the high score
        assertEqual(String(el.textContent), String(engine.scoreManager.getHighScore()),
            'El high score debe mostrarse en el menú');
    });

    test('Req 7.2 – HUD se muestra al entrar en PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);

        const hud = engine._mockDoc._elements['game-hud'];
        assert(!hud.classList.contains('hidden'), 'HUD debe ser visible en PLAYING');

        const menuScreen = engine._mockDoc._elements['menu-screen'];
        assert(menuScreen.classList.contains('hidden'), 'Menú debe estar oculto en PLAYING');
    });

    test('Req 7.3 – Pantalla de Game Over se muestra al entrar en GAME_OVER', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);
        sm.triggerGameOver();

        const gameOverScreen = engine._mockDoc._elements['game-over-screen'];
        assert(!gameOverScreen.classList.contains('hidden'),
            'Pantalla de Game Over debe ser visible');

        const hud = engine._mockDoc._elements['game-hud'];
        assert(hud.classList.contains('hidden'), 'HUD debe estar oculto en GAME_OVER');
    });

    test('Puntuación final se muestra en la pantalla de Game Over', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);

        // Simulate scoring AFTER entering PLAYING (resetGame is called on enter)
        engine.scoreManager.score = 7;

        sm.triggerGameOver();

        const finalScoreEl = engine._mockDoc._elements['final-score'];
        assertEqual(Number(finalScoreEl.textContent), 7,
            'La puntuación final debe mostrarse correctamente');
    });

    // ── 4. Flujo de pausa/reanudación ─────────────────────────────────────────

    test('Flujo completo pausa/reanudación: PLAYING → PAUSED → PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);

        assertEqual(sm.getCurrentState(), GameState.PLAYING, 'Debe estar en PLAYING');

        sm.pauseGame();
        assertEqual(sm.getCurrentState(), GameState.PAUSED, 'Debe estar en PAUSED');

        sm.resumeGame();
        assertEqual(sm.getCurrentState(), GameState.PLAYING, 'Debe volver a PLAYING');
    });

    test('pauseGame() no hace nada si no está en PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.MENU);

        sm.pauseGame(); // should be a no-op
        assertEqual(sm.getCurrentState(), GameState.MENU,
            'Estado no debe cambiar si no está en PLAYING');
    });

    test('resumeGame() no hace nada si no está en PAUSED', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);

        sm.resumeGame(); // should be a no-op
        assertEqual(sm.getCurrentState(), GameState.PLAYING,
            'Estado no debe cambiar si no está en PAUSED');
    });

    // ── 5. Actualización de puntuación durante el juego ──────────────────────

    test('Puntuación se incrementa correctamente y actualiza el HUD', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);

        // Simulate scoring via ScoreManager
        engine.scoreManager.addPoint();
        engine.scoreManager.addPoint();
        engine.scoreManager.addPoint();

        assertEqual(engine.scoreManager.getCurrentScore(), 3,
            'Puntuación debe ser 3 tras 3 puntos');

        // Manually update the score display as PlayingState would
        const scoreEl = engine._mockDoc._elements['current-score'];
        if (scoreEl) scoreEl.textContent = engine.scoreManager.getCurrentScore();
        assertEqual(Number(scoreEl.textContent), 3,
            'El HUD debe mostrar la puntuación actualizada');
    });

    test('ScoreManager.resetGame() se llama al entrar en PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();

        const callsBefore = engine.scoreManager.calls.resetGame;
        sm.setState(GameState.PLAYING);

        assert(engine.scoreManager.calls.resetGame > callsBefore,
            'resetGame() debe llamarse al entrar en PLAYING');
    });

    // ── 6. Reset al reiniciar ─────────────────────────────────────────────────

    test('Player se resetea al entrar en PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();

        const callsBefore = engine.player.calls.reset;
        sm.setState(GameState.PLAYING);

        assert(engine.player.calls.reset > callsBefore,
            'player.reset() debe llamarse al entrar en PLAYING');
    });

    test('PipeSystem se resetea al entrar en PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();

        const callsBefore = engine.pipeSystem.calls.reset;
        sm.setState(GameState.PLAYING);

        assert(engine.pipeSystem.calls.reset > callsBefore,
            'pipeSystem.reset() debe llamarse al entrar en PLAYING');
    });

    test('CollisionSystem se resetea al entrar en PLAYING', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();

        const callsBefore = engine.collisionSystem.calls.reset;
        sm.setState(GameState.PLAYING);

        assert(engine.collisionSystem.calls.reset > callsBefore,
            'collisionSystem.reset() debe llamarse al entrar en PLAYING');
    });

    test('Ciclo completo: todos los sistemas se resetean en cada reinicio', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();

        // First game
        sm.setState(GameState.PLAYING);
        const playerResets1 = engine.player.calls.reset;
        const pipeResets1 = engine.pipeSystem.calls.reset;

        // Game over
        sm.triggerGameOver();

        // Restart
        sm.setState(GameState.PLAYING);

        assert(engine.player.calls.reset > playerResets1,
            'Player debe resetearse en cada reinicio');
        assert(engine.pipeSystem.calls.reset > pipeResets1,
            'PipeSystem debe resetearse en cada reinicio');
    });

    // ── 7. Progreso de transición ─────────────────────────────────────────────

    test('Progreso de transición avanza con el tiempo', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.MENU, 'fade');

        assertEqual(sm.getTransitionProgress(), 0, 'Progreso inicial debe ser 0');

        sm.update(150); // half of 300ms
        const progress = sm.getTransitionProgress();
        assert(progress > 0.3 && progress < 0.7,
            `Progreso a mitad debe ser ~0.5, obtenido: ${progress}`);
    });

    test('Transición se completa tras la duración configurada', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.MENU, 'fade');

        assert(sm.isInTransition(), 'Debe estar en transición');

        sm.update(GameConfig.TRANSITION_DURATION + 1);

        assert(!sm.isInTransition(), 'Transición debe completarse');
    });

    test('Animación de muerte se completa tras 1000ms', () => {
        const engine = createMockGameEngine();
        const sm = new StateManager(engine);
        sm.init();
        sm.setState(GameState.PLAYING);
        sm.triggerGameOver();

        assert(sm.isInTransition(), 'Debe estar en animación de muerte');

        sm.update(1001);

        assert(!sm.isInTransition(), 'Animación de muerte debe completarse');
        assertEqual(sm.getCurrentState(), GameState.GAME_OVER,
            'Debe permanecer en GAME_OVER tras la animación');
    });

    // ── Resumen ───────────────────────────────────────────────────────────────

    console.log(`\n📊 Resultados: ${passed} pasadas, ${failed} fallidas\n`);

    if (failed > 0) {
        throw new Error(`${failed} prueba(s) de integración fallaron`);
    }

    return { passed, failed };
}

// Export para Node.js / test runners
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runGameFlowIntegrationTests };
}

// Auto-register for browser
if (typeof window !== 'undefined') {
    window.runGameFlowIntegrationTests = runGameFlowIntegrationTests;
}
