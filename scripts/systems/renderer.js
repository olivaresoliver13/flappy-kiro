/**
 * Flappy Kiro - Renderer System
 * Handles all canvas rendering operations with optimization
 */

class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.camera = new Camera();
        
        // Rendering state
        this.clearColor = '#000000';
        this.quality = 'high';
        
        // Performance tracking
        this.drawCalls = 0;
        this.culledObjects = 0;
        this._batchActive = false;
        
        // Configure context
        this.setupContext();
    }

    setupContext() {
        // Optimize for pixel art
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.textBaseline = 'top';
        
        // Set default styles
        this.ctx.fillStyle = '#ffffff';
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1;
    }

    clear(color = this.clearColor) {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Reset counters
        this.drawCalls = 0;
        this.culledObjects = 0;
    }

    // Sprite rendering
    drawSprite(sprite, x, y, width = null, height = null, alpha = 1.0) {
        if (!sprite || !this.isInViewport(x, y, width || sprite.width, height || sprite.height)) {
            this.culledObjects++;
            return;
        }
        
        const prevAlpha = this.ctx.globalAlpha;
        this.ctx.globalAlpha = alpha;
        
        try {
            if (width !== null && height !== null) {
                this.ctx.drawImage(sprite, x - this.camera.x, y - this.camera.y, width, height);
            } else {
                this.ctx.drawImage(sprite, x - this.camera.x, y - this.camera.y);
            }
            this.drawCalls++;
        } catch (error) {
            console.warn('Error drawing sprite:', error);
        }
        
        this.ctx.globalAlpha = prevAlpha;
    }

    drawSpriteRotated(sprite, x, y, rotation, width = null, height = null, alpha = 1.0) {
        if (!sprite || !this.isInViewport(x, y, width || sprite.width, height || sprite.height)) {
            this.culledObjects++;
            return;
        }
        
        const prevAlpha = this.ctx.globalAlpha;
        this.ctx.globalAlpha = alpha;
        
        this.ctx.save();
        
        const drawWidth = width || sprite.width;
        const drawHeight = height || sprite.height;
        const centerX = x - this.camera.x + drawWidth / 2;
        const centerY = y - this.camera.y + drawHeight / 2;
        
        this.ctx.translate(centerX, centerY);
        this.ctx.rotate(rotation);
        
        try {
            this.ctx.drawImage(sprite, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
            this.drawCalls++;
        } catch (error) {
            console.warn('Error drawing rotated sprite:', error);
        }
        
        this.ctx.restore();
        this.ctx.globalAlpha = prevAlpha;
    }

    // Shape rendering
    drawRectangle(x, y, width, height, color = '#ffffff', filled = true, alpha = 1.0) {
        if (!this.isInViewport(x, y, width, height)) {
            this.culledObjects++;
            return;
        }
        
        const prevAlpha = this.ctx.globalAlpha;
        this.ctx.globalAlpha = alpha;
        
        const drawX = x - this.camera.x;
        const drawY = y - this.camera.y;
        
        if (filled) {
            this.ctx.fillStyle = color;
            this.ctx.fillRect(drawX, drawY, width, height);
        } else {
            this.ctx.strokeStyle = color;
            this.ctx.strokeRect(drawX, drawY, width, height);
        }
        
        this.ctx.globalAlpha = prevAlpha;
        this.drawCalls++;
    }

    drawCircle(x, y, radius, color = '#ffffff', filled = true, alpha = 1.0) {
        if (!this.isInViewport(x - radius, y - radius, radius * 2, radius * 2)) {
            this.culledObjects++;
            return;
        }
        
        const prevAlpha = this.ctx.globalAlpha;
        this.ctx.globalAlpha = alpha;
        
        this.ctx.beginPath();
        this.ctx.arc(x - this.camera.x, y - this.camera.y, radius, 0, Math.PI * 2);
        
        if (filled) {
            this.ctx.fillStyle = color;
            this.ctx.fill();
        } else {
            this.ctx.strokeStyle = color;
            this.ctx.stroke();
        }
        
        this.ctx.globalAlpha = prevAlpha;
        this.drawCalls++;
    }

    drawLine(x1, y1, x2, y2, color = '#ffffff', width = 1, alpha = 1.0) {
        const prevAlpha = this.ctx.globalAlpha;
        const prevLineWidth = this.ctx.lineWidth;
        
        this.ctx.globalAlpha = alpha;
        this.ctx.lineWidth = width;
        this.ctx.strokeStyle = color;
        
        this.ctx.beginPath();
        this.ctx.moveTo(x1 - this.camera.x, y1 - this.camera.y);
        this.ctx.lineTo(x2 - this.camera.x, y2 - this.camera.y);
        this.ctx.stroke();
        
        this.ctx.globalAlpha = prevAlpha;
        this.ctx.lineWidth = prevLineWidth;
        this.drawCalls++;
    }

    // Text rendering
    drawText(text, x, y, font = '24px Arial', color = '#ffffff', align = 'left', alpha = 1.0) {
        const prevAlpha = this.ctx.globalAlpha;
        const prevFont = this.ctx.font;
        const prevTextAlign = this.ctx.textAlign;
        
        this.ctx.globalAlpha = alpha;
        this.ctx.font = font;
        this.ctx.fillStyle = color;
        this.ctx.textAlign = align;
        
        this.ctx.fillText(text, x - this.camera.x, y - this.camera.y);
        
        this.ctx.globalAlpha = prevAlpha;
        this.ctx.font = prevFont;
        this.ctx.textAlign = prevTextAlign;
        this.drawCalls++;
    }

    drawTextWithShadow(text, x, y, font = '24px Arial', color = '#ffffff', shadowColor = '#000000', shadowOffset = 2, align = 'left', alpha = 1.0) {
        // Draw shadow first
        this.drawText(text, x + shadowOffset, y + shadowOffset, font, shadowColor, align, alpha * 0.5);
        // Draw main text
        this.drawText(text, x, y, font, color, align, alpha);
    }

    // Gradient and effects
    drawGradientRectangle(x, y, width, height, colorStart, colorEnd, vertical = false, alpha = 1.0) {
        if (!this.isInViewport(x, y, width, height)) {
            this.culledObjects++;
            return;
        }
        
        const prevAlpha = this.ctx.globalAlpha;
        this.ctx.globalAlpha = alpha;
        
        const drawX = x - this.camera.x;
        const drawY = y - this.camera.y;
        
        const gradient = vertical 
            ? this.ctx.createLinearGradient(drawX, drawY, drawX, drawY + height)
            : this.ctx.createLinearGradient(drawX, drawY, drawX + width, drawY);
        
        gradient.addColorStop(0, colorStart);
        gradient.addColorStop(1, colorEnd);
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(drawX, drawY, width, height);
        
        this.ctx.globalAlpha = prevAlpha;
        this.drawCalls++;
    }

    // Viewport culling
    isInViewport(x, y, width, height) {
        const margin = 50; // Small margin for objects partially off-screen
        
        return !(x + width < this.camera.x - margin ||
                x > this.camera.x + this.canvas.width + margin ||
                y + height < this.camera.y - margin ||
                y > this.camera.y + this.canvas.height + margin);
    }

    // Camera controls
    setCamera(x, y) {
        this.camera.setPosition(x, y);
    }

    moveCamera(deltaX, deltaY) {
        this.camera.move(deltaX, deltaY);
    }

    getCameraPosition() {
        return this.camera.getPosition();
    }

    // Convenience alias for drawRectangle
    drawRect(x, y, width, height, color = '#ffffff', alpha = 1.0) {
        this.drawRectangle(x, y, width, height, color, true, alpha);
    }

    drawRoundRect(x, y, width, height, radius = 8, color = '#ffffff', alpha = 1.0) {
        if (!this.isInViewport(x, y, width, height)) {
            this.culledObjects++;
            return;
        }

        const prevAlpha = this.ctx.globalAlpha;
        this.ctx.globalAlpha = alpha;

        const drawX = x - this.camera.x;
        const drawY = y - this.camera.y;
        const r = Math.min(radius, width / 2, height / 2);

        this.ctx.beginPath();
        this.ctx.moveTo(drawX + r, drawY);
        this.ctx.lineTo(drawX + width - r, drawY);
        this.ctx.arcTo(drawX + width, drawY, drawX + width, drawY + r, r);
        this.ctx.lineTo(drawX + width, drawY + height - r);
        this.ctx.arcTo(drawX + width, drawY + height, drawX + width - r, drawY + height, r);
        this.ctx.lineTo(drawX + r, drawY + height);
        this.ctx.arcTo(drawX, drawY + height, drawX, drawY + height - r, r);
        this.ctx.lineTo(drawX, drawY + r);
        this.ctx.arcTo(drawX, drawY, drawX + r, drawY, r);
        this.ctx.closePath();

        this.ctx.fillStyle = color;
        this.ctx.fill();

        this.ctx.globalAlpha = prevAlpha;
        this.drawCalls++;
    }

    // Sprite batching - group multiple draw calls for better performance
    beginBatch() {
        this.ctx.save();
        this._batchActive = true;
    }

    endBatch() {
        if (this._batchActive) {
            this.ctx.restore();
            this._batchActive = false;
        }
    }

    /**
     * Draws multiple sprites in a single batched pass.
     * Each item: { sprite, x, y, width, height, alpha }
     * @param {Array} items
     */
    drawBatch(items) {
        if (!items || items.length === 0) return;

        this.beginBatch();
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const { sprite, x, y, width = null, height = null, alpha = 1.0 } = item;

            if (!sprite || !this.isInViewport(x, y, width || sprite.width, height || sprite.height)) {
                this.culledObjects++;
                continue;
            }

            this.ctx.globalAlpha = alpha;
            try {
                if (width !== null && height !== null) {
                    this.ctx.drawImage(sprite, x - this.camera.x, y - this.camera.y, width, height);
                } else {
                    this.ctx.drawImage(sprite, x - this.camera.x, y - this.camera.y);
                }
                this.drawCalls++;
            } catch (error) {
                console.warn('Error drawing batched sprite:', error);
            }
        }
        this.endBatch();
    }

    // Canvas state management
    save() {
        this.ctx.save();
    }

    restore() {
        this.ctx.restore();
    }

    // Transform methods
    translate(x, y) {
        this.ctx.translate(x, y);
    }

    rotate(angle) {
        this.ctx.rotate(angle);
    }

    scale(x, y) {
        this.ctx.scale(x, y);
    }

    // Global alpha control
    setAlpha(alpha) {
        this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    }

    // Quality settings
    setQuality(quality) {
        this.quality = quality;
        
        switch (quality) {
            case 'low':
                this.ctx.imageSmoothingEnabled = false;
                break;
            case 'medium':
                this.ctx.imageSmoothingEnabled = false;
                break;
            case 'high':
                this.ctx.imageSmoothingEnabled = false; // Keep pixel art style
                break;
        }
        
        console.log(`Renderer quality set to: ${quality}`);
    }

    getQuality() {
        return this.quality;
    }

    // Performance metrics
    getDrawCalls() {
        return this.drawCalls;
    }

    getCulledObjects() {
        return this.culledObjects;
    }

    resetCounters() {
        this.drawCalls = 0;
        this.culledObjects = 0;
    }

    // Debug rendering
    drawDebugInfo(x = 10, y = 10) {
        if (!window.DEBUG_MODE) return;
        
        const debugText = [
            `Draw Calls: ${this.drawCalls}`,
            `Culled: ${this.culledObjects}`,
            `Camera: (${this.camera.x.toFixed(1)}, ${this.camera.y.toFixed(1)})`,
            `Quality: ${this.quality}`
        ];
        
        // Draw debug background
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(x, y, 200, debugText.length * 20 + 10);
        
        // Draw debug text
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = '12px monospace';
        this.ctx.textAlign = 'left';
        
        debugText.forEach((text, index) => {
            this.ctx.fillText(text, x + 5, y + 15 + index * 20);
        });
    }

    drawBoundingBox(x, y, width, height, color = '#ff0000') {
        if (!window.DEBUG_MODE) return;
        
        this.drawRectangle(x, y, width, height, color, false, 0.5);
    }
}

/**
 * Camera class for viewport management
 */
class Camera {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
        this.targetX = x;
        this.targetY = y;
        this.followSpeed = 0.1;
    }

    setPosition(x, y) {
        this.x = x;
        this.y = y;
        this.targetX = x;
        this.targetY = y;
    }

    setTarget(x, y) {
        this.targetX = x;
        this.targetY = y;
    }

    move(deltaX, deltaY) {
        this.x += deltaX;
        this.y += deltaY;
        this.targetX = this.x;
        this.targetY = this.y;
    }

    update(deltaTime) {
        // Smooth camera following
        const lerpFactor = 1 - Math.pow(1 - this.followSpeed, deltaTime / 16.67);
        
        this.x += (this.targetX - this.x) * lerpFactor;
        this.y += (this.targetY - this.y) * lerpFactor;
    }

    getPosition() {
        return new Vector2(this.x, this.y);
    }

    setFollowSpeed(speed) {
        this.followSpeed = Math.max(0, Math.min(1, speed));
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Renderer, Camera };
}