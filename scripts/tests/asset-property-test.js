/**
 * Flappy Kiro - Asset Property-Based Tests
 *
 * Property 9: Asset Failure Recovery
 *   For any asset that fails to load, the system SHALL display an appropriate
 *   placeholder and continue normal game operation, ensuring graceful
 *   degradation without game interruption.
 *   **Validates: Requirements 4.6**
 */

// ---------------------------------------------------------------------------
// Browser API mocks for Node.js
// ---------------------------------------------------------------------------

function createBrowserMocks() {
    // Mock Image constructor: triggers onerror for URLs containing 'fail',
    // otherwise triggers onload.
    const MockImage = function () {
        this.onload = null;
        this.onerror = null;
        this._src = '';
    };

    Object.defineProperty(MockImage.prototype, 'src', {
        set(url) {
            this._src = url;
            const self = this;
            // Simulate async load/error via setTimeout
            if (url && url.includes('fail')) {
                setTimeout(() => { if (self.onerror) self.onerror(new Error('Mock load error')); }, 0);
            } else {
                setTimeout(() => { if (self.onload) self.onload(); }, 0);
            }
        },
        get() { return this._src; }
    });

    // Mock canvas context
    const MockCanvasContext = {
        fillStyle: '',
        font: '',
        textAlign: '',
        textBaseline: '',
        fillRect() {},
        fillText() {},
        toDataURL() { return 'data:image/png;base64,mock'; }
    };

    // Mock canvas element
    const MockCanvas = {
        width: 0,
        height: 0,
        getContext() { return MockCanvasContext; },
        toDataURL() { return 'data:image/png;base64,mock'; }
    };

    // Mock document.createElement
    const mockDocument = {
        createElement(tag) {
            if (tag === 'canvas') return Object.assign({}, MockCanvas);
            return {};
        }
    };

    return { MockImage, mockDocument };
}

// ---------------------------------------------------------------------------
// Minimal property-based testing harness
// ---------------------------------------------------------------------------

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomAssetName() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789_-';
    const len = randomInt(3, 16);
    let name = '';
    for (let i = 0; i < len; i++) {
        name += chars[Math.floor(Math.random() * chars.length)];
    }
    return name;
}

function forAllAsync(iterations, generator, property) {
    return new Promise((resolve, reject) => {
        let i = 0;

        function next() {
            if (i >= iterations) { resolve(); return; }
            const input = generator();
            Promise.resolve(property(input))
                .then(() => { i++; next(); })
                .catch(reject);
        }

        next();
    });
}

// ---------------------------------------------------------------------------
// Property 9: Asset Failure Recovery
// ---------------------------------------------------------------------------

/**
 * Property 9: Asset Failure Recovery
 *
 * For ANY asset URL that fails to load, the AssetManager MUST:
 *   1. Return a non-null placeholder from loadImage()
 *   2. Return a non-null value from getImage() for the same name
 *   3. Report isLoaded(name) === true after the failed load
 *   4. Not throw any exception during the failure handling
 *
 * **Validates: Requirements 4.6**
 */
async function testProperty9_AssetFailureRecovery(AssetManager, Image, document) {
    console.log('Testing Property 9: Asset Failure Recovery');

    const ITERATIONS = 100;
    let iterationsRun = 0;

    function generateInput() {
        return {
            name: randomAssetName(),
            // Always use a URL that triggers the mock error path
            url: 'fail/' + randomAssetName() + '.png'
        };
    }

    async function property({ name, url }) {
        const manager = new AssetManager();

        // 1. loadImage() must not throw and must return a non-null placeholder
        let placeholder;
        let threw = false;
        try {
            placeholder = await manager.loadImage(name, url);
        } catch (e) {
            threw = true;
        }

        if (threw) {
            throw new Error(
                `[name="${name}"] loadImage() threw an exception on asset failure`
            );
        }

        if (placeholder === null || placeholder === undefined) {
            throw new Error(
                `[name="${name}"] loadImage() returned null/undefined on asset failure`
            );
        }

        // 2. getImage() must return something (never null/undefined)
        const retrieved = manager.getImage(name);
        if (retrieved === null || retrieved === undefined) {
            throw new Error(
                `[name="${name}"] getImage() returned null/undefined after failed load`
            );
        }

        // 3. isLoaded() must return true (placeholder counts as loaded)
        if (!manager.isLoaded(name)) {
            throw new Error(
                `[name="${name}"] isLoaded() returned false after placeholder was set`
            );
        }

        iterationsRun++;
    }

    await forAllAsync(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 9 passed: asset failure recovery works correctly ` +
        `across ${iterationsRun} random samples`
    );
    return true;
}

/**
 * Additional sub-property: getImage() for completely unknown assets
 * (never attempted to load) must also return a non-null placeholder.
 *
 * **Validates: Requirements 4.6**
 */
async function testProperty9b_UnknownAssetFallback(AssetManager) {
    console.log('Testing Property 9b: Unknown Asset Fallback');

    const ITERATIONS = 100;

    function generateInput() {
        return { name: randomAssetName() };
    }

    async function property({ name }) {
        const manager = new AssetManager();

        // getImage() on a name that was never loaded must not return null
        const result = manager.getImage(name);
        if (result === null || result === undefined) {
            throw new Error(
                `[name="${name}"] getImage() returned null/undefined for unknown asset`
            );
        }

        // After calling getImage(), isLoaded() should be true (placeholder was created)
        if (!manager.isLoaded(name)) {
            throw new Error(
                `[name="${name}"] isLoaded() returned false after getImage() created placeholder`
            );
        }
    }

    await forAllAsync(ITERATIONS, generateInput, property);

    console.log(
        `✓ Property 9b passed: unknown assets always return a placeholder ` +
        `across ${ITERATIONS} random samples`
    );
    return true;
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

async function runAssetPropertyTestsAsync(AssetManager, Image, document) {
    console.log('Running Asset Property-Based Tests...\n');

    let passed = 0;
    const total = 2;

    try {
        await testProperty9_AssetFailureRecovery(AssetManager, Image, document);
        passed++;
    } catch (error) {
        console.error(`✗ Property 9 failed: ${error.message}`);
    }

    try {
        await testProperty9b_UnknownAssetFallback(AssetManager);
        passed++;
    } catch (error) {
        console.error(`✗ Property 9b failed: ${error.message}`);
    }

    const success = passed === total;
    if (success) {
        console.log('\n✓ All asset property tests passed!');
    } else {
        console.error(`\n✗ ${total - passed} asset property test(s) failed.`);
    }

    return { passed, total, success };
}

/**
 * Synchronous wrapper used by run-tests.js via vm sandbox.
 * Sets up browser mocks and runs the async tests, returning a promise.
 */
function runAssetPropertyTests() {
    const { MockImage, mockDocument } = createBrowserMocks();

    // Inject mocks into the global scope that AssetManager will use
    if (typeof Image === 'undefined' || Image === undefined) {
        // eslint-disable-next-line no-global-assign
        global.Image = MockImage;
    }
    if (typeof document === 'undefined' || !document || !document.createElement) {
        // eslint-disable-next-line no-global-assign
        global.document = mockDocument;
    }

    return runAssetPropertyTestsAsync(AssetManager, MockImage, mockDocument);
}

// ---------------------------------------------------------------------------
// Export / auto-run
// ---------------------------------------------------------------------------

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runAssetPropertyTests };
} else if (typeof window !== 'undefined') {
    window.runAssetPropertyTests = runAssetPropertyTests;
    console.log('Asset property tests loaded. Run window.runAssetPropertyTests() to execute.');
}
