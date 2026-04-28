/**
 * Flappy Kiro - InputManager Unit Tests
 * Tests unitarios para el sistema de manejo de entrada multi-plataforma
 */

// Mock dependencies for testing
class MockGameEngine {
    constructor() {
        this.currentState = GameState.MENU;
        this.stateManager = {
            handleInput: (inputEvent) => {
                this.lastInputEvent = inputEvent;
            }
        };
    }
    
    getCurrentState() {
        return this.currentState;
    }
    
    getCanvas() {
        return {
            getBoundingClientRect: () => ({
                left: 0,
                top: 0,
                width: 800,
                height: 600
            }),
            width: 800,
            height: 600
        };
    }
    
    pause() {
        this.currentState = GameState.PAUSED;
    }
    
    resume() {
        this.currentState = GameState.PLAYING;
    }
}

// Mock GameEvents for testing
class MockGameEvents {
    constructor() {
        this.events = [];
    }
    
    static emit(eventName, data = null) {
        if (!MockGameEvents.instance) {
            MockGameEvents.instance = new MockGameEvents();
        }
        MockGameEvents.instance.events.push({ eventName, data });
    }
    
    static getLastEvent() {
        if (!MockGameEvents.instance) return null;
        return MockGameEvents.instance.events[MockGameEvents.instance.events.length - 1];
    }
    
    static clear() {
        if (MockGameEvents.instance) {
            MockGameEvents.instance.events = [];
        }
    }
}

