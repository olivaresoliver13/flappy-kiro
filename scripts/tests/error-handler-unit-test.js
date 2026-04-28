/**
 * Flappy Kiro - Error Handler Unit Tests
 * Tests unitarios para ErrorHandler y StorageManager
 * Requisitos: 4.6, 4.7, 4.8
 */

/**
 * Suite de tests para ErrorHandler y StorageManager
 */
class ErrorHandlerUnitTest {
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
     * Resetea el singleton de ErrorHandler entre tests
     */
    resetErrorHandler() {
        ErrorHandler.instance = null;
    }

    /**
     * Resetea el singleton de StorageManager entre tests
     */
    resetStorageManager() {
        StorageManager.instance = null;
    }

    // -------------------------------------------------------------------------
    // ErrorHandler Tests
    // -------------------------------------------------------------------------

    /**
     * Test: getInstance() retorna singleton
     */
    testGetInstanceSingleton() {
        this.resetErrorHandler();
        const a = ErrorHandler.getInstance();
        const b = ErrorHandler.getInstance();
        const passed = a === b && a instanceof ErrorHandler;
        this.recordTest('ErrorHandler.getInstance() returns singleton', passed,
            passed ? '' : 'Las instancias no son iguales');
    }

    /**
     * Test: handleError() registra el error
     */
    testHandleErrorLogs() {
        this.resetErrorHandler();
        const handler = ErrorHandler.getInstance();
        handler.clearErrorLog();

        const error = new GameError('GENERIC_ERROR', 'test error message');
        handler.handleError(error);

        const log = handler.getErrorLog();
        const passed = log.length === 1 && log[0].type === 'GENERIC_ERROR';
        this.recordTest('ErrorHandler.handleError() logs the error', passed,
            passed ? '' : `Log length: ${log.length}`);
    }

    /**
     * Test: getErrorLog() retorna los errores registrados
     */
    testGetErrorLog() {
        this.resetErrorHandler();
        const handler = ErrorHandler.getInstance();
        handler.clearErrorLog();

        handler.handleError(new GameError('GENERIC_ERROR', 'error 1'));
        handler.handleError(new GameError('GENERIC_ERROR', 'error 2'));

        const log = handler.getErrorLog();
        const passed = log.length === 2;
        this.recordTest('ErrorHandler.getErrorLog() returns logged errors', passed,
            passed ? '' : `Expected 2, got ${log.length}`);
    }

    /**
     * Test: clearErrorLog() limpia el log
     */
    testClearErrorLog() {
        this.resetErrorHandler();
        const handler = ErrorHandler.getInstance();
        handler.handleError(new GameError('GENERIC_ERROR', 'some error'));
        handler.clearErrorLog();

        const log = handler.getErrorLog();
        const passed = log.length === 0;
        this.recordTest('ErrorHandler.clearErrorLog() clears the log', passed,
            passed ? '' : `Expected 0, got ${log.length}`);
    }

    /**
     * Test: handleError() con ASSET_LOAD_FAILED no lanza excepción
     */
    testHandleAssetLoadFailed() {
        this.resetErrorHandler();
        const handler = ErrorHandler.getInstance();
        handler.clearErrorLog();

        let threw = false;
        try {
            handler.handleError(new GameError('ASSET_LOAD_FAILED', 'ghosty.png failed', 'ghosty.png'));
        } catch (e) {
            threw = true;
        }

        const passed = !threw;
        this.recordTest('ErrorHandler.handleError() with ASSET_LOAD_FAILED does not throw', passed,
            passed ? '' : 'Threw an exception');
    }

    /**
     * Test: handleError() con AUDIO_UNAVAILABLE no lanza excepción
     */
    testHandleAudioUnavailable() {
        this.resetErrorHandler();
        const handler = ErrorHandler.getInstance();
        handler.clearErrorLog();

        let threw = false;
        try {
            handler.handleError(new GameError('AUDIO_UNAVAILABLE', 'Web Audio API not available'));
        } catch (e) {
            threw = true;
        }

        const passed = !threw;
        this.recordTest('ErrorHandler.handleError() with AUDIO_UNAVAILABLE does not throw', passed,
            passed ? '' : 'Threw an exception');
    }

    /**
     * Test: handleError() con STORAGE_UNAVAILABLE no lanza excepción
     */
    testHandleStorageUnavailable() {
        this.resetErrorHandler();
        const handler = ErrorHandler.getInstance();
        handler.clearErrorLog();

        let threw = false;
        try {
            handler.handleError(new GameError('STORAGE_UNAVAILABLE', 'localStorage not available'));
        } catch (e) {
            threw = true;
        }

        const passed = !threw;
        this.recordTest('ErrorHandler.handleError() with STORAGE_UNAVAILABLE does not throw', passed,
            passed ? '' : 'Threw an exception');
    }

    // -------------------------------------------------------------------------
    // StorageManager Tests
    // -------------------------------------------------------------------------

