/**
 * Flappy Kiro - Viewport Integration Tests
 * Tests de integración para ViewportManager y MobileOptimizer
 * Validates: Requirements 6.2, 6.3, 6.5, 6.8
 */

/**
 * Suite de tests de integración para comportamiento responsivo
 */
class ViewportIntegrationTest {
    constructor() {
        this.testResults = [];
    }

    /**
     * Ejecuta todos los tests
     */
    runAllTests() {
        console.log('🧪 Ejecutando tests de integración de Viewport...');

        // ViewportManager - escalado del canvas
        this.testInternalResolutionFixed();
        this.testAspectRatioMaintained();
        this.testGetScaleReturnsCorrectFactor();
        this.testScreenToCanvasConversion();

        // ViewportManager - comportamiento responsivo
        this.testSmallScreenScalesDown();
        this.testLargeScreenScalesUp();
        this.testAspectRatioAlwaysMaintained();

        // MobileOptimizer
        this.testIsMobileReturnsFalseForDesktop();
        this.testIsMobileReturnsTrueForMobile();
        this.testIsLowEndDeviceBasedOnHardware();

        this.printResults();

        const passed = this.testResults.filter(r => r.passed).length;
        const total = this.testResults.length;
        return { passed, total, success: passed === total };
    }

    // ─── Helpers ────────────────────────────────────────────────────────────────

    /**
     * Registra el resultado de un test
     */
    recordTest(name, passed, message = '') {
        this.testResults.push({ name, passed, message });
        const status = passed ? '✅' : '❌';
        console.log(`${status} ${name}${message ? ': ' + message : ''}`);
    }

    /**
     * Crea un canvas mock con un contenedor de tamaño dado
     */
    createMockCanvas(containerWidth, containerHeight) {
        const container = {
            getBoundingClientRect: () => ({
                width: containerWidth,
                height: containerHeight,
                left: 0,
                top: 0
            })
        };

        const canvas = {
            width: 0,
            height: 0,
            style: {},
            parentElement: container,
            getBoundingClientRect: () => ({
                left: 0,
                top: 0,
                width: parseFloat(canvas.style.width) || 0,
                height: parseFloat(canvas.style.height) || 0
            })
        };

        return canvas;
    }

    /**
     * Crea un ViewportManager con un canvas mock
     */
    createViewportManager(containerWidth, containerHeight) {
        const canvas = this.createMockCanvas(containerWidth, containerHeight);
        const vm = new ViewportManager(canvas);
        vm.setupCanvas(canvas);
        return vm;
    }

    // ─── Tests de escalado del canvas ───────────────────────────────────────────

    /**
     * Test: setupCanvas() mantiene resolución interna en 800x600
     * Validates: Requirement 6.5
     */
    testInternalResolutionFixed() {
        const vm = this.createViewportManager(1024, 768);
        const passed = vm.canvas.width === 800 && vm.canvas.height === 600;
        this.recordTest(
            'setupCanvas() mantiene resolución interna 800x600',
            passed,
            passed ? '' : `Esperado 800x600, obtenido ${vm.canvas.width}x${vm.canvas.height}`
        );
    }

    /**
     * Test: setupCanvas() mantiene aspect ratio 4:3
     * Validates: Requirement 6.5
     */
    testAspectRatioMaintained() {
        // Contenedor cuadrado: el canvas debe ajustarse al alto y calcular el ancho
        const vm = this.createViewportManager(600, 600);
        const displayWidth = parseFloat(vm.canvas.style.width);
        const displayHeight = parseFloat(vm.canvas.style.height);
        const ratio = displayWidth / displayHeight;
        const expected = 4 / 3;
        const passed = Math.abs(ratio - expected) < 0.01;
        this.recordTest(
            'setupCanvas() mantiene aspect ratio 4:3',
            passed,
            passed ? '' : `Ratio obtenido: ${ratio.toFixed(4)}, esperado: ${expected.toFixed(4)}`
        );
    }

    /**
     * Test: getScale() retorna el factor de escala correcto
     * Validates: Requirement 6.5
     */
    testGetScaleReturnsCorrectFactor() {
        // Contenedor de 400x300 → escala = 400/800 = 0.5
        const vm = this.createViewportManager(400, 300);
        const scale = vm.getScale();
        const expected = 0.5;
        const passed = Math.abs(scale - expected) < 0.01;
        this.recordTest(
            'getScale() retorna factor de escala correcto',
            passed,
            passed ? '' : `Esperado: ${expected}, obtenido: ${scale}`
        );
    }

