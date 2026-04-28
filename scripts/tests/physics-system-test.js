/**
 * Flappy Kiro - Physics System Tests
 * Tests unitarios para el sistema de física
 */

/**
 * Suite de tests para PhysicsSystem
 */
class PhysicsSystemTest {
    constructor() {
        this.testResults = [];
        this.physicsSystem = null;
    }

    /**
     * Ejecuta todos los tests
     */
    runAllTests() {
        console.log('🧪 Ejecutando tests del PhysicsSystem...');
        
        this.setUp();
        
        // Tests básicos
        this.testSystemCreation();
        this.testEntityRegistration();
        this.testGravityApplication();
        this.testTerminalVelocity();
        this.testForceApplication();
        this.testImpulseApplication();
        this.testEntityUpdate();
        this.testParameterConfiguration();
        this.testStaticMethods();
        
        this.tearDown();
        this.printResults();
        
        return this.testResults.every(result => result.passed);
    }

    setUp() {
        this.physicsSystem = new PhysicsSystem();
    }

    tearDown() {
        this.physicsSystem = null;
    }

    /**
     * Registra el resultado de un test
     */
    recordTest(name, passed, message = '') {
        this.testResults.push({ name, passed, message });
        const status = passed ? '✅' : '❌';
        console.log(`${status} ${name}${message ? ': ' + message : ''}`);
    }

    /**
     * Test: Creación del sistema
     */
    testSystemCreation() {
        const passed = this.physicsSystem instanceof PhysicsSystem &&
                      this.physicsSystem.gravity === GameConfig.GRAVITY &&
                      this.physicsSystem.maxFallSpeed === GameConfig.MAX_FALL_SPEED &&
                      this.physicsSystem.getEntityCount() === 0;
        
        this.recordTest('System Creation', passed, 
            passed ? '' : 'Sistema no se creó correctamente');
    }

    /**
     * Test: Registro y desregistro de entidades
     */
    testEntityRegistration() {
        const entity = PhysicsSystem.createPhysicsComponent(100, 100);
        
        // Test agregar entidad
        this.physicsSystem.addEntity(entity);
        let passed = this.physicsSystem.getEntityCount() === 1 && 
                    this.physicsSystem.hasEntity(entity);
        
        if (!passed) {
            this.recordTest('Entity Registration - Add', false, 'No se pudo agregar entidad');
            return;
        }

        // Test remover entidad
        this.physicsSystem.removeEntity(entity);
        passed = this.physicsSystem.getEntityCount() === 0 && 
                !this.physicsSystem.hasEntity(entity);
        
        this.recordTest('Entity Registration', passed, 
            passed ? '' : 'No se pudo remover entidad correctamente');
    }

    /**
     * Test: Aplicación de gravedad
     */
    testGravityApplication() {
        const entity = PhysicsSystem.createPhysicsComponent(0, 0);
        const initialAccelY = entity.acceleration.y;
        
        this.physicsSystem.applyGravity(entity);
        
        const passed = entity.acceleration.y === initialAccelY + GameConfig.GRAVITY;
        this.recordTest('Gravity Application', passed,
            passed ? '' : `Esperado: ${initialAccelY + GameConfig.GRAVITY}, Actual: ${entity.acceleration.y}`);
    }

    /**
     * Test: Límite de velocidad terminal
     */
    testTerminalVelocity() {
        const entity = PhysicsSystem.createPhysicsComponent(0, 0);
        entity.velocity.y = 20; // Velocidad mayor al límite
        
        this.physicsSystem.limitFallSpeed(entity);
        
        const passed = entity.velocity.y === GameConfig.MAX_FALL_SPEED;
        this.recordTest('Terminal Velocity Limit', passed,
            passed ? '' : `Esperado: ${GameConfig.MAX_FALL_SPEED}, Actual: ${entity.velocity.y}`);
    }

    /**
     * Test: Aplicación de fuerzas
     */
    testForceApplication() {
        const entity = PhysicsSystem.createPhysicsComponent(0, 0);
        const force = new Vector2(10, -5);
        const initialAccel = entity.acceleration.clone();
        
        this.physicsSystem.applyForce(entity, force);
        
        const expectedAccel = initialAccel.add(force.divide(entity.mass));
        const passed = entity.acceleration.equals(expectedAccel, 0.001);
        
        this.recordTest('Force Application', passed,
            passed ? '' : `Aceleración no se aplicó correctamente`);
    }

