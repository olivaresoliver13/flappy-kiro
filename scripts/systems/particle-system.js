/**
 * Flappy Kiro - Particle System
 * Handles visual particle effects with object pooling for performance.
 * Supports ghost trail and death explosion effects.
 * Validates: Requirements 8.6, 9.5
 */

/**
 * Represents a single particle in the system.
 */
class Particle {
    constructor() {
        this.position = new Vector2(0, 0);
        this.velocity = new Vector2(0, 0);
        this.color = '#ffffff';
        this.life = 0;
        this.maxLife = 1000;
        this.size = 4;
        this.alpha = 0;
        this._active = false;
    }

    /**
     * Resets the particle with a new configuration (used for pooling).
     * @param {Object} config - { position, velocity, color, life, size }
     */
    reset(config) {
        this.position = config.position ? config.position.clone() : new Vector2(0, 0);
        this.velocity = config.velocity ? config.velocity.clone() : new Vector2(0, 0);
        this.color = config.color || '#ffffff';
        this.maxLife = config.life || 1000;
        this.life = this.maxLife;
        this.size = config.size || 4;
        this.alpha = 1;
        this._active = true;
    }

    /**
     * Updates position, decreases life, and recalculates alpha.
     * @param {number} deltaTime - Time elapsed in milliseconds
     */
    update(deltaTime) {
        if (!this._active) return;

        this.position.addMut(this.velocity.multiply(deltaTime / 16.67));
        this.life -= deltaTime;

        if (this.life <= 0) {
            this.life = 0;
            this._active = false;
            this.alpha = 0;
        } else {
            this.alpha = this.life / this.maxLife;
        }
    }

    /**
     * Returns true if the particle is still alive.
     * @returns {boolean}
     */
    isAlive() {
        return this._active && this.life > 0;
    }
}

/**
 * Manages a pool of particles for efficient visual effects.
 */
class ParticleSystem {
    /**
     * @param {number} maxParticles - Maximum number of particles in the pool
     */
    constructor(maxParticles = 100) {
        this._pool = [];
        this._active = [];
        this._maxParticles = maxParticles;
        this._initPool(maxParticles);
    }

    _initPool(size) {
        this._pool = [];
        this._active = [];
        for (let i = 0; i < size; i++) {
            this._pool.push(new Particle());
        }
    }

    /**
     * Emits a particle with the given configuration.
     * @param {Object} config - { position, velocity, color, life, size }
     */
    emit(config) {
        let particle = null;

        if (this._pool.length > 0) {
            particle = this._pool.pop();
        } else if (this._active.length >= this._maxParticles) {
            // Recycle the oldest active particle
            particle = this._active.shift();
        } else {
            particle = new Particle();
        }

        particle.reset(config);
        this._active.push(particle);
    }

    /**
     * Updates all active particles and returns expired ones to the pool.
     * @param {number} deltaTime - Time elapsed in milliseconds
     */
    update(deltaTime) {
        const stillActive = [];
        for (let i = 0; i < this._active.length; i++) {
            const p = this._active[i];
            p.update(deltaTime);
            if (p.isAlive()) {
                stillActive.push(p);
            } else {
                this._pool.push(p);
            }
        }
        this._active = stillActive;
    }

    /**
     * Renders all active particles as circles on the canvas context.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        for (let i = 0; i < this._active.length; i++) {
            const p = this._active[i];
            if (!p.isAlive()) continue;

            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.position.x, p.position.y, Math.max(0.1, p.size), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    /**
     * Creates a ghost trail effect at the given position.
     * Emits white/purple particles behind the ghost.
     * @param {Vector2} position
     */
    createGhostTrail(position) {
        const colors = ['rgba(255,255,255,0.7)', 'rgba(180,100,255,0.6)', 'rgba(200,150,255,0.5)'];
        const color = colors[Math.floor(Math.random() * colors.length)];

        this.emit({
            position: position.clone(),
            velocity: new Vector2(
                (Math.random() * 2 - 1) * 0.5,
                (Math.random() * 2 - 1) * 0.5
            ),
            color: color,
            life: 400 + Math.random() * 300,
            size: 2 + Math.random() * 3
        });
    }

    /**
     * Creates a death explosion effect at the given position.
     * Emits 20 red/orange particles in all directions.
     * @param {Vector2} position
     */
    createDeathExplosion(position) {
        const count = 20;
        const colors = ['#ff4444', '#ff6600', '#ff8800', '#ffaa00'];

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const speed = 3 + Math.random() * 4;
            const color = colors[Math.floor(Math.random() * colors.length)];

            this.emit({
                position: position.clone(),
                velocity: new Vector2(
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed
                ),
                color: color,
                life: 800 + Math.random() * 600,
                size: 4 + Math.random() * 4
            });
        }
    }

    /**
     * Adjusts the pool size to a new maximum.
     * @param {number} max - New maximum particle count
     */
    setMaxParticles(max) {
        this._maxParticles = max;

        // Trim active particles if over new limit
        while (this._active.length > max) {
            const p = this._active.shift();
            this._pool.push(p);
        }

        // Trim pool to avoid excessive memory
        const totalNeeded = max - this._active.length;
        if (this._pool.length > totalNeeded) {
            this._pool.length = Math.max(0, totalNeeded);
        }
    }

    /**
     * Clears all active particles and returns them to the pool.
     */
    reset() {
        for (let i = 0; i < this._active.length; i++) {
            this._active[i]._active = false;
            this._pool.push(this._active[i]);
        }
        this._active = [];
    }

    /**
     * Returns the number of currently active particles.
     * @returns {number}
     */
    getActiveCount() {
        return this._active.length;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Particle, ParticleSystem };
}
