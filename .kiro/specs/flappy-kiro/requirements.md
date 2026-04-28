# Documento de Requisitos - Flappy Kiro

## Introducción

Flappy Kiro es un juego retro de navegador web que implementa la mecánica clásica de endless scroller con elementos diferenciadores únicos. El jugador controla un personaje fantasma que debe navegar a través de una serie de tuberías evitando colisiones, con mecánicas de progresión dinámica y soporte completo para dispositivos móviles y desktop.

## Definición Técnica Mínima

### Arquitectura del Sistema
- **Motor de Juego**: Canvas HTML5 con JavaScript vanilla
- **Resolución Base**: 800x600 píxeles (escalable)
- **Frame Rate**: 60 FPS constantes
- **Audio**: Web Audio API para efectos de sonido
- **Persistencia**: LocalStorage para puntuaciones y configuración

### Especificaciones de Rendimiento
- **Tiempo de Carga**: Máximo 3 segundos en conexión 3G
- **Latencia de Input**: Máximo 16ms (1 frame a 60fps)
- **Memoria**: Máximo 50MB de uso de RAM
- **Compatibilidad**: ES6+ con fallbacks para navegadores legacy

## Glosario

- **Juego**: El sistema completo de Flappy Kiro
- **Fantasma**: El personaje controlable del jugador (sprite ghosty.png)
- **Tubería**: Obstáculo vertical con abertura que el fantasma debe atravesar
- **Colisión**: Contacto entre el fantasma y cualquier obstáculo o límite
- **Puntuación**: Sistema de conteo basado en tuberías superadas exitosamente
- **Gravedad**: Fuerza que hace descender constantemente al fantasma
- **Salto**: Acción del jugador que impulsa al fantasma hacia arriba
- **Game_Over**: Estado terminal cuando ocurre una colisión
- **Game_Loop**: Ciclo principal de actualización del juego (update/render)
- **Viewport**: Área visible del juego en el dispositivo
- **Touch_Input**: Entrada táctil para dispositivos móviles
- **Dificultad_Progresiva**: Incremento gradual de la complejidad del juego
- **Métricas**: Datos de telemetría y analítica del juego

## Requisitos Funcionales

### Requisito 1: Game Loop Principal

**Historia de Usuario:** Como desarrollador, necesito un game loop robusto, para que el juego funcione de manera consistente y predecible.

#### Criterios de Aceptación

1. EL Game_Loop DEBERÁ ejecutarse a exactamente 60 FPS utilizando requestAnimationFrame
2. CADA frame, EL Game_Loop DEBERÁ ejecutar las fases: input → update → render en ese orden
3. CUANDO el juego está pausado, EL Game_Loop DEBERÁ detener las actualizaciones pero mantener el renderizado
4. SI el frame rate cae por debajo de 30 FPS, ENTONCES EL Juego DEBERÁ activar modo de rendimiento reducido
5. EL Game_Loop DEBERÁ manejar la interpolación temporal para mantener consistencia en diferentes velocidades de dispositivo

### Requisito 2: Control del Personaje

**Historia de Usuario:** Como jugador, quiero controlar el movimiento del fantasma con precisión, para poder navegar a través de los obstáculos en cualquier dispositivo.

#### Criterios de Aceptación

1. CUANDO el jugador presiona la barra espaciadora, EL Fantasma DEBERÁ saltar hacia arriba con impulso de 12 píxeles por frame
2. CUANDO el jugador hace clic con el ratón, EL Fantasma DEBERÁ saltar hacia arriba con impulso de 12 píxeles por frame  
3. CUANDO el jugador toca la pantalla (móvil), EL Fantasma DEBERÁ saltar hacia arriba con impulso de 12 píxeles por frame
4. MIENTRAS no hay entrada del jugador, EL Fantasma DEBERÁ descender con aceleración gravitacional de 0.8 píxeles por frame²
5. EL Fantasma DEBERÁ mantener velocidad horizontal constante de 4 píxeles por frame hacia la derecha
6. CUANDO el fantasma salta, EL Juego DEBERÁ reproducir el sonido jump.wav con volumen normalizado
7. EL Fantasma DEBERÁ tener velocidad máxima de caída limitada a 15 píxeles por frame

### Requisito 3: Generación de Obstáculos con Progresión

**Historia de Usuario:** Como jugador, quiero enfrentar obstáculos desafiantes que aumenten en dificultad, para que el juego mantenga mi interés a largo plazo.

#### Criterios de Aceptación