    /**
     * Test: Aplicación de impulsos
     */
    testImpulseApplication() {
        const entity = PhysicsSystem.createPhysicsComponent(0, 0);
        const impulse = new Vector2(0, -12); // Impulso de salto
        const initialVelocity = entity.velocity.clone();
        
        this.physicsSystem.applyImpulse(entity, impulse);
        
        const expectedVelocity = initialVelocity.add(impulse.divide(entity.mass));
        const passed = entity.velocity.equals(expectedVelocity, 0.001);
        
        this.recordTest('Impulse Application', passed,
            passed ? '' : `Velocidad no se aplicó correctamente`);
    }

    /**
     * Test: Actualización de entidad
     */
    testEntityUpdate() {
        const entity = PhysicsSystem.createPhysicsComponent(0, 0);
        const initialPosition = entity.position.clone();
        const deltaTime = 1.0;
        
        this.physicsSystem.addEntity(entity);
        this.physicsSystem.update(deltaTime);
        
        // Después de un frame, la entidad debería haber caído por gravedad
        const passed = entity.position.y > initialPosition.y &&
                      entity.velocity.y > 0 &&
                      entity.acceleration.x === 0 && entity.acceleration.y === 0; // Reset después del update
        
        this.recordTest('Entity Update', passed,
            passed ? '' : 'Entidad no se actualizó correctamente');
    }

    /**
     * Test: Configuración de parámetros
     */
    testParameterConfiguration() {
        const newGravity = 1.2;
        const newMaxFallSpeed = 20;
        
        this.physicsSystem.setGravity(newGravity);
        this.physicsSystem.setMaxFallSpeed(newMaxFallSpeed);
        
        const params = this.physicsSystem.getPhysicsParams();
        const passed = params.gravity === newGravity && 
                      params.maxFallSpeed === newMaxFallSpeed;
        
        this.recordTest('Parameter Configuration', passed,
            passed ? '' : 'Parámetros no se configuraron correctamente');
    }

    /**
     * Test: Métodos estáticos
     */
    testStaticMethods() {
        // Test createPhysicsComponent
        const component = PhysicsSystem.createPhysicsComponent(50, 75, 2.0);
        let passed = component.position.x === 50 && 
                    component.position.y === 75 && 
                    component.mass === 2.0;
        
        if (!passed) {
            this.recordTest('Static Methods - createPhysicsComponent', false, 
                'createPhysicsComponent no funciona correctamente');
            return;
        }

        // Test applyGravityToVelocity
        const velocity = new Vector2(5, 10);
        const newVelocity = PhysicsSystem.applyGravityToVelocity(velocity);
        passed = newVelocity.y === Math.min(velocity.y + GameConfig.GRAVITY, GameConfig.MAX_FALL_SPEED);
        
        this.recordTest('Static Methods', passed,
            passed ? '' : 'applyGravityToVelocity no funciona correctamente');
    }

    /**
     * Imprime el resumen de resultados
     */
    printResults() {
        const totalTests = this.testResults.length;
        const passedTests = this.testResults.filter(r => r.passed).length;
        const failedTests = totalTests - passedTests;
        
        console.log('\n📊 Resumen de Tests del PhysicsSystem:');
        console.log(`✅ Pasaron: ${passedTests}/${totalTests}`);
        console.log(`❌ Fallaron: ${failedTests}/${totalTests}`);
        
        if (failedTests > 0) {
            console.log('\n❌ Tests fallidos:');
            this.testResults
                .filter(r => !r.passed)
                .forEach(r => console.log(`  - ${r.name}: ${r.message}`));
        }
        
        console.log(`\n${failedTests === 0 ? '🎉' : '⚠️'} Tests del PhysicsSystem ${failedTests === 0 ? 'completados exitosamente' : 'completados con errores'}\n`);
    }
}

// Función para ejecutar los tests
function runPhysicsSystemTests() {
    const tester = new PhysicsSystemTest();
    return tester.runAllTests();
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PhysicsSystemTest, runPhysicsSystemTests };
}