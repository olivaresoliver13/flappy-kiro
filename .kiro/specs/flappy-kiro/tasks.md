# Plan de Implementación: Flappy Kiro

## Resumen

Este plan de implementación divide el juego Flappy Kiro en tareas de codificación discretas basadas en los requisitos detallados y el diseño técnico. El juego se construirá usando HTML5 Canvas con JavaScript vanilla, siguiendo una arquitectura modular con clara separación de responsabilidades. Las tareas están ordenadas para construir de forma incremental, validando la funcionalidad principal desde temprano mediante código.

## Tareas

- [x] 1. Configurar la estructura del proyecto e interfaces principales
  - Crear archivo HTML con elemento canvas y configuración de viewport responsivo
  - Configurar la estructura de directorios para assets, scripts y estilos
  - Definir interfaces y enums principales al estilo TypeScript en JavaScript (GameState, Vector2, etc.)
  - Inicializar CSS básico para diseño responsivo y optimización móvil
  - _Requisitos: 6.1, 6.2, 6.5_

- [x] 2. Implementar la base del motor de juego principal
  - [x] 2.1 Crear la clase GameLoop con requestAnimationFrame
    - Implementar actualizaciones de paso fijo con interpolación para 60 FPS consistentes
    - Agregar monitoreo de tasa de fotogramas y detección de degradación de rendimiento
    - _Requisitos: 1.1, 1.2, 1.4_
  
  - [x] 2.2 Escribir prueba de propiedad para el orden de ejecución del GameLoop
    - **Propiedad 1: Orden de Ejecución del Game Loop**
    - **Valida: Requisitos 1.2**
  
  - [x] 2.3 Crear StateManager para transiciones de estado del juego
    - Implementar estados: LOADING, MENU, PLAYING, PAUSED, GAME_OVER
    - Agregar animaciones de transición y controles de temporización
    - _Requisitos: 7.1, 7.2, 7.3, 7.4_
  
  - [x] 2.4 Escribir prueba de propiedad para consistencia de interpolación temporal
    - **Propiedad 2: Consistencia de Interpolación Temporal**
    - **Valida: Requisitos 1.5**

- [ ] 3. Implementar el sistema de física y el personaje jugador
  - [x] 3.1 Crear PhysicsSystem con gestión de gravedad y velocidad
    - Implementar aceleración gravitacional (0.8 píxeles/fotograma²)
    - Agregar limitación de velocidad terminal (máximo 15 píxeles/fotograma)
    - Crear clase utilitaria Vector2 para cálculos de posición y velocidad
    - _Requisitos: 2.4, 2.7_
  
  - [x] 3.2 Implementar la clase Player con el personaje fantasma
    - Crear jugador con hitbox de 32x32 y sprite ghosty.png
    - Agregar movimiento horizontal (4 píxeles/fotograma constante)
    - Implementar mecánica de salto (impulso de -12 píxeles/fotograma)
    - Agregar efecto de animación flotante para apariencia fantasmal
    - _Requisitos: 2.1, 2.5, 8.1, 8.2_
  
  - [x] 3.3 Escribir pruebas de propiedad para consistencia de física
    - **Propiedad 3: Consistencia de Física Gravitacional**
    - **Propiedad 4: Invariante de Movimiento Horizontal**
    - **Propiedad 5: Límite de Velocidad Terminal**
    - **Valida: Requisitos 2.4, 2.5, 2.7**

- [x] 4. Crear el sistema de gestión de entrada
  - [x] 4.1 Implementar InputManager para controles multiplataforma
    - Agregar manejo de entrada de teclado (barra espaciadora para saltar)
    - Agregar detección de clic del ratón para escritorio
    - Agregar manejo de eventos táctiles para dispositivos móviles
    - Implementar normalización de entrada y prevención de eventos para móvil
    - _Requisitos: 2.1, 2.2, 2.3, 6.4_
  
  - [x] 4.2 Escribir pruebas unitarias para el manejo de entrada
    - Probar procesamiento de eventos de teclado, ratón y táctil
    - Probar prevención de eventos específicos de móvil (zoom, rebote de scroll)
    - _Requisitos: 2.1, 2.2, 2.3_

- [x] 5. Punto de control - Validación de sistemas principales
  - Asegurarse de que todas las pruebas pasen, preguntar al usuario si surgen dudas.

- [x] 6. Implementar generación de obstáculos y sistema de progresión
  - [x] 6.1 Crear la clase Pipe y PipeSystem
    - Generar tuberías con hueco inicial de 150px y espaciado de 300px
    - Implementar movimiento de tuberías a velocidad inicial de 4 píxeles/fotograma
    - Agregar limpieza de tuberías al salir del viewport
    - _Requisitos: 3.1, 3.2, 3.6_
  
  - [x] 6.2 Implementar mecánicas de progresión de dificultad
    - Agregar reducción de hueco cada 10 puntos (mínimo 100px)
    - Agregar reducción de espaciado cada 20 puntos (mínimo 200px)
    - Agregar aumento de velocidad cada 15 puntos (máximo 8 píxeles/fotograma)
    - _Requisitos: 3.4, 3.5, 3.7_
  
  - [x] 6.3 Escribir pruebas de propiedad para generación de tuberías y dificultad
    - **Propiedad 6: Continuidad de Generación de Tuberías**
    - **Propiedad 7: Consistencia de Progresión de Dificultad**
    - **Valida: Requisitos 3.2, 3.4, 3.5, 3.7**

