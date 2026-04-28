/**
 * Flappy Kiro - Pipe and PipeSystem Classes
 * Obstáculos verticales con abertura que el fantasma debe atravesar
 * Requisitos: 3.1, 3.2, 3.6
 */

class Pipe {
    /**
     * @param {Object} config - Configuración de la tubería
     * @param {number} config.x - Posición X inicial
     * @param {number} config.topHeight - Altura de la sección superior
     * @param {number} config.gapSize - Tamaño del hueco entre tuberías
     * @param {number} config.speed - Velocidad de movimiento en píxeles/fotograma
     */
    constructor({ x, topHeight, gapSize, speed }) {
        this.x = x;
        this.topHeight = topHeight;
        this.gapSize = gapSize;
        this.speed = speed;
        this.width = 60; // Ancho por defecto de la tubería
        this._passed = false;
    }

    /**
     * Mueve la tubería hacia la izquierda
     * @param {number} deltaTime - Factor de tiempo (1 = un fotograma a 60fps)
     */
    update(deltaTime) {
        this.x -= this.speed * deltaTime;
    }

    /**
     * Verifica si la tubería ha salido del viewport por la izquierda
     * @returns {boolean}
     */
    isOffScreen() {
        return this.x < -this.width;
    }

    /**
     * Retorna el rectángulo de colisión de la sección superior
     * @returns {Rectangle}
     */
    getTopRect() {
        return new Rectangle(this.x, 0, this.width, this.topHeight);
    }

    /**
     * Retorna el rectángulo de colisión de la sección inferior
     * @param {number} canvasHeight - Altura del canvas
     * @returns {Rectangle}
     */
    getBottomRect(canvasHeight = GameConfig.CANVAS_HEIGHT) {
        const bottomY = this.topHeight + this.gapSize;
        return new Rectangle(this.x, bottomY, this.width, canvasHeight - bottomY);
    }

    /**
     * Retorna ambos rectángulos de colisión [top, bottom]
     * @param {number} canvasHeight - Altura del canvas
     * @returns {Rectangle[]}
     */
    getBounds(canvasHeight = GameConfig.CANVAS_HEIGHT) {
        return [this.getTopRect(), this.getBottomRect(canvasHeight)];
    }

    /**
     * Verifica si el jugador ha pasado el centro de la tubería
     * @param {number} playerX - Posición X del jugador
     * @returns {boolean}
     */
    hasBeenPassed(playerX) {
        return playerX > this.x + this.width / 2;
    }

    /**
     * Renderiza la tubería con estilo de ruinas antiguas
     * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
     * @param {number} canvasHeight - Altura del canvas
     */
    render(ctx, canvasHeight = GameConfig.CANVAS_HEIGHT) {
        const bottomY = this.topHeight + this.gapSize;
        const bottomHeight = canvasHeight - bottomY;

        this._drawPipeSection(ctx, this.x, 0, this.width, this.topHeight, true);
        this._drawPipeSection(ctx, this.x, bottomY, this.width, bottomHeight, false);
    }

    /**
     * Dibuja una sección de tubería con gradiente de piedra oscura
     * @private
     */
    _drawPipeSection(ctx, x, y, width, height, isTop) {
        if (height <= 0) return;

        // Gradiente horizontal para efecto de piedra 3D
        const gradient = ctx.createLinearGradient(x, y, x + width, y);
        gradient.addColorStop(0, '#2a1a3e');   // Borde izquierdo oscuro
        gradient.addColorStop(0.15, '#4a2d6b'); // Sombra interior
        gradient.addColorStop(0.4, '#6b4a8a');  // Tono medio
        gradient.addColorStop(0.6, '#7a5599');  // Highlight
        gradient.addColorStop(0.85, '#4a2d6b'); // Sombra interior
        gradient.addColorStop(1, '#1a0d2e');    // Borde derecho oscuro

        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, width, height);

        // Borde/capitel de la tubería (extremo que da al hueco)
        const capHeight = 12;
        const capOverhang = 5;
        const capX = x - capOverhang;
        const capWidth = width + capOverhang * 2;
        const capY = isTop ? y + height - capHeight : y;

        const capGradient = ctx.createLinearGradient(capX, capY, capX + capWidth, capY);
        capGradient.addColorStop(0, '#1a0d2e');
        capGradient.addColorStop(0.2, '#5a3d7a');
        capGradient.addColorStop(0.5, '#8a6aaa');
        capGradient.addColorStop(0.8, '#5a3d7a');
        capGradient.addColorStop(1, '#1a0d2e');

        ctx.fillStyle = capGradient;
        ctx.fillRect(capX, capY, capWidth, capHeight);

        // Líneas de textura de piedra (grietas horizontales)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 1;
        const lineSpacing = 20;
        const startLine = isTop ? y : y + lineSpacing - ((y) % lineSpacing);
        for (let lineY = startLine; lineY < y + height - capHeight; lineY += lineSpacing) {
            ctx.beginPath();
            ctx.moveTo(x + 2, lineY);
            ctx.lineTo(x + width - 2, lineY);
            ctx.stroke();
        }

