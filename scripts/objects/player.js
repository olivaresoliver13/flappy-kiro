/**
 * Flappy Kiro - Player Class
 * Representa el personaje fantasma controlable del jugador
 */

class Player extends GameObject {
    constructor(x = 100, y = 300) {
        super(x, y);
        
        // Configuración del jugador según los requisitos
        this.size = new Vector2(GameConfig.PLAYER_SIZE, GameConfig.PLAYER_SIZE); // 32x32 hitbox
        this.sprite = null;
        
        // Componente de física
        this.physics = new PhysicsComponent();
        this.physics.position.set(x, y);
        this.physics.velocity.set(GameConfig.HORIZONTAL_SPEED, 0); // 4 píxeles/frame horizontal
        this.physics.mass = 1.0;
        
        // Componente de colisión
        this.collider = new Collider(
            new Rectangle(x, y, this.size.x, this.size.y),
            false,
            (other) => this.onCollision(other)
        );
        
        // Estado del jugador
        this.isAlive = true;
        this.canJump = true;
        
        // Animación de flotación fantasmal
        this.floatAnimation = {
            time: 0,
            amplitude: 2,      // Amplitud de la oscilación en píxeles
            frequency: 0.05,   // Frecuencia de la oscilación
            offset: new Vector2(0, 0)
        };
        
        // Renderizado
        this.renderOffset = new Vector2(0, 0);
        this.layer = 1; // Capa de renderizado
        
        // Constantes de movimiento
        this.JUMP_FORCE = GameConfig.JUMP_FORCE; // -12 píxeles/frame
        this.HORIZONTAL_SPEED = GameConfig.HORIZONTAL_SPEED; // 4 píxeles/frame
        
        console.log('Player created at position:', this.position.toString());
    }

    /**
     * Inicializa el jugador con el sprite cargado
     * @param {AssetManager} assetManager - Gestor de assets
     */
    init(assetManager) {
        this.sprite = assetManager.getImage('ghosty');
        console.log('Player initialized with sprite');
    }

    /**
     * Hace que el fantasma salte hacia arriba
     */
    jump() {
        if (this.isAlive && this.canJump) {
            // Aplicar impulso de salto (-12 píxeles/frame)
            this.physics.velocity.y = this.JUMP_FORCE;
            console.log('Player jumped with force:', this.JUMP_FORCE);
        }
    }

    /**
     * Actualiza el jugador cada frame
     * @param {number} deltaTime - Tiempo transcurrido desde la última actualización
     */
    update(deltaTime) {
        if (!this.active || !this.isAlive) return;

        // Actualizar animación de flotación fantasmal
        this.updateFloatAnimation(deltaTime);
        
        // Mantener velocidad horizontal constante
        this.physics.velocity.x = this.HORIZONTAL_SPEED;
        
        // Actualizar posición desde el componente de física
        this.position.copy(this.physics.position);
        
        // Actualizar bounds del collider
        this.updateColliderBounds();
        
        // Verificar límites del mundo
        this.checkWorldBounds();
    }

    /**
     * Actualiza la animación de flotación fantasmal
     * @param {number} deltaTime - Tiempo transcurrido
     */
    updateFloatAnimation(deltaTime) {
        // Incrementar tiempo de animación
        this.floatAnimation.time += deltaTime * this.floatAnimation.frequency;
        
        // Calcular offset de flotación usando seno para movimiento suave
        const floatY = Math.sin(this.floatAnimation.time) * this.floatAnimation.amplitude;
        this.floatAnimation.offset.set(0, floatY);
        
        // Aplicar offset de renderizado
        this.renderOffset.copy(this.floatAnimation.offset);
    }

    /**
     * Actualiza los límites del collider basado en la posición actual
     */
    updateColliderBounds() {
        this.collider.updateBounds(
            this.position.x,
            this.position.y,
            this.size.x,
            this.size.y
        );
    }

    /**
     * Verifica colisiones con los límites del mundo
     * NOTE: Boundary collision is handled by CollisionSystem which emits 'game-over'.
     * This method is kept as a no-op to avoid double-triggering.
     */
    checkWorldBounds() {
        // Handled by CollisionSystem
    }

