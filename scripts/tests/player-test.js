/**
 * Flappy Kiro - Player Unit Tests
 * Tests unitarios para la clase Player
 */

// Mock dependencies for testing
class MockAssetManager {
    getImage(name) {
        // Create a mock image
        const mockImage = {
            width: 32,
            height: 32,
            src: 'mock-image'
        };
        return mockImage;
    }
}

class MockRenderer {
    constructor() {
        this.drawCalls = [];
    }
    
    drawSprite(sprite, x, y, width, height) {
        this.drawCalls.push({
            type: 'sprite',
            sprite,
            x, y, width, height
        });
    }
    
    drawRectangle(x, y, width, height, color) {
        this.drawCalls.push({
            type: 'rectangle',
            x, y, width, height, color
        });
    }
    
    clear() {
        this.drawCalls = [];
    }
}

// Test suite
function runPlayerTests() {
    console.log('🧪 Ejecutando tests del Player...');
    
    let testsPassed = 0;
    let totalTests = 0;
    
    function test(name, testFn) {
        totalTests++;
        try {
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
    
    // Test 1: Player creation
    test('Player se crea correctamente', () => {
        const player = new Player(100, 200);
        
        assertEqual(player.position.x, 100, 'Posición X inicial');
        assertEqual(player.position.y, 200, 'Posición Y inicial');
        assertEqual(player.size.x, 32, 'Tamaño X debe ser 32');
        assertEqual(player.size.y, 32, 'Tamaño Y debe ser 32');
        assertTrue(player.isAlive, 'Player debe estar vivo inicialmente');
        assertTrue(player.canJump, 'Player debe poder saltar inicialmente');
    });
    
    // Test 2: Physics component initialization
    test('Componente de física se inicializa correctamente', () => {
        const player = new Player(50, 100);
        
        assertEqual(player.physics.position.x, 50, 'Posición física X');
        assertEqual(player.physics.position.y, 100, 'Posición física Y');
        assertEqual(player.physics.velocity.x, GameConfig.HORIZONTAL_SPEED, 'Velocidad horizontal inicial');
        assertEqual(player.physics.velocity.y, 0, 'Velocidad vertical inicial');
        assertEqual(player.physics.mass, 1.0, 'Masa del player');
    });
    
    // Test 3: Jump mechanics
    test('Mecánica de salto funciona correctamente', () => {
        const player = new Player();
        const initialVelocityY = player.physics.velocity.y;
        
        player.jump();
        
        assertEqual(player.physics.velocity.y, GameConfig.JUMP_FORCE, 'Velocidad Y después del salto');
    });
    
    // Test 4: Jump when dead
    test('No puede saltar cuando está muerto', () => {
        const player = new Player();
        player.die('test');
        
        const velocityBeforeJump = player.physics.velocity.y;
        player.jump();
        
        assertEqual(player.physics.velocity.y, velocityBeforeJump, 'Velocidad no debe cambiar si está muerto');
    });
    
    // Test 5: Horizontal movement constant
    test('Velocidad horizontal se mantiene constante', () => {
        const player = new Player();
        
        // Simulate multiple updates
        for (let i = 0; i < 10; i++) {
            player.update(1.0);
            assertEqual(player.physics.velocity.x, GameConfig.HORIZONTAL_SPEED, `Velocidad horizontal en frame ${i}`);
        }
    });
    
    // Test 6: Float animation
    test('Animación de flotación se actualiza', () => {
        const player = new Player();
        const initialTime = player.floatAnimation.time;
        
        player.update(1.0);
        
        assertTrue(player.floatAnimation.time > initialTime, 'Tiempo de animación debe incrementar');
        assertTrue(Math.abs(player.renderOffset.y) <= player.floatAnimation.amplitude, 'Offset Y dentro de amplitud');
    });
    
    // Test 7: Collider bounds update
    test('Bounds del collider se actualizan con la posición', () => {
        const player = new Player(100, 200);
        player.position.set(150, 250);
        player.updateColliderBounds();
        
        assertEqual(player.collider.bounds.x, 150, 'Bounds X');
        assertEqual(player.collider.bounds.y, 250, 'Bounds Y');
        assertEqual(player.collider.bounds.width, 32, 'Bounds width');
        assertEqual(player.collider.bounds.height, 32, 'Bounds height');
    });
    
    // Test 8: Death handling
    test('Manejo de muerte funciona correctamente', () => {
        const player = new Player();
        assertTrue(player.isAlive, 'Inicialmente vivo');
        
        player.die('test');
        
        assertFalse(player.isAlive, 'Debe estar muerto después de die()');
        assertFalse(player.canJump, 'No debe poder saltar después de morir');
    });
    
    // Test 9: Reset functionality
    test('Reset restaura el estado inicial', () => {
        const player = new Player();
        
        // Modify player state
        player.jump();
        player.die('test');
        player.position.set(500, 400);
        
        // Reset
        player.reset(100, 300);
        
        assertEqual(player.position.x, 100, 'Posición X después de reset');
        assertEqual(player.position.y, 300, 'Posición Y después de reset');
        assertTrue(player.isAlive, 'Debe estar vivo después de reset');
        assertTrue(player.canJump, 'Debe poder saltar después de reset');
        assertEqual(player.physics.velocity.y, 0, 'Velocidad Y debe ser 0 después de reset');
    });
    
    // Test 10: Asset initialization
    test('Inicialización con assets funciona', () => {
        const player = new Player();
        const mockAssetManager = new MockAssetManager();
        
        player.init(mockAssetManager);
        
        assertTrue(player.sprite !== null, 'Sprite debe estar asignado');
        assertEqual(player.sprite.width, 32, 'Sprite width');
        assertEqual(player.sprite.height, 32, 'Sprite height');
    });
    
    // Test 11: Rendering
    test('Renderizado funciona correctamente', () => {
        const player = new Player(100, 200);
        const mockAssetManager = new MockAssetManager();
        const mockRenderer = new MockRenderer();
        
        player.init(mockAssetManager);
        player.render(mockRenderer);
        
        assertTrue(mockRenderer.drawCalls.length > 0, 'Debe haber llamadas de renderizado');
        
        const spriteCall = mockRenderer.drawCalls.find(call => call.type === 'sprite');
        assertTrue(spriteCall !== undefined, 'Debe haber una llamada drawSprite');
    });
    
    // Test 12: Debug rendering
    test('Renderizado de debug funciona cuando está habilitado', () => {
        const player = new Player(100, 200);
        const mockAssetManager = new MockAssetManager();
        const mockRenderer = new MockRenderer();
        
        // Enable debug
        GameConfig.DEBUG_DRAW_HITBOXES = true;
        
        player.init(mockAssetManager);
        player.render(mockRenderer);
        
        const rectangleCall = mockRenderer.drawCalls.find(call => call.type === 'rectangle');
        assertTrue(rectangleCall !== undefined, 'Debe haber una llamada drawRectangle en modo debug');
        
        // Disable debug
        GameConfig.DEBUG_DRAW_HITBOXES = false;
    });
    
    // Test 13: Center position calculation
    test('Cálculo de posición central es correcto', () => {
        const player = new Player(100, 200);
        const center = player.getCenter();
        
        assertEqual(center.x, 116, 'Centro X (100 + 32/2)');
        assertEqual(center.y, 216, 'Centro Y (200 + 32/2)');
    });
    
    // Test 14: Velocity getters and setters
    test('Getters y setters de velocidad funcionan', () => {
        const player = new Player();
        const newVelocity = new Vector2(10, -5);
        
        player.setVelocity(newVelocity);
        const retrievedVelocity = player.getVelocity();
        
        assertEqual(retrievedVelocity.x, 10, 'Velocidad X establecida');
        assertEqual(retrievedVelocity.y, -5, 'Velocidad Y establecida');
    });
    
    // Test 15: Force application
    test('Aplicación de fuerzas funciona', () => {
        const player = new Player();
        const force = new Vector2(0, -10);
        const initialAcceleration = player.physics.acceleration.clone();
        
        player.applyForce(force);
        
        assertTrue(player.physics.acceleration.y < initialAcceleration.y, 'Aceleración Y debe cambiar');
    });
    
    // Summary
    console.log(`\n📊 Resultados de los tests:`);
    console.log(`✅ Tests pasados: ${testsPassed}/${totalTests}`);
    console.log(`❌ Tests fallidos: ${totalTests - testsPassed}/${totalTests}`);
    
    if (testsPassed === totalTests) {
        console.log('🎉 ¡Todos los tests pasaron!');
    } else {
        console.log('⚠️  Algunos tests fallaron. Revisar implementación.');
    }
    
    return {
        passed: testsPassed,
        total: totalTests,
        success: testsPassed === totalTests
    };
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runPlayerTests };
}

// Auto-run tests if this script is loaded directly
if (typeof window !== 'undefined') {
    window.runPlayerTests = runPlayerTests;
}