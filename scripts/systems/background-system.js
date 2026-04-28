/**
 * Flappy Kiro - Parallax Background System
 * Procedurally drawn haunted cemetery/castle background with multi-layer parallax scrolling.
 * Uses a purple/blue color palette for a ghostly atmosphere.
 */

class BackgroundLayer {
    /**
     * @param {number} speed - Scroll speed in pixels per frame
     * @param {number} canvasWidth
     * @param {number} canvasHeight
     */
    constructor(speed, canvasWidth, canvasHeight) {
        this.speed = speed;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.scrollX = 0;
    }

    /**
     * Advance the scroll position.
     * @param {number} deltaTime - Time since last frame (ms)
     */
    update(deltaTime) {
        // speed is in px/frame; deltaTime is in ms at ~16.67ms/frame
        this.scrollX -= this.speed * (deltaTime / 16.667);
        if (this.scrollX <= -this.canvasWidth) {
            this.scrollX += this.canvasWidth;
        }
    }

    /**
     * Draw the layer twice side-by-side for seamless looping.
     * Subclasses override _drawContent to paint one tile-width of content.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        ctx.save();
        // First copy
        ctx.translate(this.scrollX, 0);
        this._drawContent(ctx);
        // Second copy (seamless repeat)
        ctx.translate(this.canvasWidth, 0);
        this._drawContent(ctx);
        ctx.restore();
    }

    /** Override in subclasses to draw one tile of content. */
    _drawContent(ctx) {}
}

// ---------------------------------------------------------------------------
// Layer 1 – Sky gradient (slowest, speed 0.5)
// ---------------------------------------------------------------------------
class SkyLayer extends BackgroundLayer {
    constructor(canvasWidth, canvasHeight) {
        super(0.5, canvasWidth, canvasHeight);
    }

    _drawContent(ctx) {
        const w = this.canvasWidth;
        const h = this.canvasHeight;

        // Deep purple → dark blue gradient
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0a0015');
        grad.addColorStop(0.5, '#1a0a3e');
        grad.addColorStop(1, '#0d1a3a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Scattered stars
        ctx.fillStyle = 'rgba(200, 180, 255, 0.7)';
        const stars = [
            [60, 30], [150, 55], [240, 20], [320, 70], [410, 35],
            [500, 60], [580, 25], [660, 50], [740, 15], [790, 80],
            [100, 100], [280, 90], [450, 110], [620, 95], [760, 105],
            [30, 140], [190, 130], [370, 150], [540, 125], [710, 145]
        ];
        stars.forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(x, y, 1.2, 0, Math.PI * 2);
            ctx.fill();
        });

        // Crescent moon
        ctx.save();
        ctx.fillStyle = 'rgba(220, 200, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(680, 60, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a0a3e';
        ctx.beginPath();
        ctx.arc(692, 54, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ---------------------------------------------------------------------------
// Layer 2 – Distant mountains/hills (speed 1.0)
// ---------------------------------------------------------------------------
class MountainLayer extends BackgroundLayer {
    constructor(canvasWidth, canvasHeight) {
        super(1.0, canvasWidth, canvasHeight);
    }

    _drawContent(ctx) {
        const w = this.canvasWidth;
        const h = this.canvasHeight;

        // Far mountains – dark purple silhouette
        ctx.fillStyle = '#2a0a4e';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.55);
        ctx.lineTo(80, h * 0.35);
        ctx.lineTo(160, h * 0.50);
        ctx.lineTo(240, h * 0.28);
        ctx.lineTo(320, h * 0.45);
        ctx.lineTo(400, h * 0.22);
        ctx.lineTo(480, h * 0.40);
        ctx.lineTo(560, h * 0.30);
        ctx.lineTo(640, h * 0.48);
        ctx.lineTo(720, h * 0.25);
        ctx.lineTo(800, h * 0.42);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Closer hills – slightly lighter purple
        ctx.fillStyle = '#3a1060';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.70);
        ctx.bezierCurveTo(100, h * 0.55, 200, h * 0.65, 300, h * 0.60);
        ctx.bezierCurveTo(400, h * 0.55, 500, h * 0.68, 600, h * 0.58);
        ctx.bezierCurveTo(700, h * 0.50, 750, h * 0.65, w, h * 0.62);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
    }
}