- [x] 7. Implementar el sistema de detección de colisiones
  - [x] 7.1 Crear CollisionSystem con detección AABB
    - Implementar detección de colisión entre el fantasma y las tuberías
    - Agregar detección de colisión con límites (suelo y≤0, techo y≥viewport.height)
    - Agregar respuesta a colisión y lógica de terminación del juego
    - _Requisitos: 4.1, 4.2, 4.3_
  
  - [x] 7.2 Escribir prueba de propiedad para completitud de detección de colisiones
    - **Propiedad 8: Completitud de Detección de Colisiones**
    - **Valida: Requisitos 4.1, 4.2, 4.3**
  
  - [x] 7.3 Escribir pruebas unitarias para casos límite de colisión
    - Probar condiciones de límite exactas y casos extremos
    - Probar temporización de colisión y respuesta de terminación del juego
    - _Requisitos: 4.1, 4.2, 4.3, 4.5_

- [x] 8. Crear el sistema de renderizado y efectos visuales
  - [x] 8.1 Implementar la clase Renderer con optimización de Canvas
    - Crear culling de viewport para optimización de rendimiento
    - Agregar renderizado de sprites con escalado y posicionamiento adecuados
    - Implementar renderizado de texto para elementos de UI
    - _Requisitos: 6.1, 6.5, 9.6_
  
  - [x] 8.2 Crear ParticleSystem para efectos visuales
    - Implementar partículas de estela del fantasma durante el movimiento
    - Agregar efecto de explosión de muerte al colisionar
    - Crear pooling de partículas para optimización de rendimiento
    - _Requisitos: 8.6, 9.5_
  
  - [x] 8.3 Implementar el sistema ParallaxBackground
    - Crear fondo multicapa con temática de cementerio/castillo encantado
    - Agregar desplazamiento continuo con diferentes velocidades por capa
    - Usar paleta de colores morado/azul para atmósfera fantasmal
    - _Requisitos: 8.7, 8.8_

- [x] 9. Implementar el sistema de audio con efectos fantasmales
  - [x] 9.1 Crear AudioSystem con Web Audio API
    - Cargar y gestionar los assets jump.wav y game_over.wav
    - Implementar control de volumen y gestión del contexto de audio
    - Agregar degradación elegante para indisponibilidad de audio
    - _Requisitos: 2.6, 4.4, 4.7_
  
  - [x] 9.2 Agregar efectos de audio especiales para el tema fantasma
    - Implementar efecto de reverberación para jump.wav (eco fantasmal)
    - Agregar efecto de desvanecimiento para game_over.wav (muerte dramática)
    - _Requisitos: 8.3, 8.4_
  
  - [x] 9.3 Escribir pruebas unitarias para el sistema de audio
    - Probar carga, reproducción y manejo de errores de audio
    - Probar degradación elegante cuando el audio no está disponible
    - _Requisitos: 4.7, 8.3, 8.4_

- [x] 10. Crear el sistema de puntuación y estadísticas
  - [x] 10.1 Implementar ScoreManager con persistencia
    - Agregar incremento de puntuación al pasar por las tuberías
    - Implementar seguimiento de puntuación máxima con localStorage
    - Crear seguimiento de estadísticas de sesión (partidas jugadas, tasa de supervivencia)
    - _Requisitos: 5.1, 5.2, 5.4, 5.6, 5.7_
  
  - [x] 10.2 Escribir pruebas de propiedad para precisión de puntuación
    - **Propiedad 10: Precisión de Incremento de Puntuación**
    - **Propiedad 11: Persistencia de Puntuación Máxima**
    - **Propiedad 12: Precisión del Cálculo de Tasa de Supervivencia**
    - **Valida: Requisitos 5.1, 5.4, 5.7**
  
  - [x] 10.3 Escribir pruebas unitarias para cálculos de estadísticas
    - Probar temporización y precisión del incremento de puntuación
    - Probar persistencia y recuperación de localStorage
    - _Requisitos: 5.1, 5.4, 5.6_

- [x] 11. Implementar manejo de errores y gestión de assets
  - [x] 11.1 Crear AssetManager con degradación elegante
    - Implementar carga de assets con respaldos de marcadores de posición
    - Agregar seguimiento del progreso de carga y recuperación de errores
    - Crear sistema de precarga de assets para una jugabilidad fluida
    - _Requisitos: 4.6, 8.1_
  
  - [x] 11.2 Crear ErrorHandler y StorageManager
    - Implementar manejo global de errores con estrategias de recuperación
    - Agregar respaldo de localStorage a almacenamiento en memoria
    - Crear monitoreo de rendimiento y optimización automática
    - _Requisitos: 4.7, 4.8, 1.4_
  
  - [x] 11.3 Escribir prueba de propiedad para recuperación de fallos de assets
    - **Propiedad 9: Recuperación ante Fallos de Assets**
    - **Valida: Requisitos 4.6**
  
  - [x] 11.4 Escribir pruebas unitarias para manejo de errores
    - Probar fallos de carga de assets y uso de marcadores de posición
    - Probar indisponibilidad de almacenamiento y respaldo en memoria
    - _Requisitos: 4.6, 4.7, 4.8_

