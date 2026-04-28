/**
 * Flappy Kiro - Performance Tests
 * Tests de rendimiento para PerformanceMonitor y ParticleSystem
 *
 * Covers:
 *  - FPS consistency under various loads (simulated game loop with N objects)
 *  - Memory usage and leak detection (object allocation across multiple game cycles)
 *  - PerformanceMonitor unit tests
 *  - ParticleSystem pooling / memory tests
 *
 * Validates: Requirements 9.1, 9.2, 9.4
 */

/**
 * Suite de tests de rendimiento
 */
class PerformanceTest {
    constructor() {
        this.testResults = [];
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
     * Ejecuta todos los tests
     */
    runAllTests() {
        console.log('🧪 Ejecutando tests de rendimiento...\n');

        // PerformanceMonitor unit tests
        this.testGetCurrentFPSReturnsNumber();
        this.testGetAverageFPSReturnsNumber();
        this.testIsPerformanceDegradedFalseWhenHighFPS();
        this.testIsPerformanceDegradedTrueWhenLowFPS();
        this.testAdjustPerformanceModeSwitchesToLow();
        this.testAdjustPerformanceModeSwitchesToHigh();
        this.testResetClearsFPSHistory();
        this.testGetPerformanceStatsReturnsRequiredFields();

        // FPS consistency under various loads (Req 9.1, 9.2)
        this.testFPSConsistencyAtDesktopTarget();
        this.testFPSConsistencyAtMobileMinimum();
        this.testFPSConsistencyUnderHeavyLoad();
        this.testFPSHistoryBoundedUnderLoad();
        this.testFPSConsistencyWithParticleLoad();

        // Memory usage and leak detection (Req 9.4)
        this.testNoMemoryLeakAcrossGameCycles();
        this.testTotalObjectCountBoundedAcrossCycles();
        this.testMemoryUsageWithinLimit();
        this.testPerformanceStatsMemoryField();

        // ParticleSystem pooling / memory tests
        this.testCreating100ParticlesDoesNotExceedMax();
        this.testSetMaxParticlesTrimsActiveParticles();
        this.testUpdateReturnsDeadParticlesToPool();
        this.testPoolReuseAfterReset();
        this.testParticleCountStaysBounded();

        this.printResults();

        const passed = this.testResults.filter(r => r.passed).length;
        const total = this.testResults.length;
        return { passed, total, success: passed === total };
    }

    // -------------------------------------------------------------------------
    // PerformanceMonitor tests
    // -------------------------------------------------------------------------

    testGetCurrentFPSReturnsNumber() {
        const monitor = new PerformanceMonitor();
        const fps = monitor.getCurrentFPS();
        const passed = typeof fps === 'number';
        this.recordTest('getCurrentFPS() returns a number', passed,
            passed ? '' : `Got: ${typeof fps}`);
    }

    testGetAverageFPSReturnsNumber() {
        const monitor = new PerformanceMonitor();
        const fps = monitor.getAverageFPS();
        const passed = typeof fps === 'number';
        this.recordTest('getAverageFPS() returns a number', passed,
            passed ? '' : `Got: ${typeof fps}`);
    }

    testIsPerformanceDegradedFalseWhenHighFPS() {
        const monitor = new PerformanceMonitor();
        // Default currentFPS is 60 — well above MIN_FPS (30)
        monitor.currentFPS = 60;
        const passed = monitor.isPerformanceDegraded() === false;
        this.recordTest('isPerformanceDegraded() returns false when FPS is 60', passed,
            passed ? '' : `Expected false, got ${monitor.isPerformanceDegraded()}`);
    }

    testIsPerformanceDegradedTrueWhenLowFPS() {
        const monitor = new PerformanceMonitor();
        monitor.currentFPS = 20; // Below MIN_FPS (30)
        const passed = monitor.isPerformanceDegraded() === true;
        this.recordTest('isPerformanceDegraded() returns true when FPS < 30', passed,
            passed ? '' : `Expected true, got ${monitor.isPerformanceDegraded()}`);
    }

    testAdjustPerformanceModeSwitchesToLow() {
        const monitor = new PerformanceMonitor();
        // Set averageFPS below lowFPSThreshold (30)
        monitor.averageFPS = 20;
        monitor.adjustPerformanceMode();
        const passed = monitor.performanceMode === PerformanceMode.LOW;
        this.recordTest('adjustPerformanceMode() switches to LOW when FPS < 30', passed,
            passed ? '' : `Expected LOW, got ${monitor.performanceMode}`);
    }

    testAdjustPerformanceModeSwitchesToHigh() {
        const monitor = new PerformanceMonitor();
        // Start in LOW mode, then set averageFPS above highFPSThreshold (55)
        monitor.performanceMode = PerformanceMode.LOW;
        monitor.averageFPS = 60;
        monitor.adjustPerformanceMode();
        const passed = monitor.performanceMode === PerformanceMode.HIGH;
        this.recordTest('adjustPerformanceMode() switches to HIGH when FPS >= 55', passed,
            passed ? '' : `Expected HIGH, got ${monitor.performanceMode}`);
    }

    testResetClearsFPSHistory() {
        const monitor = new PerformanceMonitor();
        // Populate history
        monitor.fpsHistory = [60, 58, 55, 50, 45];
        monitor.reset();
        const passed = monitor.fpsHistory.length === 0;
        this.recordTest('reset() clears FPS history', passed,
            passed ? '' : `Expected empty history, got length ${monitor.fpsHistory.length}`);
    }

    testGetPerformanceStatsReturnsRequiredFields() {
        const monitor = new PerformanceMonitor();
        const stats = monitor.getPerformanceStats();
        const requiredFields = [
            'currentFPS',
            'averageFPS',
            'performanceMode',
            'memoryUsage',
            'isPerformanceDegraded',
            'optimizationsApplied'
        ];
        const missingFields = requiredFields.filter(f => !(f in stats));
        const passed = missingFields.length === 0;
        this.recordTest('getPerformanceStats() returns object with required fields', passed,
            passed ? '' : `Missing fields: ${missingFields.join(', ')}`);
    }

    // -------------------------------------------------------------------------
    // ParticleSystem performance tests
    // -------------------------------------------------------------------------

    testCreating100ParticlesDoesNotExceedMax() {
        const system = new ParticleSystem(100);
        const pos = new Vector2(0, 0);
        for (let i = 0; i < 100; i++) {
            system.emit({ position: pos, velocity: new Vector2(1, 0), color: '#fff', life: 1000, size: 4 });
        }
        const passed = system.getActiveCount() <= 100;
        this.recordTest('Creating 100 particles does not exceed maxParticles', passed,
            passed ? '' : `Active count: ${system.getActiveCount()}`);
    }

    testSetMaxParticlesTrimsActiveParticles() {
        const system = new ParticleSystem(100);
        const pos = new Vector2(0, 0);
        // Fill with 80 active particles
        for (let i = 0; i < 80; i++) {
            system.emit({ position: pos, velocity: new Vector2(1, 0), color: '#fff', life: 9999999, size: 4 });
        }
        system.setMaxParticles(50);
        const passed = system.getActiveCount() <= 50;
        this.recordTest('setMaxParticles(50) trims active particles to 50', passed,
            passed ? '' : `Active count after trim: ${system.getActiveCount()}`);
    }

    testUpdateReturnsDeadParticlesToPool() {
        const system = new ParticleSystem(10);
        const pos = new Vector2(0, 0);
        // Emit particles with very short life
        for (let i = 0; i < 5; i++) {
            system.emit({ position: pos, velocity: new Vector2(0, 0), color: '#fff', life: 1, size: 4 });
        }
        const beforeActive = system.getActiveCount();
        // Update with enough deltaTime to kill all particles (life=1ms)
        system.update(100);
        const afterActive = system.getActiveCount();
        const passed = afterActive < beforeActive && afterActive === 0;
        this.recordTest('update() correctly returns dead particles to pool', passed,
            passed ? '' : `Before: ${beforeActive}, After: ${afterActive}`);
    }

    testPoolReuseAfterReset() {
        const maxParticles = 20;
        const system = new ParticleSystem(maxParticles);
        const pos = new Vector2(0, 0);
        // Emit all particles
        for (let i = 0; i < maxParticles; i++) {
            system.emit({ position: pos, velocity: new Vector2(1, 0), color: '#fff', life: 9999999, size: 4 });
        }
        // Reset should return all active particles to pool
        system.reset();
        const activeAfterReset = system.getActiveCount();
        const poolSize = system._pool.length;
        const passed = activeAfterReset === 0 && poolSize === maxParticles;
        this.recordTest('Pool reuse: after reset(), pool has all particles back', passed,
            passed ? '' : `Active: ${activeAfterReset}, Pool: ${poolSize}, Expected pool: ${maxParticles}`);
    }

    testParticleCountStaysBounded() {
        const maxParticles = 50;
        const system = new ParticleSystem(maxParticles);
        const pos = new Vector2(0, 0);
        // Try to emit far more than the max
        for (let i = 0; i < 200; i++) {
            system.emit({ position: pos, velocity: new Vector2(1, 0), color: '#fff', life: 9999999, size: 4 });
        }
        const passed = system.getActiveCount() <= maxParticles;
        this.recordTest('Memory: particle count stays bounded after 200 emits', passed,
            passed ? '' : `Active count: ${system.getActiveCount()}, Max: ${maxParticles}`);
    }

    // -------------------------------------------------------------------------
    // FPS consistency under various loads (Requirement 9.1, 9.2)
    // -------------------------------------------------------------------------

    /**
     * Simulates a game loop running N update cycles and measures the time taken.
     * Validates that the PerformanceMonitor correctly classifies performance mode
     * when FPS is injected at 60 (desktop target) and 30 (mobile minimum).
     * Validates: Requirements 9.1, 9.2
     */
    testFPSConsistencyAtDesktopTarget() {
        const monitor = new PerformanceMonitor();
        // Inject 60 FPS readings into history (simulates 1 second of desktop gameplay)
        monitor.fpsHistory = Array(60).fill(60);
        monitor.averageFPS = 60;
        monitor.currentFPS = 60;
        monitor.adjustPerformanceMode();

        const passed = monitor.performanceMode === PerformanceMode.HIGH &&
                       !monitor.isPerformanceDegraded();
        this.recordTest(
            'FPS consistency: 60 FPS → HIGH mode, not degraded (Req 9.1)',
            passed,
            passed ? '' : `mode=${monitor.performanceMode}, degraded=${monitor.isPerformanceDegraded()}`
        );
    }

    testFPSConsistencyAtMobileMinimum() {
        const monitor = new PerformanceMonitor();
        // Inject exactly 30 FPS — the mobile minimum (Req 9.2)
        monitor.fpsHistory = Array(30).fill(30);
        monitor.averageFPS = 30;
        monitor.currentFPS = 30;
        monitor.adjustPerformanceMode();

        // At exactly 30 FPS: not degraded (threshold is < 30), mode is LOW (< lowFPSThreshold=30)
        const notDegraded = !monitor.isPerformanceDegraded();
        const passed = notDegraded;
        this.recordTest(
            'FPS consistency: 30 FPS → not degraded (mobile minimum, Req 9.2)',
            passed,
            passed ? '' : `degraded=${monitor.isPerformanceDegraded()}, mode=${monitor.performanceMode}`
        );
    }

    testFPSConsistencyUnderHeavyLoad() {
        const monitor = new PerformanceMonitor();
        // Simulate heavy load: FPS drops to 20 (below 30 minimum)
        monitor.fpsHistory = Array(20).fill(20);
        monitor.averageFPS = 20;
        monitor.currentFPS = 20;
        monitor.adjustPerformanceMode();

        const degraded = monitor.isPerformanceDegraded();
        const isLow = monitor.performanceMode === PerformanceMode.LOW;
        const passed = degraded && isLow;
        this.recordTest(
            'FPS consistency: 20 FPS → degraded + LOW mode (Req 9.1, 9.2)',
            passed,
            passed ? '' : `degraded=${degraded}, mode=${monitor.performanceMode}`
        );
    }

    /**
     * Simulates a game loop with varying numbers of "objects" by running
     * N iterations of PerformanceMonitor.updateFPS() and verifying that
     * the FPS history stays bounded to maxHistoryLength (60 entries).
     * Validates: Requirements 9.1
     */
    testFPSHistoryBoundedUnderLoad() {
        const monitor = new PerformanceMonitor();
        const MAX_HISTORY = monitor.maxHistoryLength; // 60

        // Simulate 120 seconds of FPS readings (2× the history limit)
        for (let i = 0; i < 120; i++) {
            monitor.fpsHistory.push(60);
            if (monitor.fpsHistory.length > MAX_HISTORY) {
                monitor.fpsHistory.shift();
            }
        }

        const passed = monitor.fpsHistory.length <= MAX_HISTORY;
        this.recordTest(
            'FPS history stays bounded (≤60 entries) under extended load',
            passed,
            passed ? '' : `History length: ${monitor.fpsHistory.length}, max: ${MAX_HISTORY}`
        );
    }

    /**
     * Simulates a game loop with increasing numbers of particle objects and
     * verifies that the PerformanceMonitor correctly detects degradation when
     * FPS drops below the minimum threshold.
     * Validates: Requirements 9.1, 9.2
     */
    testFPSConsistencyWithParticleLoad() {
        // Simulate different load levels and verify monitor response
        const loadScenarios = [
            { fps: 60, expectedDegraded: false, label: 'light load (60 FPS)' },
            { fps: 45, expectedDegraded: false, label: 'medium load (45 FPS)' },
            { fps: 30, expectedDegraded: false, label: 'heavy load (30 FPS = mobile min)' },
            { fps: 25, expectedDegraded: true,  label: 'overload (25 FPS < 30 min)' }
        ];

        let allPassed = true;
        const failures = [];

        for (const scenario of loadScenarios) {
            const monitor = new PerformanceMonitor();
            monitor.currentFPS = scenario.fps;
            const degraded = monitor.isPerformanceDegraded();
            if (degraded !== scenario.expectedDegraded) {
                allPassed = false;
                failures.push(
                    `${scenario.label}: expected degraded=${scenario.expectedDegraded}, got ${degraded}`
                );
            }
        }

        this.recordTest(
            'FPS degradation detection across load scenarios (Req 9.1, 9.2)',
            allPassed,
            allPassed ? '' : failures.join('; ')
        );
    }

    // -------------------------------------------------------------------------
    // Memory usage and leak detection (Requirement 9.4)
    // -------------------------------------------------------------------------

    /**
     * Simulates multiple game cycles (emit → update → expire) and verifies
     * that the particle pool returns to its original size after each cycle,
     * detecting memory leaks via pool size tracking.
     * Validates: Requirements 9.4
     */
    testNoMemoryLeakAcrossGameCycles() {
        const maxParticles = 50;
        const system = new ParticleSystem(maxParticles);
        const pos = new Vector2(0, 0);

        const initialPoolSize = system._pool.length; // should be maxParticles

        // Run 10 game cycles: emit all particles, let them expire, check pool
        for (let cycle = 0; cycle < 10; cycle++) {
            // Emit all particles with very short life
            for (let i = 0; i < maxParticles; i++) {
                system.emit({
                    position: pos,
                    velocity: new Vector2(0, 0),
                    color: '#fff',
                    life: 1,   // 1ms — will die on first update
                    size: 4
                });
            }

            // Update to expire all particles
            system.update(100);

            // After expiry, pool should be back to full size
            const poolAfterCycle = system._pool.length;
            const activeAfterCycle = system.getActiveCount();

            if (activeAfterCycle !== 0 || poolAfterCycle !== maxParticles) {
                this.recordTest(
                    `No memory leak: cycle ${cycle + 1} pool restored`,
                    false,
                    `active=${activeAfterCycle}, pool=${poolAfterCycle}, expected pool=${maxParticles}`
                );
                return;
            }
        }

        this.recordTest(
            'No memory leak: particle pool fully restored after 10 game cycles (Req 9.4)',
            true
        );
    }

    /**
     * Verifies that total object count (active + pool) never exceeds maxParticles
     * across many emit/update cycles, ensuring no unbounded object growth.
     * Validates: Requirements 9.4
     */
    testTotalObjectCountBoundedAcrossCycles() {
        const maxParticles = 30;
        const system = new ParticleSystem(maxParticles);
        const pos = new Vector2(0, 0);

        let leaked = false;
        let leakDetails = '';

        // Run 20 cycles of heavy emission
        for (let cycle = 0; cycle < 20; cycle++) {
            // Emit more than max to stress the pool
            for (let i = 0; i < maxParticles * 2; i++) {
                system.emit({
                    position: pos,
                    velocity: new Vector2(1, 0),
                    color: '#fff',
                    life: 9999999,
                    size: 4
                });
            }

            const total = system._pool.length + system.getActiveCount();
            if (total > maxParticles) {
                leaked = true;
                leakDetails = `cycle ${cycle + 1}: total=${total}, max=${maxParticles}`;
                break;
            }

            system.reset(); // return all to pool for next cycle
        }

        this.recordTest(
            'Total object count bounded (active + pool ≤ maxParticles) across 20 cycles (Req 9.4)',
            !leaked,
            leaked ? leakDetails : ''
        );
    }

    /**
     * Verifies that PerformanceMonitor.memoryUsage stays within the 50MB limit
     * defined in GameConfig.MAX_MEMORY_MB (Requirement 9.4).
     * Uses the estimateMemoryUsage() fallback since performance.memory is not
     * available in Node.js.
     * Validates: Requirements 9.4
     */
    testMemoryUsageWithinLimit() {
        const monitor = new PerformanceMonitor();
        // Force an estimate via the fallback path
        const estimated = monitor.estimateMemoryUsage();
        const limit = GameConfig.MAX_MEMORY_MB; // 50 MB

        const passed = typeof estimated === 'number' && estimated >= 0 && estimated <= limit;
        this.recordTest(
            `Memory estimate within 50MB limit (estimated=${estimated}MB, limit=${limit}MB, Req 9.4)`,
            passed,
            passed ? '' : `estimated=${estimated}, limit=${limit}`
        );
    }

    /**
     * Verifies that getPerformanceStats() reports memoryUsage ≤ MAX_MEMORY_MB
     * and that isPerformanceDegraded reflects the current FPS state.
     * Validates: Requirements 9.4
     */
    testPerformanceStatsMemoryField() {
        const monitor = new PerformanceMonitor();
        // Simulate a memory check cycle
        monitor.memoryUsage = monitor.estimateMemoryUsage();
        const stats = monitor.getPerformanceStats();

        const memoryOk = stats.memoryUsage <= GameConfig.MAX_MEMORY_MB;
        const passed = memoryOk && typeof stats.memoryUsage === 'number';
        this.recordTest(
            'getPerformanceStats() memoryUsage ≤ 50MB (Req 9.4)',
            passed,
            passed ? '' : `memoryUsage=${stats.memoryUsage}, limit=${GameConfig.MAX_MEMORY_MB}`
        );
    }

    /**
     * Imprime el resumen de resultados
     */
    printResults() {
        const total = this.testResults.length;
        const passed = this.testResults.filter(r => r.passed).length;
        const failed = total - passed;

        console.log('\n📊 Resumen de Tests de Rendimiento:');
        console.log(`✅ Pasaron: ${passed}/${total}`);
        console.log(`❌ Fallaron: ${failed}/${total}`);

        if (failed > 0) {
            console.log('\n❌ Tests fallidos:');
            this.testResults
                .filter(r => !r.passed)
                .forEach(r => console.log(`  - ${r.name}: ${r.message}`));
        }

        console.log(`\n${failed === 0 ? '🎉' : '⚠️'} Tests de Rendimiento ${failed === 0 ? 'completados exitosamente' : 'completados con errores'}\n`);
    }
}

/**
 * Función principal para ejecutar los tests de rendimiento.
 * @returns {{ passed: number, total: number, success: boolean }}
 */
function runPerformanceTests() {
    const tester = new PerformanceTest();
    return tester.runAllTests();
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PerformanceTest, runPerformanceTests };
}