// Test suite
function runInputManagerTests() {
    console.log('🧪 Ejecutando tests del InputManager...');
    
    let testsPassed = 0;
    let totalTests = 0;
    
    function test(name, testFn) {
        totalTests++;
        try {
            // Setup
            MockGameEvents.clear();
            
            testFn();
            console.log(`✅ ${name}`);
            testsPassed++;
        } catch (error) {
            console.error(`❌ ${name}: ${error.message}`);
        }
    }
    
    function assertEqual(actual, expected, message = '') {
        if (actual !== expected) {
            throw new Error(`Expected ${expected}, got ${actual}. ${message}`);
        }
    }
    
    function assertTrue(condition, message = '') {
        if (!condition) {
            throw new Error(`Expected true, got false. ${message}`);
        }
    }
    
    function assertFalse(condition, message = '') {
        if (condition) {
            throw new Error(`Expected false, got true. ${message}`);
        }
    }
    
    // Mock global GameEvents
    const originalGameEvents = global.GameEvents;
    global.GameEvents = MockGameEvents;
    
    // Test 1: InputManager creation
    test('InputManager se crea correctamente', () => {
        const inputManager = new InputManager();
        
        assertTrue(inputManager.keys instanceof Set, 'Keys debe ser un Set');
        assertTrue(inputManager.touches instanceof Map, 'Touches debe ser un Map');
        assertTrue(Array.isArray(inputManager.inputEvents), 'InputEvents debe ser un array');
        assertFalse(inputManager.isMouseDown, 'Mouse no debe estar presionado inicialmente');
        assertFalse(inputManager.isTouchActive, 'Touch no debe estar activo inicialmente');
    });
    
    // Test 2: Initialization with game engine
    test('Inicialización con GameEngine funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        
        inputManager.init(mockEngine);
        
        assertEqual(inputManager.gameEngine, mockEngine, 'GameEngine debe estar asignado');
    });
    
    // Test 3: Keyboard input handling
    test('Manejo de entrada de teclado funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        inputManager.init(mockEngine);
        
        // Simulate spacebar press
        const keyEvent = {
            code: 'Space',
            preventDefault: () => {}
        };
        
        inputManager.handleKeyDown(keyEvent);
        
        assertTrue(inputManager.keys.has('Space'), 'Spacebar debe estar registrado');
        
        const lastEvent = MockGameEvents.getLastEvent();
        assertEqual(lastEvent.eventName, 'player-jump', 'Debe emitir evento player-jump');
    });
    
    // Test 4: Mouse input handling
    test('Manejo de entrada de mouse funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        inputManager.init(mockEngine);
        
        // Simulate mouse click
        const mouseEvent = {
            clientX: 400,
            clientY: 300,
            preventDefault: () => {}
        };
        
        inputManager.handleMouseDown(mouseEvent);
        
        assertTrue(inputManager.isMouseDown, 'Mouse debe estar presionado');
        assertEqual(inputManager.mousePosition.x, 400, 'Posición X del mouse');
        assertEqual(inputManager.mousePosition.y, 300, 'Posición Y del mouse');
        
        const lastEvent = MockGameEvents.getLastEvent();
        assertEqual(lastEvent.eventName, 'player-jump', 'Debe emitir evento player-jump');
    });
    
    // Test 5: Touch input handling
    test('Manejo de entrada táctil funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        inputManager.init(mockEngine);
        
        // Simulate touch event
        const touchEvent = {
            preventDefault: () => {},
            changedTouches: [{
                identifier: 1,
                clientX: 200,
                clientY: 150
            }]
        };
        
        inputManager.handleTouchStart(touchEvent);
        
        assertTrue(inputManager.isTouchActive, 'Touch debe estar activo');
        assertEqual(inputManager.touches.size, 1, 'Debe haber un touch registrado');
        
        const lastEvent = MockGameEvents.getLastEvent();
        assertEqual(lastEvent.eventName, 'player-jump', 'Debe emitir evento player-jump');
    });
    
    // Test 6: Input normalization
    test('Normalización de entrada funciona correctamente', () => {
        const inputManager = new InputManager();
        
        // Test keyboard input normalization
        const keyboardEvent = new InputEvent(InputType.KEYBOARD, 'Space');
        const normalizedKeyboard = inputManager.normalizeInputEvent(keyboardEvent);
        
        assertEqual(normalizedKeyboard.type, InputType.KEYBOARD, 'Tipo de entrada keyboard');
        assertTrue(normalizedKeyboard.isJump, 'Spacebar debe ser jump action');
        
        // Test mouse input normalization
        const mouseEvent = new InputEvent(InputType.MOUSE, null, new Vector2(100, 200));
        const normalizedMouse = inputManager.normalizeInputEvent(mouseEvent);
        
        assertEqual(normalizedMouse.type, InputType.MOUSE, 'Tipo de entrada mouse');
        assertTrue(normalizedMouse.isJump, 'Mouse click debe ser jump action');
        assertEqual(normalizedMouse.position.x, 100, 'Posición X del mouse normalizada');
    });
    
    // Test 7: Jump action detection
    test('Detección de acciones de salto funciona', () => {
        const inputManager = new InputManager();
        
        // Test keyboard jump
        const spaceEvent = new InputEvent(InputType.KEYBOARD, 'Space');
        assertTrue(inputManager.isJumpAction(spaceEvent), 'Spacebar debe ser jump action');
        
        const otherKeyEvent = new InputEvent(InputType.KEYBOARD, 'KeyA');
        assertFalse(inputManager.isJumpAction(otherKeyEvent), 'Otras teclas no deben ser jump action');
        
        // Test mouse jump
        const mouseEvent = new InputEvent(InputType.MOUSE);
        assertTrue(inputManager.isJumpAction(mouseEvent), 'Mouse click debe ser jump action');
        
        // Test touch jump
        const touchEvent = new InputEvent(InputType.TOUCH);
        assertTrue(inputManager.isJumpAction(touchEvent), 'Touch debe ser jump action');
    });
    
    // Test 8: Mobile detection
    test('Detección de dispositivos móviles funciona', () => {
        const inputManager = new InputManager();
        
        // Note: This test depends on the actual user agent, so we'll just check the method exists
        const isMobile = inputManager.isMobile();
        assertTrue(typeof isMobile === 'boolean', 'isMobile debe retornar boolean');
    });
    
    // Test 9: Key state tracking
    test('Seguimiento de estado de teclas funciona', () => {
        const inputManager = new InputManager();
        
        // Simulate key press
        inputManager.keys.add('Space');
        assertTrue(inputManager.isKeyPressed('Space'), 'Spacebar debe estar presionado');
        
        // Simulate key release
        inputManager.keys.delete('Space');
        assertFalse(inputManager.isKeyPressed('Space'), 'Spacebar no debe estar presionado');
    });
    
    // Test 10: Touch position calculation
    test('Cálculo de posición táctil funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        inputManager.init(mockEngine);
        
        const mockTouch = {
            clientX: 400,
            clientY: 300
        };
        
        const position = inputManager.getTouchPosition(mockTouch);
        
        assertEqual(position.x, 400, 'Posición X del touch');
        assertEqual(position.y, 300, 'Posición Y del touch');
    });
    
    // Test 11: Multiple touch handling
    test('Manejo de múltiples toques funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        inputManager.init(mockEngine);
        
        // Add multiple touches
        const touchEvent1 = {
            preventDefault: () => {},
            changedTouches: [{
                identifier: 1,
                clientX: 100,
                clientY: 200
            }]
        };
        
        const touchEvent2 = {
            preventDefault: () => {},
            changedTouches: [{
                identifier: 2,
                clientX: 300,
                clientY: 400
            }]
        };
        
        inputManager.handleTouchStart(touchEvent1);
        inputManager.handleTouchStart(touchEvent2);
        
        assertEqual(inputManager.getTouchCount(), 2, 'Debe haber 2 toques activos');
        
        const touch1 = inputManager.getTouch(1);
        const touch2 = inputManager.getTouch(2);
        
        assertTrue(touch1 !== undefined, 'Touch 1 debe existir');
        assertTrue(touch2 !== undefined, 'Touch 2 debe existir');
    });
    
    // Test 12: Input event forwarding
    test('Reenvío de eventos de entrada funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        inputManager.init(mockEngine);
        
        const inputEvent = new InputEvent(InputType.KEYBOARD, 'Space');
        inputManager.addInputEvent(inputEvent);
        
        assertTrue(mockEngine.lastInputEvent !== undefined, 'Evento debe ser reenviado al StateManager');
        assertEqual(mockEngine.lastInputEvent.type, InputType.KEYBOARD, 'Tipo de evento correcto');
    });
    
    // Test 13: Pause toggle functionality
    test('Funcionalidad de pausa funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        mockEngine.currentState = GameState.PLAYING;
        inputManager.init(mockEngine);
        
        inputManager.handlePauseToggle();
        
        assertEqual(mockEngine.currentState, GameState.PAUSED, 'Juego debe estar pausado');
    });
    
    // Test 14: Cleanup functionality
    test('Limpieza de recursos funciona', () => {
        const inputManager = new InputManager();
        const mockEngine = new MockGameEngine();
        inputManager.init(mockEngine);
        
        // Add some state
        inputManager.keys.add('Space');
        inputManager.touches.set(1, { id: 1 });
        inputManager.inputEvents.push(new InputEvent(InputType.KEYBOARD, 'Space'));
        
        inputManager.destroy();
        
        assertEqual(inputManager.keys.size, 0, 'Keys debe estar vacío');
        assertEqual(inputManager.touches.size, 0, 'Touches debe estar vacío');
        assertEqual(inputManager.inputEvents.length, 0, 'InputEvents debe estar vacío');
    });
    
    // Restore original GameEvents
    global.GameEvents = originalGameEvents;
    
    // Summary
    console.log(`\n📊 Resultados de los tests del InputManager:`);
    console.log(`✅ Tests pasados: ${testsPassed}/${totalTests}`);
    console.log(`❌ Tests fallidos: ${totalTests - testsPassed}/${totalTests}`);
    
    if (testsPassed === totalTests) {
        console.log('🎉 ¡Todos los tests del InputManager pasaron!');
    } else {
        console.log('⚠️  Algunos tests del InputManager fallaron. Revisar implementación.');
    }
    
    return {
        passed: testsPassed,
        total: totalTests,
        success: testsPassed === totalTests
    };
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runInputManagerTests };
}

// Auto-run tests if this script is loaded directly
if (typeof window !== 'undefined') {
    window.runInputManagerTests = runInputManagerTests;
}