/**
 * Flappy Kiro - Physics System
 * Maneja la gravedad, velocidad y movimiento de los objetos del juego
 */

/**
 * Sistema de física que maneja gravedad, velocidad y movimiento
 * Implementa las constantes de física definidas en los requisitos
 */
class PhysicsSystem {
    constructor() {
        // Constantes de física según los requisitos
        this.gravity = GameConfig.GRAVITY;           // 0.8 píxeles por frame²
        this.maxFallSpeed = GameConfig.MAX_FALL_SPEED; // 15 píxeles por frame
        this.entities = new Set();
    }

    /**
     * Registra una entidad para ser procesada por el sistema de física
     * @param {PhysicsComponent} entity - Entidad con componente de física
     */
    addEntity(entity) {
        if (entity && entity.position && entity.velocity && entity.acceleration) {
            this.entities.add(entity);
        } else {
            console.warn('PhysicsSystem: Entity must have position, velocity, and acceleration properties');
        }
    }

    /**
     * Desregistra una entidad del sistema de física
     * @param {PhysicsComponent} entity - Entidad a remover
     */
    removeEntity(entity) {
        this.entities.delete(entity);
    }

    /**
     * Limpia todas las entidades del sistema
     */
    clear() {
        this.entities.clear();
    }

    /**
     * Aplica gravedad a una entidad específica
     * @param {PhysicsComponent} entity - Entidad a la que aplicar gravedad
     */
    applyGravity(entity) {
        // Aplicar aceleración gravitacional hacia abajo
        entity.acceleration.y += this.gravity;
    }

    /**
     * Limita la velocidad de caída de una entidad
     * @param {PhysicsComponent} entity - Entidad a limitar
     */
    limitFallSpeed(entity) {
        // Limitar velocidad de caída máxima
        if (entity.velocity.y > this.maxFallSpeed) {
            entity.velocity.y = this.maxFallSpeed;
        }
    }

    /**
     * Aplica una fuerza a una entidad
     * @param {PhysicsComponent} entity - Entidad objetivo
     * @param {Vector2} force - Fuerza a aplicar
     */
    applyForce(entity, force) {
        if (entity && force) {
            // F = ma, entonces a = F/m
            const acceleration = force.divide(entity.mass || 1.0);
            entity.acceleration.addMut(acceleration);
        }
    }

    /**
     * Aplica un impulso instantáneo a una entidad
     * @param {PhysicsComponent} entity - Entidad objetivo
     * @param {Vector2} impulse - Impulso a aplicar
     */
    applyImpulse(entity, impulse) {
        if (entity && impulse) {
            // Impulso afecta directamente la velocidad
            entity.velocity.addMut(impulse.divide(entity.mass || 1.0));
        }
    }

    /**
     * Actualiza la física de una entidad individual
     * @param {PhysicsComponent} entity - Entidad a actualizar
     * @param {number} deltaTime - Tiempo transcurrido desde la última actualización
     */
    updateEntity(entity, deltaTime) {
        if (!entity || !entity.position || !entity.velocity || !entity.acceleration) {
            return;
        }

        // Aplicar gravedad automáticamente
        this.applyGravity(entity);

        // Actualizar velocidad con aceleración
        entity.velocity.addMut(entity.acceleration.multiply(deltaTime));

        // Limitar velocidad de caída
        this.limitFallSpeed(entity);

        // Actualizar posición con velocidad
        entity.position.addMut(entity.velocity.multiply(deltaTime));

        // Resetear aceleración para el siguiente frame
        entity.acceleration.set(0, 0);
    }

    /**
     * Actualiza todas las entidades registradas en el sistema
     * @param {number} deltaTime - Tiempo transcurrido desde la última actualización
     */
    update(deltaTime) {
        // Normalizar deltaTime para consistencia
        const normalizedDeltaTime = Math.min(deltaTime / GameConfig.FRAME_TIME, 2.0);

        // Actualizar todas las entidades
        for (const entity of this.entities) {
            this.updateEntity(entity, normalizedDeltaTime);
        }
    }

    /**
     * Obtiene el número de entidades registradas
     * @returns {number} Número de entidades
     */
    getEntityCount() {
        return this.entities.size;
    }

    /**
     * Verifica si una entidad está registrada
     * @param {PhysicsComponent} entity - Entidad a verificar
     * @returns {boolean} True si está registrada
     */
    hasEntity(entity) {
        return this.entities.has(entity);
    }

    /**
     * Configura los parámetros de gravedad
     * @param {number} gravity - Nueva gravedad en píxeles por frame²
     */
    setGravity(gravity) {
        if (typeof gravity === 'number' && gravity >= 0) {
            this.gravity = gravity;
        } else {
            console.warn('PhysicsSystem: Gravity must be a non-negative number');
        }
    }

    /**
     * Configura la velocidad máxima de caída
     * @param {number} maxFallSpeed - Nueva velocidad máxima en píxeles por frame
     */
    setMaxFallSpeed(maxFallSpeed) {
        if (typeof maxFallSpeed === 'number' && maxFallSpeed > 0) {
            this.maxFallSpeed = maxFallSpeed;
        } else {
            console.warn('PhysicsSystem: Max fall speed must be a positive number');
        }
    }

    /**
     * Obtiene los parámetros actuales de física
     * @returns {Object} Objeto con los parámetros actuales
     */
    getPhysicsParams() {
        return {
            gravity: this.gravity,
            maxFallSpeed: this.maxFallSpeed,
            entityCount: this.entities.size
        };
    }

    /**
     * Resetea todos los parámetros a los valores por defecto
     */
    reset() {
        this.gravity = GameConfig.GRAVITY;
        this.maxFallSpeed = GameConfig.MAX_FALL_SPEED;
        this.entities.clear();
    }

    /**
     * Método estático para crear un componente de física básico
     * @param {number} x - Posición X inicial
     * @param {number} y - Posición Y inicial
     * @param {number} mass - Masa del objeto (opcional, por defecto 1.0)
     * @returns {PhysicsComponent} Nuevo componente de física
     */
    static createPhysicsComponent(x = 0, y = 0, mass = 1.0) {
        const component = new PhysicsComponent();
        component.position.set(x, y);
        component.velocity.set(0, 0);
        component.acceleration.set(0, 0);
        component.mass = mass;
        return component;
    }

    /**
     * Método estático para aplicar gravedad usando Vector2 helper
     * @param {Vector2} velocity - Velocidad actual
     * @param {number} gravity - Gravedad a aplicar (opcional)
     * @param {number} maxFallSpeed - Velocidad máxima de caída (opcional)
     * @returns {Vector2} Nueva velocidad con gravedad aplicada
     */
    static applyGravityToVelocity(velocity, gravity = GameConfig.GRAVITY, maxFallSpeed = GameConfig.MAX_FALL_SPEED) {
        return Vector2.applyGravity(velocity, gravity, maxFallSpeed);
    }
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PhysicsSystem;
}