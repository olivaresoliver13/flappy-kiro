# 👻 Flappy Kiro

Juego de navegador HTML5 inspirado en la mecánica clásica de *Flappy Bird*, protagonizado por un fantasma que debe esquivar tuberías de piedra en un ambiente nocturno y fantasmal. Construido con JavaScript vanilla y Canvas HTML5, sin dependencias externas.

![Flappy Kiro](img/example-ui.png)

---

## Cómo jugar

| Acción | Teclado | Ratón | Móvil |
|---|---|---|---|
| Saltar / Iniciar | `Espacio` | Clic izquierdo | Toque en pantalla |
| Pausar / Reanudar | `ESC` | — | — |
| Reiniciar (Game Over) | `Espacio` | Clic | Toque |

El fantasma cae constantemente por gravedad. Cada pulsación le da un impulso hacia arriba. El objetivo es pasar por el hueco entre las tuberías sin tocarlas ni tocar el suelo o el techo. Cada tubería cruzada suma **1 punto**.

### Progresión de dificultad

La dificultad aumenta automáticamente con la puntuación:

| Puntuación | Velocidad aproximada |
|---|---|
| 0 | Muy lenta (nivel inicial) |
| 5 | Lenta |
| 20 | Media |
| 50 | Rápida |
| 100+ | Máxima velocidad |

Cada 5 puntos las tuberías se aceleran. Cada 15 puntos el hueco se reduce. Cada 20 puntos el espaciado entre tuberías disminuye.

---

## Cómo ejecutar

El juego usa `fetch()` para cargar los assets de audio, por lo que necesita un servidor HTTP local (no funciona abriendo el archivo directamente con doble clic).

**Opción 1 — npm:**
```bash
npm run serve
```

**Opción 2 — Python (incluido en macOS/Linux):**
```bash
python3 -m http.server 8080
```

**Opción 3 — Node.js:**
```bash
npx serve .
```

Luego abre `http://localhost:3000` en tu navegador.

---

## Estructura del proyecto

```
flappy-kiro/
├── index.html                  # Página principal con canvas y UI
├── package.json                # Scripts npm (test, serve)
├── README.md
├── LICENCE.md
├── assets/
│   ├── ghosty.png              # Sprite del personaje fantasma
│   ├── jump.wav                # Sonido de salto
│   └── game_over.wav           # Sonido de fin de partida
├── styles/
│   └── main.css                # Estilos responsivos con tema fantasmal
├── scripts/
│   ├── main.js                 # Punto de entrada de la aplicación
│   ├── core/
│   │   ├── interfaces.js       # Constantes, enums y clases base
│   │   ├── vector2.js          # Matemáticas de vectores 2D
│   │   ├── game-events.js      # Sistema de eventos pub/sub
│   │   ├── game-loop.js        # Bucle principal con timestep fijo
│   │   └── game-engine.js      # Orquestador principal del juego
│   ├── objects/
│   │   ├── player.js           # Personaje fantasma controlable
│   │   └── pipe.js             # Tuberías y sistema de generación
│   ├── systems/
│   │   ├── physics-system.js   # Gravedad y movimiento
│   │   ├── collision-system.js # Detección de colisiones AABB
│   │   ├── state-manager.js    # Máquina de estados del juego
│   │   ├── input-manager.js    # Entrada multiplataforma
│   │   ├── renderer.js         # Renderizado Canvas optimizado
│   │   ├── audio-system.js     # Web Audio API con degradación elegante
│   │   ├── asset-manager.js    # Carga de assets con placeholders
│   │   ├── score-manager.js    # Puntuación y estadísticas
│   │   ├── particle-system.js  # Efectos visuales de partículas
│   │   ├── background-system.js# Parallax scrolling de fondo
│   │   ├── viewport-manager.js # Escalado responsivo del canvas
│   │   ├── mobile-optimizer.js # Optimizaciones para móvil
│   │   ├── performance-monitor.js # Monitoreo y ajuste de rendimiento
│   │   ├── storage-manager.js  # localStorage con fallback en memoria
│   │   ├── error-handler.js    # Manejo global de errores
│   │   └── compatibility-layer.js # Detección de capacidades y polyfills
│   └── tests/                  # Tests unitarios y de propiedad (JS)
├── tests/
│   ├── runners/                # Scripts Node.js para ejecutar tests
│   │   ├── run-tests.js        # Suite principal (npm test)
│   │   ├── run-all-tests.js    # Todas las suites
│   │   ├── run-property-tests.js
│   │   ├── run-physics-property-tests.js
│   │   └── run-pipe-property-tests.js
│   └── html/                   # Páginas HTML para tests en navegador
│       ├── debug.html
│       ├── test-gameloop.html
│       ├── test-physics-system.html
│       └── ...
└── img/
    └── example-ui.png
```