// ---------------------------------------------------------------------------
// Layer 3 – Mid-ground: cemetery & castle (speed 1.5)
// ---------------------------------------------------------------------------
class CemeteryLayer extends BackgroundLayer {
    constructor(canvasWidth, canvasHeight) {
        super(1.5, canvasWidth, canvasHeight);
    }

    _drawContent(ctx) {
        const w = this.canvasWidth;
        const h = this.canvasHeight;

        // Ground base
        ctx.fillStyle = '#1e0838';
        ctx.fillRect(0, h * 0.72, w, h * 0.28);

        // Castle silhouette on the right
        this._drawCastle(ctx, w * 0.62, h * 0.72, 180, 160);

        // Gravestones
        const graves = [
            { x: 30,  w: 22, h: 38 },
            { x: 80,  w: 18, h: 30 },
            { x: 130, w: 24, h: 42 },
            { x: 200, w: 20, h: 35 },
            { x: 260, w: 16, h: 28 },
            { x: 340, w: 22, h: 38 },
            { x: 420, w: 18, h: 32 },
            { x: 500, w: 20, h: 36 },
            { x: 560, w: 16, h: 28 },
        ];
        graves.forEach(g => this._drawGravestone(ctx, g.x, h * 0.72, g.w, g.h));

        // Dead trees
        this._drawDeadTree(ctx, 170, h * 0.72, 50);
        this._drawDeadTree(ctx, 460, h * 0.72, 60);
        this._drawDeadTree(ctx, 740, h * 0.72, 45);
    }

    _drawGravestone(ctx, x, groundY, gw, gh) {
        ctx.fillStyle = '#4a2070';
        // Body
        ctx.fillRect(x, groundY - gh, gw, gh);
        // Rounded top
        ctx.beginPath();
        ctx.arc(x + gw / 2, groundY - gh, gw / 2, Math.PI, 0);
        ctx.fill();
        // Cross detail
        ctx.fillStyle = '#6a3090';
        const cx = x + gw / 2;
        const cy = groundY - gh * 0.55;
        ctx.fillRect(cx - 1.5, cy - gh * 0.18, 3, gh * 0.28);
        ctx.fillRect(cx - gh * 0.10, cy - gh * 0.06, gh * 0.20, 3);
    }

    _drawDeadTree(ctx, x, groundY, treeH) {
        ctx.strokeStyle = '#2a0a4e';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';

        // Trunk
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x, groundY - treeH);
        ctx.stroke();

