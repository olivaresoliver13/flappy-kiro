/**
 * Flappy Kiro - Player Integration Tests
 * Tests de integración para verificar que Player funciona con PhysicsSystem
 */

function runPlayerIntegrationTests() {
    console.log('🔧 Ejecutando tests de integración del Player...');
    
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
        if (Math.abs(actual - expected) > 0.001) {
            throw new Error(`Expected ${expected}, got ${actual}. ${message}`);
        }
    }
    
    function assertTrue(condition, message = '') {
        if (!condition) {
            throw new Error(`Expected true, got false. ${message}`);
        }
    }
    
    // Test 1: Player integrates with PhysicsSystem
    test('Player se integra correctamente con PhysicsSystem', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        // Add player to physics system
        physicsSystem.addEntity(player.physics);
        
        assertTrue(physicsSystem.hasEntity(player.physics), 'Player debe estar en el sistema de física');
        assertEqual(physicsSystem.getEntityCount(), 1, 'Debe haber 1 entidad en el sistema');
    });
    
    // Test 2: Physics system applies gravity to player
    test('Sistema de física aplica gravedad al player', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        physicsSystem.addEntity(player.physics);
        
        const initialVelocityY = player.physics.velocity.y;
        
        // Update physics for one frame
        physicsSystem.update(1.0);
        
        assertTrue(player.physics.velocity.y > initialVelocityY, 'Velocidad Y debe incrementar por gravedad');
    });
    
    // Test 3: Player maintains horizontal speed through physics
    test('Player mantiene velocidad horizontal a través de la física', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        physicsSystem.addEntity(player.physics);
        
        // Update multiple frames
        for (let i = 0; i < 5; i++) {
            player.update(1.0); // This sets horizontal velocity
            physicsSystem.update(1.0);
            
            assertEqual(player.physics.velocity.x, GameConfig.HORIZONTAL_SPEED, 
                       `Velocidad horizontal debe mantenerse en frame ${i}`);
        }
    });
    
    // Test 4: Jump affects physics velocity
    test('Salto afecta la velocidad en el sistema de física', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        physicsSystem.addEntity(player.physics);
        
        // Let gravity affect the player first
        physicsSystem.update(1.0);
        
        const velocityBeforeJump = player.physics.velocity.y;
        player.jump();
        
        assertEqual(player.physics.velocity.y, GameConfig.JUMP_FORCE, 'Velocidad Y debe ser la fuerza de salto');
        assertTrue(player.physics.velocity.y < velocityBeforeJump, 'Velocidad Y debe ser menor (más negativa)');
    });
    
    // Test 5: Terminal velocity is enforced
    test('Velocidad terminal se aplica correctamente', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        physicsSystem.addEntity(player.physics);
        
        // Apply gravity for many frames to reach terminal velocity
        for (let i = 0; i < 50; i++) {
            physicsSystem.update(1.0);
        }
        
        assertTrue(player.physics.velocity.y <= GameConfig.MAX_FALL_SPEED, 
                  'Velocidad Y no debe exceder la velocidad terminal');
    });
    
    // Test 6: Position updates through physics
    test('Posición se actualiza a través del sistema de física', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        physicsSystem.addEntity(player.physics);
        
        const initialX = player.physics.position.x;
        const initialY = player.physics.position.y;
        
        // Update physics and player
        physicsSystem.update(1.0);
        player.update(1.0);
        
        assertTrue(player.physics.position.x > initialX, 'Posición X debe incrementar');
        assertTrue(player.position.x === player.physics.position.x, 'Posición del player debe sincronizar con física');
    });
    
    // Test 7: Float animation doesn't interfere with physics
    test('Animación de flotación no interfiere con la física', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        physicsSystem.addEntity(player.physics);
        
        // Update multiple times
        for (let i = 0; i < 10; i++) {
            const physicsY = player.physics.position.y;
            
            physicsSystem.update(1.0);
            player.update(1.0);
            
            // Physics position should not be affected by render offset
            assertTrue(player.position.y === player.physics.position.y, 
                      'Posición física no debe ser afectada por offset de renderizado');
        }
    });
    
    // Test 8: Multiple players in physics system
    test('Múltiples players en el sistema de física', () => {
        const physicsSystem = new PhysicsSystem();
        const player1 = new Player(100, 200);
        const player2 = new Player(200, 300);
        
        physicsSystem.addEntity(player1.physics);
        physicsSystem.addEntity(player2.physics);
        
        assertEqual(physicsSystem.getEntityCount(), 2, 'Debe haber 2 entidades');
        
        // Update physics
        physicsSystem.update(1.0);
        
        // Both players should be affected by gravity
        assertTrue(player1.physics.velocity.y > 0, 'Player 1 debe tener velocidad Y positiva');
        assertTrue(player2.physics.velocity.y > 0, 'Player 2 debe tener velocidad Y positiva');
    });
    
    // Test 9: Player removal from physics system
    test('Remoción del player del sistema de física', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        physicsSystem.addEntity(player.physics);
        assertEqual(physicsSystem.getEntityCount(), 1, 'Debe haber 1 entidad');
        
        physicsSystem.removeEntity(player.physics);
        assertEqual(physicsSystem.getEntityCount(), 0, 'No debe haber entidades después de remover');
    });
    
    // Test 10: Physics system reset affects player
    test('Reset del sistema de física afecta al player', () => {
        const physicsSystem = new PhysicsSystem();
        const player = new Player(100, 200);
        
        physicsSystem.addEntity(player.physics);
        physicsSystem.update(1.0); // Apply some physics
        
        physicsSystem.reset();
        
        assertEqual(physicsSystem.getEntityCount(), 0, 'No debe haber entidades después de reset');
        assertEqual(physicsSystem.gravity, GameConfig.GRAVITY, 'Gravedad debe volver al valor por defecto');
    });
    
    // Summary
    console.log(`\n📊 Resultados de los tests de integración:`);
    console.log(`✅ Tests pasados: ${testsPassed}/${totalTests}`);
    console.log(`❌ Tests fallidos: ${totalTests - testsPassed}/${totalTests}`);
    
    if (testsPassed === totalTests) {
        console.log('🎉 ¡Todos los tests de integración pasaron!');
    } else {
        console.log('⚠️  Algunos tests de integración fallaron. Revisar implementación.');
    }
    
    return {
        passed: testsPassed,
        total: totalTests,
        success: testsPassed === totalTests
    };
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runPlayerIntegrationTests };
}

// Auto-run tests if this script is loaded directly
if (typeof window !== 'undefined') {
    window.runPlayerIntegrationTests = runPlayerIntegrationTests;
}