    /**
     * Test: screenToCanvas() convierte coordenadas correctamente
     * Validates: Requirement 6.5
     */
    testScreenToCanvasConversion() {
        // Contenedor 400x300 → escala 0.5
        // Un punto en (200, 150) en pantalla → (400, 300) en canvas
        const vm = this.createViewportManager(400, 300);
        // El canvas está en (0,0) según el mock getBoundingClientRect
        const result = vm.screenToCanvas(200, 150);
        const expectedX = 200 / vm.getScale();
        const expectedY = 150 / vm.getScale();
        const passed =
            Math.abs(result.x - expectedX) < 0.5 &&
            Math.abs(result.y - expectedY) < 0.5;
        this.recordTest(
            'screenToCanvas() convierte coordenadas correctamente',
            passed,
            passed ? '' : `Esperado (${expectedX}, ${expectedY}), obtenido (${result.x}, ${result.y})`
        );
    }

    // ─── Tests de comportamiento responsivo ─────────────────────────────────────

    /**
     * Test: Canvas escala hacia abajo para pantallas pequeñas (320x480)
     * Validates: Requirement 6.5
     */
    testSmallScreenScalesDown() {
        const vm = this.createViewportManager(320, 480);
        const displayWidth = parseFloat(vm.canvas.style.width);
        // La resolución interna es 800, así que el display debe ser menor
        const passed = displayWidth < 800 && displayWidth > 0;
        this.recordTest(
            'Canvas escala hacia abajo para pantalla pequeña (320x480)',
            passed,
            passed ? '' : `displayWidth obtenido: ${displayWidth}`
        );
    }

    /**
     * Test: Canvas escala hacia arriba para pantallas grandes (1920x1080)
     * Validates: Requirement 6.5
     */
    testLargeScreenScalesUp() {
        const vm = this.createViewportManager(1920, 1080);
        const displayWidth = parseFloat(vm.canvas.style.width);
        // Con 1920x1080, el alto limita: 1080 * (4/3) = 1440 > 1920, así que
        // el ancho limita: displayWidth = 1920, displayHeight = 1440 > 1080 → se recalcula
        // displayHeight = 1080, displayWidth = 1080 * (4/3) = 1440
        const passed = displayWidth > 800;
        this.recordTest(
            'Canvas escala hacia arriba para pantalla grande (1920x1080)',
            passed,
            passed ? '' : `displayWidth obtenido: ${displayWidth}`
        );
    }

    /**
     * Test: Aspect ratio siempre se mantiene en diferentes tamaños
     * Validates: Requirement 6.5
     */
    testAspectRatioAlwaysMaintained() {
        const sizes = [
            [320, 480],
            [768, 1024],
            [1280, 720],
            [1920, 1080],
            [2560, 1440]
        ];
        const expected = 4 / 3;
        let allPassed = true;
        let failMsg = '';

        for (const [w, h] of sizes) {
            const vm = this.createViewportManager(w, h);
            const dw = parseFloat(vm.canvas.style.width);
            const dh = parseFloat(vm.canvas.style.height);
            const ratio = dw / dh;
            if (Math.abs(ratio - expected) >= 0.01) {
                allPassed = false;
                failMsg = `Fallo en ${w}x${h}: ratio=${ratio.toFixed(4)}`;
                break;
            }
        }

        this.recordTest(
            'Aspect ratio 4:3 se mantiene en todos los tamaños de pantalla',
            allPassed,
            allPassed ? '' : failMsg
        );
    }

    // ─── Tests de MobileOptimizer ────────────────────────────────────────────────