1. EL Juego DEBERÁ generar tuberías verticales con aberturas de 150 píxeles de altura inicialmente
2. CUANDO una tubería sale del área visible por la izquierda, EL Juego DEBERÁ generar una nueva tubería por la derecha
3. EL Juego DEBERÁ mantener espaciado de 300 píxeles entre tuberías consecutivas inicialmente
4. CADA 10 puntos, EL Juego DEBERÁ reducir la abertura de las tuberías en 5 píxeles (mínimo 100 píxeles)
5. CADA 20 puntos, EL Juego DEBERÁ reducir el espaciado entre tuberías en 10 píxeles (mínimo 200 píxeles)
6. LAS tuberías DEBERÁN moverse hacia la izquierda a velocidad inicial de 4 píxeles por frame
7. CADA 15 puntos, EL Juego DEBERÁ incrementar la velocidad de las tuberías en 0.5 píxeles por frame (máximo 8 píxeles por frame)

### Requisito 4: Detección de Colisiones y Manejo de Errores

**Historia de Usuario:** Como jugador, quiero que el juego detecte colisiones de manera precisa y maneje errores graciosamente, para tener una experiencia de juego justa y estable.

#### Criterios de Aceptación

1. CUANDO el fantasma (hitbox de 32x32 píxeles) intersecta con una tubería, EL Juego DEBERÁ detectar colisión y terminar la partida
2. CUANDO el fantasma toca el suelo (y < 0), EL Juego DEBERÁ detectar colisión y terminar la partida  
3. CUANDO el fantasma toca el techo (y > viewport.height), EL Juego DEBERÁ detectar colisión y terminar la partida
4. SI ocurre una colisión, ENTONCES EL Juego DEBERÁ reproducir el sonido game_over.wav
5. SI ocurre una colisión, ENTONCES EL Juego DEBERÁ mostrar la pantalla de Game Over en máximo 100ms
6. SI falla la carga de un asset, ENTONCES EL Juego DEBERÁ mostrar un placeholder y continuar funcionando
7. SI el audio no está disponible, ENTONCES EL Juego DEBERÁ funcionar silenciosamente sin errores
8. SI localStorage no está disponible, ENTONCES EL Juego DEBERÁ usar memoria temporal para puntuaciones

### Requisito 5: Sistema de Puntuación y Métricas

**Historia de Usuario:** Como jugador, quiero ver mi progreso y estadísticas detalladas, para poder medir mi rendimiento y mejorar mi habilidad.

#### Criterios de Aceptación

1. CUANDO el fantasma pasa completamente a través de una tubería, EL Juego DEBERÁ incrementar la puntuación en 1 punto
2. EL Juego DEBERÁ mostrar la puntuación actual en tiempo real durante la partida
3. CUANDO termina una partida, EL Juego DEBERÁ mostrar la puntuación final y estadísticas de la sesión
4. EL Juego DEBERÁ mantener y mostrar la puntuación más alta alcanzada (high score)
5. CUANDO se establece una nueva puntuación máxima, EL Juego DEBERÁ guardarla en localStorage
6. EL Juego DEBERÁ rastrear y mostrar: tiempo total jugado, número de partidas, puntuación promedio
7. EL Juego DEBERÁ calcular y mostrar la tasa de supervivencia (partidas completadas vs intentos)
8. EL Juego DEBERÁ registrar métricas de rendimiento: FPS promedio, tiempo de carga, errores

### Requisito 6: Interfaz de Usuario y Soporte Mobile

**Historia de Usuario:** Como jugador, quiero una interfaz responsive y optimizada para móviles, para poder jugar cómodamente en cualquier dispositivo.

#### Criterios de Aceptación

1. EL Juego DEBERÁ renderizarse en un elemento canvas HTML5 con resolución adaptativa
2. EL Juego DEBERÁ detectar automáticamente si está en dispositivo móvil o desktop
3. EN dispositivos móviles, EL Juego DEBERÁ ajustar el viewport para pantalla completa sin scroll
4. EN dispositivos móviles, EL Juego DEBERÁ prevenir el zoom accidental y el bounce de scroll
5. EL Juego DEBERÁ escalar proporcionalmente manteniendo aspect ratio 4:3
6. CUANDO el juego está en estado inicial, EL Juego DEBERÁ mostrar instrucciones específicas del dispositivo
7. CUANDO el juego termina, EL Juego DEBERÁ mostrar botón de reinicio optimizado para touch
8. EL Juego DEBERÁ mantener 60 FPS en dispositivos con capacidad suficiente, 30 FPS mínimo en dispositivos limitados

### Requisito 7: Estados del Juego y Transiciones

**Historia de Usuario:** Como jugador, quiero transiciones claras y fluidas entre diferentes estados del juego, para entender en qué fase me encuentro y tener una experiencia pulida.

#### Criterios de Aceptación

