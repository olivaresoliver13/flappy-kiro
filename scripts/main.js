/**
 * Flappy Kiro - Main Entry Point
 * Initializes and starts the game
 */

// Global game instance
let game = null;

// Debug mode flag
window.DEBUG_MODE = false;

/**
 * Initialize the game when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Flappy Kiro - Iniciando inicialización...');

    // ── 1. Compatibility check ────────────────────────────────────────────
    const compat = window.compatibilityLayer;
    if (compat) {
        compat.init();

        if (!compat.isSupported()) {
            const missing = compat.getUnsupportedFeatures();
            showError(
                'Tu navegador no cumple los requisitos mínimos para ejecutar Flappy Kiro. ' +
                'Características faltantes: ' + missing.join(', ') + '. ' +
                'Por favor actualiza a Chrome 90+, Firefox 88+, Safari 14+ o Edge 90+.'
            );
            return;
        }

        // Expose capabilities for other systems
        window.gameCapabilities = compat.getCapabilities();
        console.log('Compatibilidad verificada:', window.gameCapabilities);
    }

    try {
        // Show loading screen
        console.log('Mostrando pantalla de carga...');
        showScreen('loading-screen');
        
        // Create game engine instance
        console.log('Creando instancia de GameEngine...');
        const canvas = document.getElementById('game-canvas');
        if (!canvas) {
            throw new Error('Canvas element not found');
        }
        console.log('Canvas encontrado:', canvas.width, 'x', canvas.height);
        
        game = new GameEngine('game-canvas');

        // Pass capabilities so systems can self-configure
        if (window.gameCapabilities) {
            game.capabilities = window.gameCapabilities;
        }
        
        // Initialize game systems
        console.log('Inicializando sistemas del juego...');
        const success = await game.init();
        
        if (success) {
            console.log('¡Juego inicializado exitosamente!');
            
            // Start the game loop
            console.log('Iniciando el juego...');
            game.start();
            
            // Transition to menu after a brief delay
            setTimeout(() => {
                console.log('Transicionando al menú...');
                game.setState(GameState.MENU);
                hideScreen('loading-screen');
            }, 500);
            
        } else {
            console.error('Error al inicializar el juego');
            showError('Error al inicializar el juego. Por favor, recarga la página.');
        }
        
    } catch (error) {
        console.error('Error durante la inicialización del juego:', error);
        console.error('Stack trace:', error.stack);
        showError('Ocurrió un error al cargar el juego. Por favor, recarga la página.');
    }
});

/**
 * Handle page visibility changes
 */
document.addEventListener('visibilitychange', () => {
    if (!game) return;
    
    if (document.hidden) {
        game.pause();
    } else {
        game.resume();
    }
});

/**
 * Handle window focus/blur
 */
window.addEventListener('blur', () => {
    if (game) game.pause();
});

window.addEventListener('focus', () => {
    if (game) game.resume();
});

/**
 * Handle unload to clean up resources
 */
window.addEventListener('beforeunload', () => {
    if (game) {
        game.stop();
    }
});

/**
 * Global error handler
 */
window.addEventListener('error', (event) => {
    console.error('Error global:', event.error);
    showError('Ocurrió un error inesperado. El juego puede no funcionar correctamente.');
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Promesa rechazada no manejada:', event.reason);
    showError('Ocurrió un error inesperado. El juego puede no funcionar correctamente.');
});

/**
 * UI Helper Functions
 */
function showScreen(screenId) {
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.remove('hidden');
        screen.classList.add('fade-in');
    }
}

function hideScreen(screenId) {
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.add('hidden');
        screen.classList.remove('fade-in');
    }
}

function showError(message) {
    // Create error overlay if it doesn't exist
    let errorOverlay = document.getElementById('error-overlay');
    if (!errorOverlay) {
        errorOverlay = document.createElement('div');
        errorOverlay.id = 'error-overlay';
        errorOverlay.innerHTML = `
            <div class="error-content">
                <h2>Error</h2>
                <p id="error-message">${message}</p>
                <button onclick="location.reload()">Recargar Juego</button>
            </div>
        `;
        errorOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
            color: white;
            font-family: Arial, sans-serif;
        `;
        
        const errorContent = errorOverlay.querySelector('.error-content');
        errorContent.style.cssText = `
            background: #1a0f2e;
            padding: 2rem;
            border-radius: 8px;
            text-align: center;
            border: 2px solid #ff6b6b;
            max-width: 400px;
            margin: 1rem;
        `;
        
        const button = errorOverlay.querySelector('button');
        button.style.cssText = `
            background: #6a4c93;
            color: white;
            border: none;
            padding: 0.8rem 1.5rem;
            border-radius: 4px;
            cursor: pointer;
            margin-top: 1rem;
            font-size: 1rem;
        `;
        
        document.body.appendChild(errorOverlay);
    } else {
        document.getElementById('error-message').textContent = message;
        errorOverlay.style.display = 'flex';
    }
}

/**
 * Debug functions (available in console)
 */
window.toggleDebug = function() {
    window.DEBUG_MODE = !window.DEBUG_MODE;
    document.body.classList.toggle('debug-mode', window.DEBUG_MODE);
    console.log('Modo de depuración:', window.DEBUG_MODE ? 'ACTIVADO' : 'DESACTIVADO');
};

window.getGameState = function() {
    return game ? game.getCurrentState() : 'Sin instancia de juego';
};

window.getFPS = function() {
    return game ? game.getFPS() : 0;
};

window.pauseGame = function() {
    if (game) game.pause();
};

window.resumeGame = function() {
    if (game) game.resume();
};

// Expose game instance globally for debugging
window.game = game;

console.log('Script principal de Flappy Kiro cargado. Comandos de depuración disponibles:');
console.log('- toggleDebug(): Alternar modo de depuración');
console.log('- getGameState(): Obtener estado actual del juego');
console.log('- getFPS(): Obtener FPS actual');
console.log('- pauseGame(): Pausar el juego');
console.log('- resumeGame(): Reanudar el juego');