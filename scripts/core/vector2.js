/**
 * Flappy Kiro - Vector2 Utility Class
 * 2D vector mathematics for position, velocity, and acceleration calculations
 */

class Vector2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    // Static factory methods
    static zero() {
        return new Vector2(0, 0);
    }

    static one() {
        return new Vector2(1, 1);
    }

    static up() {
        return new Vector2(0, -1);
    }

    static down() {
        return new Vector2(0, 1);
    }

    static left() {
        return new Vector2(-1, 0);
    }

    static right() {
        return new Vector2(1, 0);
    }

    static fromAngle(angle, magnitude = 1) {
        return new Vector2(
            Math.cos(angle) * magnitude,
            Math.sin(angle) * magnitude
        );
    }

    // Basic operations (immutable - return new vectors)
    add(other) {
        if (typeof other === 'number') {
            return new Vector2(this.x + other, this.y + other);
        }
        return new Vector2(this.x + other.x, this.y + other.y);
    }

    subtract(other) {
        if (typeof other === 'number') {
            return new Vector2(this.x - other, this.y - other);
        }
        return new Vector2(this.x - other.x, this.y - other.y);
    }

    multiply(scalar) {
        if (typeof scalar === 'object') {
            // Component-wise multiplication
            return new Vector2(this.x * scalar.x, this.y * scalar.y);
        }
        return new Vector2(this.x * scalar, this.y * scalar);
    }

    divide(scalar) {
        if (scalar === 0) {
            console.warn('Division by zero in Vector2.divide()');
            return new Vector2(this.x, this.y);
        }
        if (typeof scalar === 'object') {
            // Component-wise division
            return new Vector2(
                scalar.x !== 0 ? this.x / scalar.x : this.x,
                scalar.y !== 0 ? this.y / scalar.y : this.y
            );
        }
        return new Vector2(this.x / scalar, this.y / scalar);
    }

    // Mutable operations (modify this vector)
    addMut(other) {
        if (typeof other === 'number') {
            this.x += other;
            this.y += other;
        } else {
            this.x += other.x;
            this.y += other.y;
        }
        return this;
    }

    subtractMut(other) {
        if (typeof other === 'number') {
            this.x -= other;
            this.y -= other;
        } else {
            this.x -= other.x;
            this.y -= other.y;
        }
        return this;
    }

    multiplyMut(scalar) {
        if (typeof scalar === 'object') {
            this.x *= scalar.x;
            this.y *= scalar.y;
        } else {
            this.x *= scalar;
            this.y *= scalar;
        }
        return this;
    }

    divideMut(scalar) {
        if (scalar === 0) {
            console.warn('Division by zero in Vector2.divideMut()');
            return this;
        }
        if (typeof scalar === 'object') {
            if (scalar.x !== 0) this.x /= scalar.x;
            if (scalar.y !== 0) this.y /= scalar.y;
        } else {
            this.x /= scalar;
            this.y /= scalar;
        }
        return this;
    }

    // Vector properties
    get magnitude() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    get magnitudeSquared() {
        return this.x * this.x + this.y * this.y;
    }

    get angle() {
        return Math.atan2(this.y, this.x);
    }

    // Vector operations
    normalize() {
        const mag = this.magnitude;
        if (mag === 0) {
            return new Vector2(0, 0);
        }
        return new Vector2(this.x / mag, this.y / mag);
    }

    normalizeMut() {
        const mag = this.magnitude;
        if (mag === 0) {
            this.x = 0;
            this.y = 0;
        } else {
            this.x /= mag;
            this.y /= mag;
        }
        return this;
    }

    dot(other) {
        return this.x * other.x + this.y * other.y;
    }

    cross(other) {
        // 2D cross product returns scalar (z-component of 3D cross product)
        return this.x * other.y - this.y * other.x;
    }

    distance(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    distanceSquared(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        return dx * dx + dy * dy;
    }

    // Utility methods
    clone() {
        return new Vector2(this.x, this.y);
    }

    copy(other) {
        this.x = other.x;
        this.y = other.y;
        return this;
    }

    set(x, y) {
        this.x = x;
        this.y = y;
        return this;
    }

    equals(other, tolerance = 0.0001) {
        return Math.abs(this.x - other.x) < tolerance && 
               Math.abs(this.y - other.y) < tolerance;
    }

    isZero(tolerance = 0.0001) {
        return Math.abs(this.x) < tolerance && Math.abs(this.y) < tolerance;
    }

    // Interpolation
    lerp(other, t) {
        t = Math.max(0, Math.min(1, t)); // Clamp t to [0, 1]
        return new Vector2(
            this.x + (other.x - this.x) * t,
            this.y + (other.y - this.y) * t
        );
    }

    lerpMut(other, t) {
        t = Math.max(0, Math.min(1, t)); // Clamp t to [0, 1]
        this.x = this.x + (other.x - this.x) * t;
        this.y = this.y + (other.y - this.y) * t;
        return this;
    }

    // Clamping
    clamp(min, max) {
        return new Vector2(
            Math.max(min.x, Math.min(max.x, this.x)),
            Math.max(min.y, Math.min(max.y, this.y))
        );
    }

    clampMut(min, max) {
        this.x = Math.max(min.x, Math.min(max.x, this.x));
        this.y = Math.max(min.y, Math.min(max.y, this.y));
        return this;
    }

    clampMagnitude(maxLength) {
        const mag = this.magnitude;
        if (mag > maxLength) {
            return this.normalize().multiply(maxLength);
        }
        return new Vector2(this.x, this.y);
    }

    clampMagnitudeMut(maxLength) {
        const mag = this.magnitude;
        if (mag > maxLength) {
            this.normalizeMut().multiplyMut(maxLength);
        }
        return this;
    }

    // Rotation
    rotate(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return new Vector2(
            this.x * cos - this.y * sin,
            this.x * sin + this.y * cos
        );
    }

    rotateMut(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const newX = this.x * cos - this.y * sin;
        const newY = this.x * sin + this.y * cos;
        this.x = newX;
        this.y = newY;
        return this;
    }

    // Reflection
    reflect(normal) {
        // Reflect this vector across the given normal
        const dot = this.dot(normal);
        return this.subtract(normal.multiply(2 * dot));
    }

    reflectMut(normal) {
        const dot = this.dot(normal);
        const reflection = normal.multiply(2 * dot);
        this.subtractMut(reflection);
        return this;
    }

    // String representation
    toString() {
        return `Vector2(${this.x.toFixed(2)}, ${this.y.toFixed(2)})`;
    }

    toArray() {
        return [this.x, this.y];
    }

    toObject() {
        return { x: this.x, y: this.y };
    }

    // Static utility methods
    static lerp(a, b, t) {
        return a.lerp(b, t);
    }

    static distance(a, b) {
        return a.distance(b);
    }

    static dot(a, b) {
        return a.dot(b);
    }

    static cross(a, b) {
        return a.cross(b);
    }

    static angle(a, b) {
        return Math.atan2(b.y - a.y, b.x - a.x);
    }

    static random(minX = -1, maxX = 1, minY = -1, maxY = 1) {
        return new Vector2(
            Math.random() * (maxX - minX) + minX,
            Math.random() * (maxY - minY) + minY
        );
    }

    static randomUnit() {
        const angle = Math.random() * Math.PI * 2;
        return Vector2.fromAngle(angle);
    }

    // Physics helpers
    static applyGravity(velocity, gravity = 0.8, maxFallSpeed = 15) {
        const newVelocity = velocity.clone();
        newVelocity.y += gravity;
        if (newVelocity.y > maxFallSpeed) {
            newVelocity.y = maxFallSpeed;
        }
        return newVelocity;
    }

    static applyFriction(velocity, friction = 0.98) {
        return velocity.multiply(friction);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Vector2;
}