---

## Características técnicas

### Motor de juego
- Bucle principal con **timestep fijo** a 60 FPS e interpolación para renderizado suave
- Máquina de estados: `LOADING → MENU → PLAYING → PAUSED → GAME_OVER`
- Sistema de eventos pub/sub desacoplado entre componentes

### Física
- Gravedad configurable con velocidad terminal limitada
- Impulso de salto instantáneo sobre la velocidad vertical
- Movimiento de tuberías independiente del jugador

### Renderizado
- Canvas HTML5 con escalado adaptativo (relación de aspecto 4:3)
- Culling de objetos fuera del viewport
- Sistema de partículas para estela del fantasma y explosión de muerte
- Parallax scrolling multicapa con temática de cementerio

### Audio
- Web Audio API con efecto de reverb en el salto (eco fantasmal)
- Fade out dramático en el sonido de game over
- Degradación elegante: funciona en silencio si el audio no está disponible

### Compatibilidad
- Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- Chrome Mobile y Safari Mobile
- Polyfills automáticos para `requestAnimationFrame`, `performance.now`, `Promise`, `Object.assign`
- Detección de `webkitAudioContext` para Safari

### Persistencia
- Puntuación máxima guardada en `localStorage`
- Fallback automático a memoria si `localStorage` no está disponible

---

## Tests

El proyecto incluye una suite completa de tests que se ejecutan en Node.js desde la raíz del proyecto:

```bash
# Suite principal (recomendado)
npm test

# Todas las suites
npm run test:all

# Solo tests de propiedades
npm run test:properties

# Solo física
npm run test:physics

# Solo tuberías
npm run test:pipes
```

O directamente:
```bash
node tests/runners/run-tests.js
```

Cubre:
- **Tests de propiedad** (property-based): física, colisiones, puntuación, tuberías, assets
- **Tests unitarios**: audio, colisiones, puntuación, manejo de errores
- **Tests de integración**: viewport, flujo de juego completo
- **Tests de rendimiento**: FPS, memoria, pooling de objetos
- **Tests de compatibilidad**: 64 escenarios con perfiles de Chrome, Firefox, Safari, Edge, móviles

---

## Comandos de depuración

Abre la consola del navegador y usa:

```javascript
toggleDebug()    // Activa/desactiva el overlay de depuración (FPS, hitboxes, fases)
getGameState()   // Estado actual del juego
getFPS()         // FPS actual
pauseGame()      // Pausar
resumeGame()     // Reanudar
```

---

## Despliegue en producción

El juego está desplegado en AWS con S3 + CloudFront:

| | |
|---|---|
| URL | **https://d3en6yc32f3go9.cloudfront.net** |
| CDN | CloudFront (HTTPS, global) |
| Hosting | S3 Static Website |

Para redesplegar tras cambios:
```bash
aws s3 sync . s3://flappy-kiro-908027415019 --exclude ".git/*" --exclude "tests/*"
aws cloudfront create-invalidation --distribution-id EGYSSXBPAZT61 --paths "/*"
```

Ver documentación completa de infraestructura en [infra/deployment.md](infra/deployment.md).

---

## Licencia

Ver [LICENCE.md](LICENCE.md)