    /**
     * Test: isMobile() retorna false para user agent de desktop
     * Validates: Requirement 6.2
     */
    testIsMobileReturnsFalseForDesktop() {
        const originalUA = navigator.userAgent;
        const originalTouch = window.ontouchstart;
        const originalMaxTouch = navigator.maxTouchPoints;

        // Simular user agent de desktop
        Object.defineProperty(navigator, 'userAgent', {
            value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
            configurable: true
        });
        Object.defineProperty(navigator, 'maxTouchPoints', {
            value: 0,
            configurable: true
        });
        // Asegurarse de que ontouchstart no esté definido
        delete window.ontouchstart;

        const result = MobileOptimizer.isMobile();

        // Restaurar
        Object.defineProperty(navigator, 'userAgent', { value: originalUA, configurable: true });
        Object.defineProperty(navigator, 'maxTouchPoints', { value: originalMaxTouch, configurable: true });
        if (originalTouch !== undefined) window.ontouchstart = originalTouch;

        this.recordTest(
            'isMobile() retorna false para user agent de desktop',
            result === false,
            result === false ? '' : `Esperado false, obtenido ${result}`
        );
    }

    /**
     * Test: isMobile() retorna true para user agent de móvil
     * Validates: Requirement 6.2
     */
    testIsMobileReturnsTrueForMobile() {
        const originalUA = navigator.userAgent;
        const originalMaxTouch = navigator.maxTouchPoints;

        // Simular user agent de Android
        Object.defineProperty(navigator, 'userAgent', {
            value: 'Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
            configurable: true
        });
        Object.defineProperty(navigator, 'maxTouchPoints', {
            value: 5,
            configurable: true
        });

        const result = MobileOptimizer.isMobile();

        // Restaurar
        Object.defineProperty(navigator, 'userAgent', { value: originalUA, configurable: true });
        Object.defineProperty(navigator, 'maxTouchPoints', { value: originalMaxTouch, configurable: true });

        this.recordTest(
            'isMobile() retorna true para user agent de móvil (Android)',
            result === true,
            result === true ? '' : `Esperado true, obtenido ${result}`
        );
    }

    /**
     * Test: isLowEndDevice() retorna valor correcto basado en hardware
     * Validates: Requirement 6.8
     */
    testIsLowEndDeviceBasedOnHardware() {
        const originalConcurrency = navigator.hardwareConcurrency;
        const originalMemory = navigator.deviceMemory;

        // Caso 1: dispositivo de gama baja (2 núcleos)
        Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2, configurable: true });
        Object.defineProperty(navigator, 'deviceMemory', { value: 4, configurable: true });
        const lowEndResult = MobileOptimizer.isLowEndDevice();

        // Caso 2: dispositivo de gama alta (8 núcleos, 8 GB)
        Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8, configurable: true });
        Object.defineProperty(navigator, 'deviceMemory', { value: 8, configurable: true });
        const highEndResult = MobileOptimizer.isLowEndDevice();

        // Restaurar
        Object.defineProperty(navigator, 'hardwareConcurrency', { value: originalConcurrency, configurable: true });
        Object.defineProperty(navigator, 'deviceMemory', { value: originalMemory, configurable: true });

        const passed = lowEndResult === true && highEndResult === false;
        this.recordTest(
            'isLowEndDevice() retorna valor correcto según hardware',
            passed,
            passed ? '' : `lowEnd(2 cores)=${lowEndResult}, highEnd(8 cores)=${highEndResult}`
        );
    }

    // ─── Resumen ─────────────────────────────────────────────────────────────────

    printResults() {
        const total = this.testResults.length;
        const passed = this.testResults.filter(r => r.passed).length;
        const failed = total - passed;

        console.log('\n📊 Resumen de Tests de Integración de Viewport:');
        console.log(`✅ Pasaron: ${passed}/${total}`);
        console.log(`❌ Fallaron: ${failed}/${total}`);

        if (failed > 0) {
            console.log('\n❌ Tests fallidos:');
            this.testResults
                .filter(r => !r.passed)
                .forEach(r => console.log(`  - ${r.name}: ${r.message}`));
        }

        console.log(`\n${failed === 0 ? '🎉' : '⚠️'} Tests de Viewport ${failed === 0 ? 'completados exitosamente' : 'completados con errores'}\n`);
    }
}

/**
 * Función principal para ejecutar los tests de integración de viewport
 * @returns {{ passed: number, total: number, success: boolean }}
 */
function runViewportIntegrationTests() {
    const tester = new ViewportIntegrationTest();
    return tester.runAllTests();
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ViewportIntegrationTest, runViewportIntegrationTests };
}