1. EL Juego DEBERÁ iniciar en estado "Menu" mostrando título, high score e instrucciones
2. CUANDO el jugador realiza la primera acción, EL Juego DEBERÁ cambiar al estado "Jugando" con transición de 300ms
3. CUANDO ocurre una colisión, EL Juego DEBERÁ cambiar al estado "Game_Over" con animación de muerte
4. CUANDO el jugador reinicia desde Game Over, EL Juego DEBERÁ volver al estado "Menu" 
5. MIENTRAS está en estado "Jugando", EL Juego DEBERÁ actualizar continuamente la física y renderizado
6. EL Juego DEBERÁ incluir estado "Pausado" activable con tecla ESC o botón de pausa
7. DURANTE las transiciones de estado, EL Juego DEBERÁ mostrar indicadores visuales apropiados

### Requisito 8: Recursos y Assets con Diferenciación

**Historia de Usuario:** Como jugador, quiero una experiencia audiovisual única y atractiva, para que Flappy Kiro se distinga de otros juegos similares.

#### Criterios de Aceptación

1. EL Juego DEBERÁ cargar y mostrar el sprite ghosty.png como personaje único del jugador
2. EL Juego DEBERÁ implementar animación de "flotación fantasmal" con oscilación sutil del sprite
3. EL Juego DEBERÁ reproducir jump.wav con efecto de reverb para simular eco fantasmal
4. EL Juego DEBERÁ reproducir game_over.wav con fade out dramático
5. EL Juego DEBERÁ renderizar tuberías con estilo "ruinas antiguas" usando gradientes y texturas
6. EL Juego DEBERÁ implementar sistema de partículas para efectos especiales (trail del fantasma, explosión al morir)
7. EL Juego DEBERÁ usar paleta de colores única: tonos púrpura/azul para ambiente nocturno/fantasmal
8. EL Juego DEBERÁ incluir parallax scrolling con fondo de cementerio/castillo embrujado

## Requisitos No Funcionales

### Requisito 9: Rendimiento y Optimización

**Historia de Usuario:** Como jugador, quiero que el juego funcione fluidamente en mi dispositivo, para tener una experiencia de juego sin interrupciones.

#### Criterios de Aceptación

1. EL Juego DEBERÁ mantener 60 FPS constantes en dispositivos con GPU dedicada
2. EL Juego DEBERÁ mantener mínimo 30 FPS en dispositivos móviles de gama media
3. EL Juego DEBERÁ cargar completamente en menos de 3 segundos en conexión 3G
4. EL Juego DEBERÁ usar máximo 50MB de memoria RAM durante la ejecución
5. EL Juego DEBERÁ implementar object pooling para tuberías y partículas
6. EL Juego DEBERÁ optimizar el renderizado usando técnicas de culling fuera del viewport
7. EL Juego DEBERÁ comprimir assets para reducir el tamaño total a menos de 2MB

### Requisito 10: Compatibilidad del Navegador y Accesibilidad

**Historia de Usuario:** Como jugador, quiero poder jugar en diferentes navegadores y dispositivos, incluyendo soporte para necesidades de accesibilidad.

#### Criterios de Aceptación

1. EL Juego DEBERÁ funcionar en Chrome versión 90 o superior
2. EL Juego DEBERÁ funcionar en Firefox versión 88 o superior  
3. EL Juego DEBERÁ funcionar en Safari versión 14 o superior
4. EL Juego DEBERÁ funcionar en Edge versión 90 o superior
5. EL Juego DEBERÁ funcionar en navegadores móviles (Chrome Mobile, Safari Mobile)
6. EL Juego DEBERÁ manejar graciosamente la falta de soporte para características específicas
7. EL Juego DEBERÁ incluir soporte para lectores de pantalla con descripciones de estado
8. EL Juego DEBERÁ permitir controles alternativos para usuarios con discapacidades motoras

## Sección de Testing

### Requisito 11: Estrategia de Testing y Validación

**Historia de Usuario:** Como desarrollador, necesito una estrategia de testing completa, para asegurar la calidad y estabilidad del juego.

#### Criterios de Aceptación

1. EL Sistema_de_Testing DEBERÁ incluir tests unitarios para todas las funciones de física del juego
2. EL Sistema_de_Testing DEBERÁ incluir tests de integración para el game loop completo
3. EL Sistema_de_Testing DEBERÁ validar la detección de colisiones con casos edge (bordes exactos)
4. EL Sistema_de_Testing DEBERÁ simular diferentes velocidades de frame rate y validar consistencia
5. EL Sistema_de_Testing DEBERÁ incluir tests de regresión visual para prevenir cambios no deseados
6. EL Sistema_de_Testing DEBERÁ validar el comportamiento en diferentes tamaños de pantalla
7. EL Sistema_de_Testing DEBERÁ incluir tests de carga para verificar rendimiento bajo estrés
8. EL Sistema_de_Testing DEBERÁ validar la persistencia de datos y recuperación de errores