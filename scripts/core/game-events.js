/**
 * Flappy Kiro - Game Events System
 * Sistema de eventos simple para comunicación entre componentes del juego
 */

class GameEvents {
    constructor() {
        this.listeners = new Map();
        this.eventTarget = new EventTarget();
    }

    /**
     * Registra un listener para un evento específico
     * @param {string} eventName - Nombre del evento
     * @param {Function} callback - Función callback
     * @param {Object} context - Contexto para el callback (opcional)
     */
    on(eventName, callback, context = null) {
        if (!this.listeners.has(eventName)) {
            this.listeners.set(eventName, []);
        }
        
        const listener = {
            callback,
            context,
            id: this.generateId()
        };
        
        this.listeners.get(eventName).push(listener);
        
        console.log(`Event listener registered for: ${eventName}`);
        return listener.id;
    }

    /**
     * Registra un listener que se ejecuta solo una vez
     * @param {string} eventName - Nombre del evento
     * @param {Function} callback - Función callback
     * @param {Object} context - Contexto para el callback (opcional)
     */
    once(eventName, callback, context = null) {
        const listenerId = this.on(eventName, (...args) => {
            callback.apply(context, args);
            this.off(eventName, listenerId);
        }, context);
        
        return listenerId;
    }

    /**
     * Desregistra un listener específico
     * @param {string} eventName - Nombre del evento
     * @param {string} listenerId - ID del listener a remover
     */
    off(eventName, listenerId) {
        if (!this.listeners.has(eventName)) return;
        
        const listeners = this.listeners.get(eventName);
        const index = listeners.findIndex(listener => listener.id === listenerId);
        
        if (index !== -1) {
            listeners.splice(index, 1);
            console.log(`Event listener removed for: ${eventName}`);
            
            // Limpiar array vacío
            if (listeners.length === 0) {
                this.listeners.delete(eventName);
            }
        }
    }

    /**
     * Desregistra todos los listeners de un evento
     * @param {string} eventName - Nombre del evento
     */
    offAll(eventName) {
        if (this.listeners.has(eventName)) {
            this.listeners.delete(eventName);
            console.log(`All listeners removed for: ${eventName}`);
        }
    }

    /**
     * Emite un evento con datos opcionales
     * @param {string} eventName - Nombre del evento
     * @param {*} data - Datos a pasar a los listeners (opcional)
     */
    emit(eventName, data = null) {
        // Emitir usando el sistema de listeners interno
        if (this.listeners.has(eventName)) {
            const listeners = this.listeners.get(eventName);
            
            listeners.forEach(listener => {
                try {
                    if (listener.context) {
                        listener.callback.call(listener.context, data);
                    } else {
                        listener.callback(data);
                    }
                } catch (error) {
                    console.error(`Error in event listener for ${eventName}:`, error);
                }
            });
        }
        
        // También emitir como CustomEvent para compatibilidad
        const customEvent = new CustomEvent(eventName, {
            detail: data,
            bubbles: false,
            cancelable: false
        });
        
        this.eventTarget.dispatchEvent(customEvent);
        
        console.log(`Event emitted: ${eventName}`, data);
    }

    /**
     * Verifica si hay listeners para un evento específico
     * @param {string} eventName - Nombre del evento
     * @returns {boolean} True si hay listeners
     */
    hasListeners(eventName) {
        return this.listeners.has(eventName) && this.listeners.get(eventName).length > 0;
    }

    /**
     * Obtiene el número de listeners para un evento
     * @param {string} eventName - Nombre del evento
     * @returns {number} Número de listeners
     */
    getListenerCount(eventName) {
        return this.listeners.has(eventName) ? this.listeners.get(eventName).length : 0;
    }

    /**
     * Obtiene todos los nombres de eventos registrados
     * @returns {Array<string>} Array de nombres de eventos
     */
    getEventNames() {
        return Array.from(this.listeners.keys());
    }

    /**
     * Limpia todos los listeners
     */
    clear() {
        this.listeners.clear();
        console.log('All event listeners cleared');
    }

    /**
     * Genera un ID único para listeners
     * @returns {string} ID único
     */
    generateId() {
        return '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Obtiene información de debug del sistema de eventos
     * @returns {Object} Información de debug
     */
    getDebugInfo() {
        const info = {
            totalEvents: this.listeners.size,
            events: {}
        };
        
        for (const [eventName, listeners] of this.listeners) {
            info.events[eventName] = listeners.length;
        }
        
        return info;
    }

    /**
     * Método estático para acceder a la instancia global
     * @returns {GameEvents} Instancia global
     */
    static getInstance() {
        if (!GameEvents.instance) {
            GameEvents.instance = new GameEvents();
        }
        return GameEvents.instance;
    }

    /**
     * Métodos estáticos para uso global conveniente
     */
    static on(eventName, callback, context = null) {
        return GameEvents.getInstance().on(eventName, callback, context);
    }

    static once(eventName, callback, context = null) {
        return GameEvents.getInstance().once(eventName, callback, context);
    }

    static off(eventName, listenerId) {
        GameEvents.getInstance().off(eventName, listenerId);
    }

    static offAll(eventName) {
        GameEvents.getInstance().offAll(eventName);
    }

    static emit(eventName, data = null) {
        GameEvents.getInstance().emit(eventName, data);
    }

    static hasListeners(eventName) {
        return GameEvents.getInstance().hasListeners(eventName);
    }

    static clear() {
        GameEvents.getInstance().clear();
    }
}

// Crear instancia global
if (typeof window !== 'undefined') {
    window.GameEvents = GameEvents;
}

// Export para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameEvents;
}