        // Branches
        ctx.lineWidth = 2;
        const branches = [
            [x, groundY - treeH * 0.7, x - treeH * 0.4, groundY - treeH * 0.9],
            [x, groundY - treeH * 0.7, x + treeH * 0.35, groundY - treeH * 0.85],
            [x, groundY - treeH * 0.5, x - treeH * 0.3, groundY - treeH * 0.65],
            [x, groundY - treeH * 0.5, x + treeH * 0.25, groundY - treeH * 0.60],
        ];
        branches.forEach(([x1, y1, x2, y2]) => {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        });
    }

    _drawCastle(ctx, x, groundY, cw, ch) {
        ctx.fillStyle = '#1a0530';

        // Main keep
        ctx.fillRect(x + cw * 0.25, groundY - ch, cw * 0.5, ch);

        // Left tower
        ctx.fillRect(x, groundY - ch * 0.75, cw * 0.22, ch * 0.75);
        // Right tower
        ctx.fillRect(x + cw * 0.78, groundY - ch * 0.75, cw * 0.22, ch * 0.75);

        // Battlements on main keep
        const merlonW = cw * 0.08;
        const merlonH = ch * 0.10;
        for (let i = 0; i < 4; i++) {
            ctx.fillRect(x + cw * 0.27 + i * (cw * 0.12), groundY - ch - merlonH, merlonW, merlonH);
        }

        // Battlements on left tower
        for (let i = 0; i < 2; i++) {
            ctx.fillRect(x + i * (cw * 0.11), groundY - ch * 0.75 - merlonH, merlonW, merlonH);
        }

        // Battlements on right tower
        for (let i = 0; i < 2; i++) {
            ctx.fillRect(x + cw * 0.78 + i * (cw * 0.11), groundY - ch * 0.75 - merlonH, merlonW, merlonH);
        }

        // Gate arch
        ctx.fillStyle = '#0a0015';
        ctx.beginPath();
        const gx = x + cw * 0.42;
        const gy = groundY;
        const gw2 = cw * 0.16;
        const gah = ch * 0.22;
        ctx.rect(gx, gy - gah, gw2, gah);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(gx + gw2 / 2, gy - gah, gw2 / 2, Math.PI, 0);
        ctx.fill();

        // Windows (glowing purple)
        ctx.fillStyle = 'rgba(160, 80, 255, 0.5)';
        ctx.fillRect(x + cw * 0.38, groundY - ch * 0.65, cw * 0.10, ch * 0.12);
        ctx.fillRect(x + cw * 0.52, groundY - ch * 0.65, cw * 0.10, ch * 0.12);
        ctx.fillRect(x + cw * 0.04, groundY - ch * 0.50, cw * 0.10, ch * 0.12);
        ctx.fillRect(x + cw * 0.82, groundY - ch * 0.50, cw * 0.10, ch * 0.12);
    }
}

// ---------------------------------------------------------------------------
// Layer 4 – Foreground dark ground strip (fastest, speed 2.0)
// ---------------------------------------------------------------------------
class ForegroundLayer extends BackgroundLayer {
    constructor(canvasWidth, canvasHeight) {
        super(2.0, canvasWidth, canvasHeight);
    }

    _drawContent(ctx) {
        const w = this.canvasWidth;
        const h = this.canvasHeight;

        // Dark ground strip at the very bottom
        const grad = ctx.createLinearGradient(0, h * 0.88, 0, h);
        grad.addColorStop(0, '#0d0520');
        grad.addColorStop(1, '#050010');
        ctx.fillStyle = grad;
        ctx.fillRect(0, h * 0.88, w, h * 0.12);

        // Subtle grass tufts
        ctx.strokeStyle = '#2a0a4e';
        ctx.lineWidth = 2;
        const tufts = [20, 70, 130, 200, 270, 350, 430, 510, 590, 660, 730, 790];
        tufts.forEach(tx => {
            ctx.beginPath();
            ctx.moveTo(tx, h * 0.88);
            ctx.lineTo(tx - 5, h * 0.84);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(tx, h * 0.88);
            ctx.lineTo(tx, h * 0.83);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(tx, h * 0.88);
            ctx.lineTo(tx + 5, h * 0.84);
            ctx.stroke();
        });
    }
}

// ---------------------------------------------------------------------------
// ParallaxBackground – orchestrates all layers
// ---------------------------------------------------------------------------
class ParallaxBackground {
    /**
     * @param {number} canvasWidth
     * @param {number} canvasHeight
     */
    constructor(canvasWidth, canvasHeight) {
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.layers = [];
    }

    /** Create and register all background layers. */
    init() {
        this.layers = [
            new SkyLayer(this.canvasWidth, this.canvasHeight),
            new MountainLayer(this.canvasWidth, this.canvasHeight),
            new CemeteryLayer(this.canvasWidth, this.canvasHeight),
            new ForegroundLayer(this.canvasWidth, this.canvasHeight),
        ];
    }

    /**
     * Update all layers.
     * @param {number} deltaTime - ms since last frame
     */
    update(deltaTime) {
        this.layers.forEach(layer => layer.update(deltaTime));
    }

    /**
     * Render all layers back-to-front.
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        this.layers.forEach(layer => layer.render(ctx));
    }

    /** Reset all scroll positions to zero. */
    reset() {
        this.layers.forEach(layer => { layer.scrollX = 0; });
    }
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { BackgroundLayer, ParallaxBackground };
}