    /**
     * Test: get() retorna defaultValue cuando la clave no existe
     */
    testGetReturnsDefault() {
        this.resetStorageManager();
        const storage = StorageManager.getInstance();
        storage.useMemoryFallback();

        const result = storage.get('nonexistent-key', 'default-value');
        const passed = result === 'default-value';
        this.recordTest('StorageManager.get() returns defaultValue when key missing', passed,
            passed ? '' : `Got: ${result}`);
    }

    /**
     * Test: set() y get() funcionan correctamente
     */
    testSetAndGet() {
        this.resetStorageManager();
        const storage = StorageManager.getInstance();
        storage.useMemoryFallback();

        storage.set('test-key', 42);
        const result = storage.get('test-key', null);
        const passed = result === 42;
        this.recordTest('StorageManager.set() and get() work correctly', passed,
            passed ? '' : `Expected 42, got ${result}`);
    }

    /**
     * Test: remove() elimina una clave
     */
    testRemove() {
        this.resetStorageManager();
        const storage = StorageManager.getInstance();
        storage.useMemoryFallback();

        storage.set('remove-key', 'value');
        storage.remove('remove-key');
        const result = storage.get('remove-key', 'missing');
        const passed = result === 'missing';
        this.recordTest('StorageManager.remove() removes a key', passed,
            passed ? '' : `Expected 'missing', got ${result}`);
    }

    /**
     * Test: clear() limpia todas las claves
     */
    testClear() {
        this.resetStorageManager();
        const storage = StorageManager.getInstance();
        storage.useMemoryFallback();

        storage.set('key1', 'a');
        storage.set('key2', 'b');
        storage.clear();

        const r1 = storage.get('key1', null);
        const r2 = storage.get('key2', null);
        const passed = r1 === null && r2 === null;
        this.recordTest('StorageManager.clear() clears all keys', passed,
            passed ? '' : `key1=${r1}, key2=${r2}`);
    }

    /**
     * Test: useMemoryFallback() cambia a modo memoria
     */
    testUseMemoryFallback() {
        this.resetStorageManager();
        const storage = StorageManager.getInstance();
        storage.useMemoryFallback();

        const passed = storage._useMemory === true;
        this.recordTest('StorageManager.useMemoryFallback() switches to memory mode', passed,
            passed ? '' : '_useMemory is not true');
    }

    /**
     * Test: Después de useMemoryFallback(), set/get siguen funcionando
     */
    testSetGetAfterMemoryFallback() {
        this.resetStorageManager();
        const storage = StorageManager.getInstance();
        storage.useMemoryFallback();

        storage.set('fallback-key', { score: 99 });
        const result = storage.get('fallback-key', null);
        const passed = result !== null && result.score === 99;
        this.recordTest('StorageManager set/get work after useMemoryFallback()', passed,
            passed ? '' : `Got: ${JSON.stringify(result)}`);
    }

    /**
     * Test: isAvailable() retorna booleano
     */
    testIsAvailable() {
        this.resetStorageManager();
        const storage = StorageManager.getInstance();
        const result = storage.isAvailable();
        const passed = typeof result === 'boolean';
        this.recordTest('StorageManager.isAvailable() returns boolean', passed,
            passed ? '' : `Got type: ${typeof result}`);
    }

    // -------------------------------------------------------------------------
    // Runner
    // -------------------------------------------------------------------------

    runAllTests() {
        console.log('🧪 Ejecutando tests de ErrorHandler y StorageManager...\n');

        // ErrorHandler tests
        console.log('--- ErrorHandler ---');
        this.testGetInstanceSingleton();
        this.testHandleErrorLogs();
        this.testGetErrorLog();
        this.testClearErrorLog();
        this.testHandleAssetLoadFailed();
        this.testHandleAudioUnavailable();
        this.testHandleStorageUnavailable();

        // StorageManager tests
        console.log('\n--- StorageManager ---');
        this.testGetReturnsDefault();
        this.testSetAndGet();
        this.testRemove();
        this.testClear();
        this.testUseMemoryFallback();
        this.testSetGetAfterMemoryFallback();
        this.testIsAvailable();

        this.printResults();

        const passed = this.testResults.filter(r => r.passed).length;
        const total = this.testResults.length;
        return { passed, total, success: passed === total };
    }

    printResults() {
        const total = this.testResults.length;
        const passed = this.testResults.filter(r => r.passed).length;
        const failed = total - passed;

        console.log('\n📊 Resumen de Tests de ErrorHandler/StorageManager:');
        console.log(`✅ Pasaron: ${passed}/${total}`);
        console.log(`❌ Fallaron: ${failed}/${total}`);

        if (failed > 0) {
            console.log('\n❌ Tests fallidos:');
            this.testResults
                .filter(r => !r.passed)
                .forEach(r => console.log(`  - ${r.name}: ${r.message}`));
        }

        console.log(`\n${failed === 0 ? '🎉' : '⚠️'} Tests de ErrorHandler/StorageManager ${failed === 0 ? 'completados exitosamente' : 'completados con errores'}\n`);
    }
}

function runErrorHandlerUnitTests() {
    const tester = new ErrorHandlerUnitTest();
    return tester.runAllTests();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ErrorHandlerUnitTest, runErrorHandlerUnitTests };
}
