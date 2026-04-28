/**
 * Flappy Kiro - Collision System Unit Tests
 * Pruebas unitarias para casos límite de colisión
 * Requisitos: 4.1, 4.2, 4.3, 4.5
 */

// ---------------------------------------------------------------------------
// Mock helpers
// ---------------------------------------------------------------------------

function createMockPlayer(x, y, size) {
    size = size !== undefined ? size : GameConfig.PLAYER_SIZE;
    return {
        position: { x, y },
        collider: {
            bounds: new Rectangle(x, y, size, size)
        }
    };
}

function createMockPipe(pipeX, topHeight, gapSize, pipeWidth) {
    pipeWidth = pipeWidth !== undefined ? pipeWidth : 60;
    return {
        _passed: false,
        x: pipeX,
        width: pipeWidth,
        getBounds(canvasHeight) {
            const topRect = new Rectangle(pipeX, 0, pipeWidth, topHeight);
            const bottomY = topHeight + gapSize;
            const bottomRect = new Rectangle(pipeX, bottomY, pipeWidth, canvasHeight - bottomY);
            return [topRect, bottomRect];
        },
        hasBeenPassed(playerX) {
            return playerX > pipeX + pipeWidth / 2;
        }
    };
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

class CollisionUnitTest {
    constructor() {
        this.testResults = [];
    }

    recordTest(name, passed, message) {
        message = message || '';
        this.testResults.push({ name, passed, message });
        const status = passed ? '✅' : '❌';
        console.log(status + ' ' + name + (message ? ': ' + message : ''));
    }

    assert(condition, message) {
        if (!condition) throw new Error(message || 'Assertion failed');
    }

    assertEqual(actual, expected, message) {
        if (actual !== expected) {
            throw new Error((message || 'assertEqual') + ': expected ' + expected + ', got ' + actual);
        }
    }

    runTest(name, fn) {
        try {
            fn.call(this);
            this.recordTest(name, true);
        } catch (e) {
            this.recordTest(name, false, e.message);
        }
    }

    // -----------------------------------------------------------------------
    // 1. Exact boundary conditions (Requisito 4.2, 4.3)
    // -----------------------------------------------------------------------

    testFloorBoundaryExact() {
        // y=0 → colisión con suelo
        const cs = new CollisionSystem();
        const player = createMockPlayer(100, 0);
        const result = cs.checkBoundaryCollision(player, 600);
        this.assert(result.collided, 'y=0 debe detectar colisión con suelo');
        this.assertEqual(result.type, 'floor', 'tipo debe ser floor');
    }

    testCeilingBoundaryExact() {
        // y=canvasHeight → colisión con techo
        const cs = new CollisionSystem();
        const player = createMockPlayer(100, 600);
        const result = cs.checkBoundaryCollision(player, 600);
        this.assert(result.collided, 'y=canvasHeight debe detectar colisión con techo');
        this.assertEqual(result.type, 'ceiling', 'tipo debe ser ceiling');
    }

    testJustAboveFloor() {
        // y=1 → sin colisión
        const cs = new CollisionSystem();
        const player = createMockPlayer(100, 1);
        const result = cs.checkBoundaryCollision(player, 600);
        this.assert(!result.collided, 'y=1 no debe detectar colisión');
    }

    testJustBelowCeiling() {
        // y=canvasHeight-1 → sin colisión
        const cs = new CollisionSystem();
        const player = createMockPlayer(100, 599);
        const result = cs.checkBoundaryCollision(player, 600);
        this.assert(!result.collided, 'y=canvasHeight-1 no debe detectar colisión');
    }

    // -----------------------------------------------------------------------
    // 2. Pipe edge cases (Requisito 4.1)
    // -----------------------------------------------------------------------

    testPlayerTouchingExactLeftEdgeOfPipe() {
        // Jugador tocando el borde izquierdo exacto de la tubería → colisión
        // Pipe: x=200, width=60, topHeight=200, gapSize=150
        // Player: x=200-32=168, y=50 (dentro de la sección superior)
        // Player right = 168+32 = 200 = pipe left → AABB: right < left es false (200 < 200 false)
        // → se superponen (colisión)
        const cs = new CollisionSystem();
        const pipeX = 200;
        const pipeWidth = 60;
        const topHeight = 200;
        const gapSize = 150;
        const playerSize = 32;
        const pipe = createMockPipe(pipeX, topHeight, gapSize, pipeWidth);
        // Player right edge == pipe left edge
        const playerX = pipeX - playerSize; // right = pipeX
        const player = createMockPlayer(playerX, 50);
        const result = cs.checkPlayerPipeCollision(player, pipe, 600);
        this.assert(result, 'Jugador tocando borde izquierdo exacto debe colisionar');
    }

    testPlayerJustPassedRightEdgeOfPipe() {
        // Jugador justo pasó el borde derecho → sin colisión
        // Player left = pipeX + pipeWidth → no se superponen
        const cs = new CollisionSystem();
        const pipeX = 200;
        const pipeWidth = 60;
        const topHeight = 200;
        const gapSize = 150;
        const pipe = createMockPipe(pipeX, topHeight, gapSize, pipeWidth);
        // Player left edge == pipe right edge + 1 (just passed)
        const playerX = pipeX + pipeWidth + 1;
        const player = createMockPlayer(playerX, 50);
        const result = cs.checkPlayerPipeCollision(player, pipe, 600);
        this.assert(!result, 'Jugador justo pasado el borde derecho no debe colisionar');
    }

    testPlayerAtExactTopOfGap() {
        // Jugador con su borde superior en el inicio del hueco (y = topHeight) → sin colisión con tubería inferior
        // El jugador está dentro del hueco: su top = topHeight, bottom = topHeight + playerSize
        // Bottom rect starts at topHeight + gapSize. Player bottom < bottomRect.top → sin colisión
        // Top rect bottom = topHeight. Player top = topHeight → se tocan → colisión con tubería superior
        // Para "sin colisión": el jugador está 1px dentro del hueco (y = topHeight + 1)
        const cs = new CollisionSystem();
        const pipeX = 200;
        const pipeWidth = 60;
        const topHeight = 200;
        const gapSize = 150;
        const playerSize = 32;
        const pipe = createMockPipe(pipeX, topHeight, gapSize, pipeWidth);
        // Player top just inside gap (1px below top pipe)
        const playerY = topHeight + 1;
        const player = createMockPlayer(pipeX + 5, playerY);
        const result = cs.checkPlayerPipeCollision(player, pipe, 600);
        this.assert(!result, 'Jugador 1px dentro del borde superior del hueco no debe colisionar');
    }

    testPlayerAtExactBottomOfGap() {
        // Jugador con su borde inferior en el final del hueco → sin colisión con tubería superior
        // Para "sin colisión": el jugador está 1px antes del borde inferior del hueco
        // Player bottom = topHeight + gapSize - 1 → no toca la tubería inferior
        const cs = new CollisionSystem();
        const pipeX = 200;
        const pipeWidth = 60;
        const topHeight = 200;
        const gapSize = 150;
        const playerSize = 32;
        const pipe = createMockPipe(pipeX, topHeight, gapSize, pipeWidth);
        // Player bottom just inside gap (1px above bottom pipe)
        const playerY = topHeight + gapSize - playerSize - 1;
        const player = createMockPlayer(pipeX + 5, playerY);
        const result = cs.checkPlayerPipeCollision(player, pipe, 600);
        this.assert(!result, 'Jugador 1px antes del borde inferior del hueco no debe colisionar');
    }

    // -----------------------------------------------------------------------
    // 3. AABB correctness (Requisito 4.1)
    // -----------------------------------------------------------------------

    testNonOverlappingRectangles() {
        const cs = new CollisionSystem();
        const rectA = new Rectangle(0, 0, 50, 50);
        const rectB = new Rectangle(100, 100, 50, 50);
        this.assert(!cs.checkAABB(rectA, rectB), 'Rectángulos no superpuestos no deben colisionar');
    }

    testTouchingRectangles() {
        // Edge-to-edge: rectA.right == rectB.left → colisión (AABB inclusivo con operadores estrictos </>)
        // checkAABB: rectA.right < rectB.left → 50 < 50 → false (no separados)
        // Por tanto, se consideran en colisión (comportamiento inclusivo)
        const cs = new CollisionSystem();
        const rectA = new Rectangle(0, 0, 50, 50);
        const rectB = new Rectangle(50, 0, 50, 50); // left = 50 = rectA.right
        const result = cs.checkAABB(rectA, rectB);
        this.assert(result === true, 'Rectángulos que se tocan en el borde deben colisionar (AABB inclusivo)');
    }

    testOverlappingRectangles() {
        const cs = new CollisionSystem();
        const rectA = new Rectangle(0, 0, 60, 60);
        const rectB = new Rectangle(30, 30, 60, 60);
        this.assert(cs.checkAABB(rectA, rectB), 'Rectángulos superpuestos deben colisionar');
    }

    // -----------------------------------------------------------------------
    // 4. Scoring detection (Requisito 4.5 / 5.1)
    // -----------------------------------------------------------------------

    testPlayerBeforePipeCenter() {
        // Jugador antes del centro de la tubería → no pasó
        const cs = new CollisionSystem();
        const pipeX = 300;
        const pipeWidth = 60;
        const pipeCenter = pipeX + pipeWidth / 2; // 330
        const pipe = createMockPipe(pipeX, 200, 150, pipeWidth);
        // Player x < pipeCenter
        const player = createMockPlayer(pipeCenter - 10, 300);
        const passed = cs.checkScoring(player, [pipe]);
        this.assertEqual(passed.length, 0, 'Jugador antes del centro no debe puntuar');
    }

    testPlayerAfterPipeCenter() {
        // Jugador después del centro de la tubería → pasó
        const cs = new CollisionSystem();
        const pipeX = 300;
        const pipeWidth = 60;
        const pipeCenter = pipeX + pipeWidth / 2; // 330
        const pipe = createMockPipe(pipeX, 200, 150, pipeWidth);
        // Player x > pipeCenter
        const player = createMockPlayer(pipeCenter + 10, 300);
        const passed = cs.checkScoring(player, [pipe]);
        this.assertEqual(passed.length, 1, 'Jugador después del centro debe puntuar');
    }

    testSamePipeNotCountedTwice() {
        // La misma tubería no se cuenta dos veces
        const cs = new CollisionSystem();
        const pipeX = 300;
        const pipeWidth = 60;
        const pipeCenter = pipeX + pipeWidth / 2;
        const pipe = createMockPipe(pipeX, 200, 150, pipeWidth);
        const player = createMockPlayer(pipeCenter + 10, 300);

        const first = cs.checkScoring(player, [pipe]);
        this.assertEqual(first.length, 1, 'Primera vez debe puntuar');

        const second = cs.checkScoring(player, [pipe]);
        this.assertEqual(second.length, 0, 'Segunda vez no debe puntuar (ya marcada)');
    }

    // -----------------------------------------------------------------------
    // 5. Reset behavior (Requisito 4.1, 4.2, 4.3)
    // -----------------------------------------------------------------------

    testResetClearsCollisionState() {
        const cs = new CollisionSystem();
        const canvasHeight = 600;
        // Trigger a collision
        const player = createMockPlayer(100, 0); // floor collision
        const result1 = cs.update(player, [], canvasHeight);
        this.assert(result1.collided, 'Debe detectar colisión antes del reset');
        this.assert(cs._collided, '_collided debe ser true');

        // Reset
        cs.reset();
        this.assert(!cs._collided, '_collided debe ser false después del reset');
    }

    testAfterResetNewCollisionDetected() {
        const cs = new CollisionSystem();
        const canvasHeight = 600;

        // First collision
        const player1 = createMockPlayer(100, 0);
        cs.update(player1, [], canvasHeight);

        // Reset
        cs.reset();

        // New collision after reset
        const player2 = createMockPlayer(100, canvasHeight);
        const result = cs.update(player2, [], canvasHeight);
        this.assert(result.collided, 'Después del reset debe detectar nueva colisión');
        this.assertEqual(result.type, 'ceiling', 'Tipo debe ser ceiling');
    }

    // -----------------------------------------------------------------------
    // Runner
    // -----------------------------------------------------------------------

    runAllTests() {
        console.log('🧪 Ejecutando tests unitarios de colisión...\n');

        // Boundary conditions
        this.runTest('Límite exacto: y=0 → colisión suelo', this.testFloorBoundaryExact);
        this.runTest('Límite exacto: y=canvasHeight → colisión techo', this.testCeilingBoundaryExact);
        this.runTest('Límite exacto: y=1 → sin colisión', this.testJustAboveFloor);
        this.runTest('Límite exacto: y=canvasHeight-1 → sin colisión', this.testJustBelowCeiling);

        // Pipe edge cases
        this.runTest('Tubería: borde izquierdo exacto → colisión', this.testPlayerTouchingExactLeftEdgeOfPipe);
        this.runTest('Tubería: justo pasado borde derecho → sin colisión', this.testPlayerJustPassedRightEdgeOfPipe);
        this.runTest('Tubería: borde superior exacto del hueco → sin colisión', this.testPlayerAtExactTopOfGap);
        this.runTest('Tubería: borde inferior exacto del hueco → sin colisión', this.testPlayerAtExactBottomOfGap);

        // AABB correctness
        this.runTest('AABB: rectángulos no superpuestos → sin colisión', this.testNonOverlappingRectangles);
        this.runTest('AABB: rectángulos que se tocan en borde → colisión (AABB inclusivo)', this.testTouchingRectangles);
        this.runTest('AABB: rectángulos superpuestos → colisión', this.testOverlappingRectangles);

        // Scoring
        this.runTest('Puntuación: jugador antes del centro → no puntúa', this.testPlayerBeforePipeCenter);
        this.runTest('Puntuación: jugador después del centro → puntúa', this.testPlayerAfterPipeCenter);
        this.runTest('Puntuación: misma tubería no se cuenta dos veces', this.testSamePipeNotCountedTwice);

        // Reset
        this.runTest('Reset: limpia estado de colisión', this.testResetClearsCollisionState);
        this.runTest('Reset: nueva colisión detectada después del reset', this.testAfterResetNewCollisionDetected);

        const total = this.testResults.length;
        const passed = this.testResults.filter(function(r) { return r.passed; }).length;
        const failed = total - passed;

        console.log('\n📊 Resumen de Tests Unitarios de Colisión:');
        console.log('✅ Pasaron: ' + passed + '/' + total);
        console.log('❌ Fallaron: ' + failed + '/' + total);

        if (failed > 0) {
            console.log('\n❌ Tests fallidos:');
            this.testResults
                .filter(function(r) { return !r.passed; })
                .forEach(function(r) { console.log('  - ' + r.name + ': ' + r.message); });
        }

        console.log('\n' + (failed === 0 ? '🎉' : '⚠️') + ' Tests unitarios de colisión ' +
            (failed === 0 ? 'completados exitosamente' : 'completados con errores') + '\n');

        return { passed: passed, total: total, success: failed === 0 };
    }
}

function runCollisionUnitTests() {
    var tester = new CollisionUnitTest();
    return tester.runAllTests();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CollisionUnitTest, runCollisionUnitTests };
}