        // Highlight sutil en el borde izquierdo
        ctx.strokeStyle = 'rgba(180, 140, 220, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 3, y);
        ctx.lineTo(x + 3, y + height);
        ctx.stroke();
    }
}

class PipeSystem {
    /**
     * @param {number} canvasWidth - Ancho del canvas
     * @param {number} canvasHeight - Altura del canvas
     */
    constructor(canvasWidth = GameConfig.CANVAS_WIDTH, canvasHeight = GameConfig.CANVAS_HEIGHT) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;

        this.pipes = [];
        this.gapSize = GameConfig.INITIAL_GAP_SIZE;   // 150px
        this.spacing = GameConfig.INITIAL_SPACING;     // 300px
        this.speed = GameConfig.INITIAL_PIPE_SPEED;    // 4px/frame
        this.lastDifficultyScore = 0;
    }

    /**
     * Inicializa el sistema generando la primera tubería
     */
    init() {
        this.pipes = [];
        this.generatePipe();
    }

    /**
     * Actualiza todas las tuberías, elimina las que salen del viewport
     * y genera nuevas cuando es necesario
     * @param {number} deltaTime - Factor de tiempo
     * @param {number} score - Puntuación actual (para progresión de dificultad)
     */
    update(deltaTime, score = 0) {
        // Aplicar progresión de dificultad cuando hay puntuación
        if (score > 0) {
            this.updateDifficulty(score);
        }

        // Actualizar posición de todas las tuberías
        for (const pipe of this.pipes) {
            pipe.update(deltaTime);
        }

        // Eliminar tuberías que han salido del viewport
        this.pipes = this.pipes.filter(pipe => !pipe.isOffScreen());

        // Generar nueva tubería si la última está suficientemente adentro
        const lastPipe = this.pipes[this.pipes.length - 1];
        if (!lastPipe || lastPipe.x <= this.canvasWidth - this.spacing) {
            this.generatePipe();
        }
    }

    /**
     * Aplica la progresión de dificultad según la puntuación actual.
     * Solo aplica cambios en hitos exactos y evita aplicar el mismo hito dos veces.
     * Requisitos: 3.4, 3.5, 3.7
     * @param {number} score - Puntuación actual
     */
    updateDifficulty(score) {
        if (score <= 0 || score === this.lastDifficultyScore) return;

        // Reducir hueco cada 10 puntos (mínimo 100px) — Requisito 3.4
        if (score % GameConfig.GAP_REDUCTION_INTERVAL === 0) {
            this.gapSize = Math.max(
                GameConfig.MIN_GAP_SIZE,
                this.gapSize - GameConfig.GAP_REDUCTION_AMOUNT
            );
        }

        // Reducir espaciado cada 20 puntos (mínimo 200px) — Requisito 3.5
        if (score % GameConfig.SPACING_REDUCTION_INTERVAL === 0) {
            this.spacing = Math.max(
                GameConfig.MIN_SPACING,
                this.spacing - GameConfig.SPACING_REDUCTION_AMOUNT
            );
        }

        // Aumentar velocidad cada 15 puntos (máximo 8px/frame) — Requisito 3.7
        if (score % GameConfig.SPEED_INCREASE_INTERVAL === 0) {
            this.speed = Math.min(
                GameConfig.MAX_PIPE_SPEED,
                this.speed + GameConfig.SPEED_INCREASE_AMOUNT
            );
        }

        this.lastDifficultyScore = score;
    }

    /**
     * Genera una nueva tubería en el borde derecho del canvas
     * con posición vertical aleatoria del hueco
     */
    generatePipe() {
        const minTopHeight = 50;
        const maxTopHeight = this.canvasHeight - this.gapSize - minTopHeight;
        const topHeight = Math.random() * (maxTopHeight - minTopHeight) + minTopHeight;

        const pipe = new Pipe({
            x: this.canvasWidth,
            topHeight,
            gapSize: this.gapSize,
            speed: this.speed
        });

        this.pipes.push(pipe);
    }

    /**
     * Reinicia el sistema a su estado inicial
     */
    reset() {
        this.pipes = [];
        this.gapSize = GameConfig.INITIAL_GAP_SIZE;
        this.spacing = GameConfig.INITIAL_SPACING;
        this.speed = GameConfig.INITIAL_PIPE_SPEED;
        this.lastDifficultyScore = 0;
        this.generatePipe();
    }

    /**
     * Retorna el array de tuberías activas
     * @returns {Pipe[]}
     */
    getPipes() {
        return this.pipes;
    }

    /**
     * Renderiza todas las tuberías
     * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
     */
    render(ctx) {
        for (const pipe of this.pipes) {
            pipe.render(ctx, this.canvasHeight);
        }
    }
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Pipe, PipeSystem };
}