    /**
     * Maneja la muerte del jugador
     * @param {string} cause - Causa de la muerte ('ground', 'ceiling', 'pipe')
     */
    die(cause = 'unknown') {
        if (!this.isAlive) return;
        
        this.isAlive = false;
        this.canJump = false;
        
        console.log(`Player died due to: ${cause}`);
        
        // Emitir evento de muerte
        if (typeof GameEvents !== 'undefined') {
            GameEvents.emit('player-death', { cause, position: this.position.clone() });
        }
    }

    /**
     * Maneja colisiones con otros objetos
     * @param {Collider} other - Otro collider
     */
    onCollision(other) {
        if (!this.isAlive) return;
        
        // Determinar tipo de colisión y manejar apropiadamente
        if (other.gameObject && other.gameObject.constructor.name === 'Pipe') {
            this.die('pipe');
        }
    }

    /**
     * Renderiza el jugador en el canvas
     * @param {Renderer} renderer - Sistema de renderizado
     */
    render(renderer) {
        if (!this.visible || !this.sprite) return;
        
        // Calcular posición de renderizado con offset de flotación
        const renderX = this.position.x + this.renderOffset.x;
        const renderY = this.position.y + this.renderOffset.y;
        
        // Dibujar sprite del fantasma
        renderer.drawSprite(
            this.sprite,
            renderX,
            renderY,
            this.size.x,
            this.size.y
        );
        
        // Debug: dibujar hitbox si está habilitado
        if (GameConfig.DEBUG_DRAW_HITBOXES) {
            renderer.drawRectangle(
                this.position.x,
                this.position.y,
                this.size.x,
                this.size.y,
                'rgba(255, 0, 0, 0.3)'
            );
        }
    }

    /**
     * Reinicia el jugador a su estado inicial
     * @param {number} x - Posición X inicial
     * @param {number} y - Posición Y inicial
     */
    reset(x = 100, y = 300) {
        this.position.set(x, y);
        this.physics.position.set(x, y);
        this.physics.velocity.set(this.HORIZONTAL_SPEED, 0);
        this.physics.acceleration.set(0, 0);
        
        this.isAlive = true;
        this.canJump = true;
        this.active = true;
        this.visible = true;
        
        // Reiniciar animación
        this.floatAnimation.time = 0;
        this.renderOffset.set(0, 0);
        
        // Actualizar collider
        this.updateColliderBounds();
        
        console.log('Player reset to position:', this.position.toString());
    }

    /**
     * Obtiene información de debug del jugador
     * @returns {Object} Información de debug
     */
    getDebugInfo() {
        return {
            position: this.position.toObject(),
            velocity: this.physics.velocity.toObject(),
            acceleration: this.physics.acceleration.toObject(),
            isAlive: this.isAlive,
            canJump: this.canJump,
            floatOffset: this.renderOffset.toObject(),
            bounds: {
                x: this.collider.bounds.x,
                y: this.collider.bounds.y,
                width: this.collider.bounds.width,
                height: this.collider.bounds.height
            }
        };
    }

    /**
     * Obtiene la posición del centro del jugador
     * @returns {Vector2} Posición del centro
     */
    getCenter() {
        return new Vector2(
            this.position.x + this.size.x / 2,
            this.position.y + this.size.y / 2
        );
    }

    /**
     * Verifica si el jugador está dentro de los límites especificados
     * @param {Rectangle} bounds - Límites a verificar
     * @returns {boolean} True si está dentro de los límites
     */
    isWithinBounds(bounds) {
        return this.collider.bounds.intersects(bounds);
    }

    /**
     * Aplica una fuerza externa al jugador
     * @param {Vector2} force - Fuerza a aplicar
     */
    applyForce(force) {
        if (this.isAlive) {
            this.physics.applyForce(force);
        }
    }

    /**
     * Obtiene la velocidad actual del jugador
     * @returns {Vector2} Velocidad actual
     */
    getVelocity() {
        return this.physics.velocity.clone();
    }

    /**
     * Establece la velocidad del jugador
     * @param {Vector2} velocity - Nueva velocidad
     */
    setVelocity(velocity) {
        this.physics.velocity.copy(velocity);
    }
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Player;
}