- [x] 12. Crear UI responsiva y optimización móvil
  - [x] 12.1 Implementar ViewportManager para diseño responsivo
    - Crear escalado adaptativo del canvas manteniendo relación de aspecto 4:3
    - Agregar detección y optimización para dispositivos móviles
    - Implementar modo pantalla completa para dispositivos móviles
    - _Requisitos: 6.2, 6.3, 6.5, 6.8_
  
  - [x] 12.2 Crear MobileOptimizer para dispositivos táctiles
    - Prevenir zoom accidental y rebote de scroll en móvil
    - Optimizar configuración de rendimiento para dispositivos de gama baja
    - Agregar elementos de UI y retroalimentación específicos para táctil
    - _Requisitos: 6.4, 6.8_
  
  - [x] 12.3 Escribir pruebas de integración para comportamiento responsivo
    - Probar escalado del canvas en diferentes tamaños de pantalla
    - Probar optimizaciones específicas de móvil y controles táctiles
    - _Requisitos: 6.2, 6.3, 6.5, 6.8_

- [ ] 13. Implementar monitoreo de rendimiento y optimización
  - [x] 13.1 Crear PerformanceMonitor con optimización dinámica
    - Monitorear FPS y ajustar automáticamente la configuración de calidad
    - Implementar pooling de objetos para tuberías y partículas
    - Agregar seguimiento de uso de memoria y limpieza
    - _Requisitos: 9.1, 9.2, 9.4, 9.5_
  
  - [x] 13.2 Optimizar el renderizado con culling y batching
    - Implementar culling de viewport para objetos fuera de pantalla
    - Agregar batching de sprites para mejor rendimiento
    - Optimizar el sistema de partículas para dispositivos móviles
    - _Requisitos: 9.6, 9.7_
  
  - [x] 13.3 Escribir pruebas de rendimiento
    - Probar consistencia de FPS bajo diversas cargas
    - Probar uso de memoria y detección de fugas
    - _Requisitos: 9.1, 9.2, 9.4_

- [x] 14. Integración final y estados del juego
  - [x] 14.1 Conectar todos los sistemas en la clase Game principal
    - Inicializar todos los gestores y sistemas en el orden correcto
    - Implementar la máquina de estados completa del juego con transiciones
    - Agregar funcionalidad de reinicio y restablecimiento del juego
    - _Requisitos: 7.1, 7.2, 7.4_
  
  - [x] 14.2 Crear el sistema de UI completo
    - Implementar pantalla de menú con instrucciones y visualización de puntuación máxima
    - Agregar pantalla de game over con estadísticas y botón de reinicio
    - Crear HUD en juego con puntuación actual e indicadores de rendimiento
    - _Requisitos: 7.1, 7.3, 5.2, 5.3, 6.7_
  
  - [x] 14.3 Escribir pruebas de integración para el flujo completo del juego
    - Probar el ciclo completo de juego: menú → jugando → game over → reinicio
    - Probar transiciones de estado y actualizaciones de UI
    - _Requisitos: 7.1, 7.2, 7.3, 7.4_

- [x] 15. Compatibilidad entre navegadores y pruebas finales
  - [x] 15.1 Implementar capa de compatibilidad entre navegadores
    - Agregar detección de características y polyfills para navegadores más antiguos
    - Probar y corregir problemas de compatibilidad en Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
    - Implementar degradación elegante para características no soportadas
    - _Requisitos: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_
  
  - [x] 15.2 Escribir pruebas de compatibilidad entre navegadores
    - Probar funcionalidad principal en todos los navegadores soportados
    - Probar compatibilidad y rendimiento en navegadores móviles
    - _Requisitos: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 16. Punto de control final - Validación completa del sistema
  - Asegurarse de que todas las pruebas pasen, preguntar al usuario si surgen dudas.
  - Verificar objetivos de rendimiento: 60 FPS en escritorio, mínimo 30 FPS en móvil
  - Confirmar tiempo de carga inferior a 3 segundos en conexión 3G
  - Validar que el uso de memoria se mantenga por debajo de 50MB durante el juego

## Notas

- Las tareas marcadas con `*` son opcionales y pueden omitirse para una entrega MVP más rápida
- Cada tarea hace referencia a requisitos específicos para trazabilidad
- Las pruebas de propiedad validan propiedades de corrección universales del documento de diseño
- Las pruebas unitarias validan ejemplos específicos y casos límite
- Las pruebas de integración aseguran que los componentes funcionen correctamente juntos
- Las pruebas de rendimiento validan los requisitos no funcionales
- La implementación usa JavaScript vanilla con características modernas ES6+
- Todos los assets de audio y visuales ya están disponibles en el directorio assets/
- El juego sigue una arquitectura modular que permite extensiones futuras
