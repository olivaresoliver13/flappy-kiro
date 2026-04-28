/**
 * Flappy Kiro - CollisionSystem
 * Detección de colisiones AABB entre el fantasma, tuberías y límites del mundo.
 * Requisitos: 4.1, 4.2, 4.3
 */

class CollisionSystem {
    constructor() {
        /** @type {boolean} Si ya se detectó una colisión en este ciclo de juego */
        this._collided = false;
    }

    // -------------------------------------------------------------------------
    // Métodos de detección
    // -------------------------------------------------------------------------

    /**
     * Comprueba si dos rectángulos se intersectan (AABB).
     * @param {Rectangle} rectA
     * @param {Rectangle} rectB
     * @returns {boolean}
     */
    checkAABB(rectA, rectB) {
        return !(
            rectA.right  < rectB.left  ||
            rectA.left   > rectB.right ||
            rectA.bottom < rectB.top   ||
            rectA.top    > rectB.bottom
        );
    }

    /**
     * Comprueba si el jugador colisiona con alguna sección de una tubería.
     * @param {Player} player
     * @param {Pipe}   pipe
     * @param {number} canvasHeight
     * @returns {boolean}
     */
    checkPlayerPipeCollision(player, pipe, canvasHeight) {
        const playerBounds = player.collider.bounds;
        const [topRect, bottomRect] = pipe.getBounds(canvasHeight);
        return this.checkAABB(playerBounds, topRect) ||
               this.checkAABB(playerBounds, bottomRect);
    }

    /**
     * Comprueba si el jugador ha salido de los límites verticales del canvas.
     * Suelo: y <= 0  |  Techo: y >= canvasHeight
     * @param {Player} player
     * @param {number} canvasHeight
     * @returns {{ collided: boolean, type: 'floor'|'ceiling'|null }}
     */
    checkBoundaryCollision(player, canvasHeight) {
        const y = player.position.y;

        if (y <= 0) {
            return { collided: true, type: 'floor' };
        }

        if (y >= canvasHeight) {
            return { collided: true, type: 'ceiling' };
        }

        return { collided: false, type: null };
    }

    // -------------------------------------------------------------------------
    // Método principal de actualización
    // -------------------------------------------------------------------------

    /**
     * Ejecuta todas las comprobaciones de colisión para el frame actual.
     * Emite el evento 'game-over' si se detecta una colisión.
     * @param {Player}   player
     * @param {Pipe[]}   pipes
     * @param {number}   canvasHeight
     * @returns {{ collided: boolean, type: 'pipe'|'floor'|'ceiling'|null }}
     */
    update(player, pipes, canvasHeight) {
        // Si ya colisionó anteriormente no volvemos a procesar
        if (this._collided) {
            return { collided: true, type: null };
        }

        // Comprobar colisión con tuberías
        for (const pipe of pipes) {
            if (this.checkPlayerPipeCollision(player, pipe, canvasHeight)) {
                return this._triggerCollision('pipe');
            }
        }

        // Comprobar colisión con límites
        const boundary = this.checkBoundaryCollision(player, canvasHeight);
        if (boundary.collided) {
            return this._triggerCollision(boundary.type);
        }

        return { collided: false, type: null };
    }

    // -------------------------------------------------------------------------
    // Puntuación
    // -------------------------------------------------------------------------

    /**
     * Devuelve las tuberías que el jugador acaba de superar (para puntuar).
     * Marca internamente cada tubería como pasada para no contarla dos veces.
     * @param {Player} player
     * @param {Pipe[]} pipes
     * @returns {Pipe[]} Tuberías recién superadas
     */
    checkScoring(player, pipes) {
        const passed = [];

        for (const pipe of pipes) {
            if (!pipe._passed && pipe.hasBeenPassed(player.position.x)) {
                pipe._passed = true;
                passed.push(pipe);
            }
        }

        return passed;
    }

    // -------------------------------------------------------------------------
    // Reset
    // -------------------------------------------------------------------------

    /**
     * Reinicia el estado interno del sistema.
     */
    reset() {
        this._collided = false;
    }

    // -------------------------------------------------------------------------
    // Helpers privados
    // -------------------------------------------------------------------------

    /**
     * Registra la colisión, emite el evento y devuelve el resultado.
     * @private
     * @param {'pipe'|'floor'|'ceiling'} type
     * @returns {{ collided: boolean, type: string }}
     */
    _triggerCollision(type) {
        this._collided = true;

        if (typeof GameEvents !== 'undefined') {
            GameEvents.emit('game-over', { type });
        }

        return { collided: true, type };
    }
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CollisionSystem;
}
