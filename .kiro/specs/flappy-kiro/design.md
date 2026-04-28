# Documento de Diseño Técnico - Flappy Kiro

## Introducción

Este documento presenta el diseño técnico detallado para Flappy Kiro, un juego web de navegador que implementa la mecánica clásica de endless scroller con elementos diferenciadores únicos. El diseño está basado en los requisitos funcionales y no funcionales establecidos, priorizando rendimiento, compatibilidad cross-platform y una experiencia de usuario fluida.

## Visión General

Flappy Kiro es un juego HTML5 Canvas que utiliza JavaScript vanilla para máxima compatibilidad y rendimiento. El sistema está diseñado con una arquitectura modular que separa claramente las responsabilidades de renderizado, lógica de juego, manejo de entrada y gestión de estados.

### Objetivos de Diseño

- **Rendimiento**: 60 FPS constantes en desktop, 30 FPS mínimo en móviles
- **Compatibilidad**: Soporte para navegadores modernos (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- **Responsividad**: Experiencia optimizada tanto para desktop como móvil
- **Mantenibilidad**: Código modular y bien estructurado
- **Escalabilidad**: Arquitectura que permita futuras extensiones

## Arquitectura del Sistema

### Arquitectura General

El sistema sigue un patrón de arquitectura por capas con separación clara de responsabilidades:

```
┌─────────────────────────────────────┐
│           Capa de Presentación      │
│  (UI, Canvas Rendering, Audio)      │
├─────────────────────────────────────┤
│           Capa de Lógica            │
│  (Game Loop, State Management)      │
├─────────────────────────────────────┤
│           Capa de Datos             │
│  (Game State, Physics, Collision)   │
├─────────────────────────────────────┤
│         Capa de Servicios           │
│  (Input, Storage, Asset Loading)    │
└─────────────────────────────────────┘
```

### Componentes Principales

#### 1. Game Engine Core
- **GameLoop**: Maneja el ciclo principal del juego (update/render)
- **StateManager**: Gestiona transiciones entre estados del juego
- **TimeManager**: Controla timing y delta time para consistencia cross-device

#### 2. Game Objects
- **Player**: Representa el fantasma controlable
- **Pipe**: Representa los obstáculos (tuberías)
- **ParticleSystem**: Maneja efectos visuales
- **Background**: Gestiona el parallax scrolling

#### 3. Systems
- **PhysicsSystem**: Maneja gravedad, velocidad y movimiento
- **CollisionSystem**: Detecta intersecciones entre objetos
- **RenderSystem**: Gestiona el dibujado en canvas
- **AudioSystem**: Controla reproducción de sonidos

#### 4. Managers
- **InputManager**: Procesa entrada de teclado, mouse y touch
- **AssetManager**: Carga y gestiona recursos (imágenes, audio)
- **ScoreManager**: Maneja puntuación y estadísticas
- **StorageManager**: Persiste datos en localStorage

## Componentes y Interfaces

### Interfaz Principal del Juego

```javascript
interface GameEngine {
  init(): Promise<void>
  start(): void
  pause(): void
  resume(): void
  stop(): void
  getCurrentState(): GameState
}
```

### Sistema de Estados

```javascript
enum GameState {
  LOADING = 'loading',
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'game_over'
}

interface State {
  enter(): void
  exit(): void
  update(deltaTime: number): void
  render(renderer: Renderer): void
  handleInput(input: InputEvent): void
}
```

### Game Loop Principal

El game loop utiliza `requestAnimationFrame` para sincronización con el refresh rate del display:

```javascript
class GameLoop {
  private lastTime: number = 0
  private targetFPS: number = 60
  private frameTime: number = 1000 / this.targetFPS
  private accumulator: number = 0
  
  loop(currentTime: number): void {
    const deltaTime = Math.min(currentTime - this.lastTime, 100)
    this.lastTime = currentTime
    this.accumulator += deltaTime
    
    // Fixed timestep updates para consistencia
    while (this.accumulator >= this.frameTime) {
      this.update(this.frameTime)
      this.accumulator -= this.frameTime
    }
    
    // Interpolación para suavidad visual
    const alpha = this.accumulator / this.frameTime
    this.render(alpha)
    
    requestAnimationFrame((time) => this.loop(time))
  }
}
```

### Sistema de Física

```javascript
interface PhysicsComponent {
  position: Vector2
  velocity: Vector2
  acceleration: Vector2
  mass: number
  
  applyForce(force: Vector2): void
  update(deltaTime: number): void
}

class PhysicsSystem {
  private gravity: number = 0.8 // píxeles por frame²
  private maxFallSpeed: number = 15 // píxeles por frame
  
  update(entities: PhysicsComponent[], deltaTime: number): void {
    entities.forEach(entity => {
      // Aplicar gravedad
      entity.acceleration.y += this.gravity
      
      // Actualizar velocidad
      entity.velocity.add(entity.acceleration.multiply(deltaTime))
      
      // Limitar velocidad de caída
      entity.velocity.y = Math.min(entity.velocity.y, this.maxFallSpeed)
      
      // Actualizar posición
      entity.position.add(entity.velocity.multiply(deltaTime))
      
      // Reset aceleración
      entity.acceleration.set(0, 0)
    })
  }
}
```

### Sistema de Detección de Colisiones

Utiliza AABB (Axis-Aligned Bounding Box) para eficiencia:

```javascript
interface Collider {
  bounds: Rectangle
  isTrigger: boolean
  onCollision?: (other: Collider) => void
}

class CollisionSystem {
  checkAABB(a: Rectangle, b: Rectangle): boolean {
    return !(a.right < b.left || 
             a.left > b.right || 
             a.bottom < b.top || 
             a.top > b.bottom)
  }
  
  update(colliders: Collider[]): void {
    for (let i = 0; i < colliders.length; i++) {
      for (let j = i + 1; j < colliders.length; j++) {
        if (this.checkAABB(colliders[i].bounds, colliders[j].bounds)) {
          colliders[i].onCollision?.(colliders[j])
          colliders[j].onCollision?.(colliders[i])
        }
      }
    }
  }
}
```

### Manejo de Entrada Multi-Plataforma

```javascript
class InputManager {
  private keys: Set<string> = new Set()
  private touches: Map<number, Touch> = new Map()
  
  init(): void {
    // Eventos de teclado
    document.addEventListener('keydown', (e) => {
      this.keys.add(e.code)
      if (e.code === 'Space') this.handleJump()
    })
    
    // Eventos de mouse
    document.addEventListener('click', () => this.handleJump())
    
    // Eventos táctiles
    document.addEventListener('touchstart', (e) => {
      e.preventDefault()
      this.handleJump()
    })
    
    // Prevenir comportamientos por defecto en móvil
    document.addEventListener('touchmove', (e) => e.preventDefault())
    document.addEventListener('touchend', (e) => e.preventDefault())
  }
  
  private handleJump(): void {
    GameEvents.emit('player-jump')
  }
}
```

## Modelos de Datos

### Entidad Jugador

```javascript
class Player {
  position: Vector2
  velocity: Vector2
  size: Vector2 = new Vector2(32, 32)
  sprite: HTMLImageElement
  animationFrame: number = 0
  isAlive: boolean = true
  
  // Constantes de física
  static readonly JUMP_FORCE = -12 // píxeles por frame
  static readonly HORIZONTAL_SPEED = 4 // píxeles por frame
  
  jump(): void {
    if (this.isAlive) {
      this.velocity.y = Player.JUMP_FORCE
      AudioSystem.play('jump')
    }
  }
  
  update(deltaTime: number): void {
    // Animación de flotación fantasmal
    this.animationFrame += deltaTime * 0.1
    const floatOffset = Math.sin(this.animationFrame) * 2
    
    // Movimiento horizontal constante
    this.position.x += Player.HORIZONTAL_SPEED * deltaTime
    
    // Aplicar offset de flotación
    this.renderOffset = new Vector2(0, floatOffset)
  }
}
```

### Sistema de Tuberías con Progresión

```javascript
class PipeSystem {
  pipes: Pipe[] = []
  private gapSize: number = 150 // píxeles
  private spacing: number = 300 // píxeles
  private speed: number = 4 // píxeles por frame
  
  // Progresión de dificultad
  private readonly MIN_GAP = 100
  private readonly MIN_SPACING = 200
  private readonly MAX_SPEED = 8
  
  updateDifficulty(score: number): void {
    // Reducir abertura cada 10 puntos
    if (score % 10 === 0 && score > 0) {
      this.gapSize = Math.max(this.MIN_GAP, this.gapSize - 5)
    }
    
    // Reducir espaciado cada 20 puntos
    if (score % 20 === 0 && score > 0) {
      this.spacing = Math.max(this.MIN_SPACING, this.spacing - 10)
    }
    
    // Incrementar velocidad cada 15 puntos
    if (score % 15 === 0 && score > 0) {
      this.speed = Math.min(this.MAX_SPEED, this.speed + 0.5)
    }
  }
  
  generatePipe(): Pipe {
    const minHeight = 50
    const maxHeight = CANVAS_HEIGHT - this.gapSize - minHeight
    const topHeight = Math.random() * (maxHeight - minHeight) + minHeight
    
    return new Pipe({
      x: CANVAS_WIDTH,
      topHeight: topHeight,
      gapSize: this.gapSize,
      speed: this.speed
    })
  }
}
```

### Sistema de Puntuación y Métricas

```javascript
class ScoreManager {
  currentScore: number = 0
  highScore: number = 0
  sessionStats: SessionStats = new SessionStats()
  
  constructor() {
    this.loadHighScore()
  }
  
  addPoint(): void {
    this.currentScore++
    this.sessionStats.totalPoints++
    
    if (this.currentScore > this.highScore) {
      this.highScore = this.currentScore
      this.saveHighScore()
      GameEvents.emit('new-high-score')
    }
    
    AudioSystem.play('score')
  }
  
  resetGame(): void {
    this.currentScore = 0
    this.sessionStats.gamesPlayed++
  }
  
  private saveHighScore(): void {
    StorageManager.set('flappy-kiro-high-score', this.highScore)
  }
  
  private loadHighScore(): void {
    this.highScore = StorageManager.get('flappy-kiro-high-score', 0)
  }
}
```

## Diseño Responsive y Soporte Móvil

### Configuración del Viewport

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, 
      maximum-scale=1.0, user-scalable=no, shrink-to-fit=no">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="mobile-web-app-capable" content="yes">
```

### Sistema de Escalado Adaptativo

```javascript
class ViewportManager {
  private baseWidth: number = 800
  private baseHeight: number = 600
  private aspectRatio: number = 4/3
  
  setupCanvas(canvas: HTMLCanvasElement): void {
    const container = canvas.parentElement
    const containerRect = container.getBoundingClientRect()
    
    // Calcular dimensiones manteniendo aspect ratio
    let width = containerRect.width
    let height = width / this.aspectRatio
    
    if (height > containerRect.height) {
      height = containerRect.height
      width = height * this.aspectRatio
    }
    
    // Configurar canvas
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    canvas.width = this.baseWidth
    canvas.height = this.baseHeight
    
    // Escalar contexto
    const ctx = canvas.getContext('2d')
    const scaleX = this.baseWidth / width
    const scaleY = this.baseHeight / height
    ctx.scale(1/scaleX, 1/scaleY)
  }
  
  isMobile(): boolean {
    return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i
           .test(navigator.userAgent)
  }
}
```

### Optimizaciones para Móvil

```javascript
class MobileOptimizer {
  static applyOptimizations(): void {
    // Prevenir scroll bounce en iOS
    document.body.style.overscrollBehavior = 'none'
    
    // Prevenir zoom accidental
    document.addEventListener('gesturestart', (e) => e.preventDefault())
    document.addEventListener('gesturechange', (e) => e.preventDefault())
    document.addEventListener('gestureend', (e) => e.preventDefault())
    
    // Optimizar rendimiento
    if (this.isLowEndDevice()) {
      ParticleSystem.setMaxParticles(50)
      AudioSystem.setMaxConcurrentSounds(2)
    }
  }
  
  private static isLowEndDevice(): boolean {
    return navigator.hardwareConcurrency <= 2 || 
           navigator.deviceMemory <= 2
  }
}
```
## Sistema de Renderizado y Optimización

### Renderer Principal

```javascript
class Renderer {
  private ctx: CanvasRenderingContext2D
  private canvas: HTMLCanvasElement
  private camera: Camera
  
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.camera = new Camera()
    
    // Optimizaciones de renderizado
    this.ctx.imageSmoothingEnabled = false // Pixel art style
    this.ctx.textBaseline = 'top'
  }
  
  clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }
  
  drawSprite(sprite: HTMLImageElement, x: number, y: number, 
             width?: number, height?: number): void {
    // Culling - no dibujar si está fuera del viewport
    if (x + (width || sprite.width) < this.camera.x || 
        x > this.camera.x + this.canvas.width) {
      return
    }
    
    this.ctx.drawImage(sprite, x - this.camera.x, y - this.camera.y, 
                       width || sprite.width, height || sprite.height)
  }
  
  drawText(text: string, x: number, y: number, 
           font: string = '24px Arial', color: string = 'white'): void {
    this.ctx.font = font
    this.ctx.fillStyle = color
    this.ctx.fillText(text, x, y)
  }
}
```

### Sistema de Partículas

```javascript
class ParticleSystem {
  private particles: Particle[] = []
  private maxParticles: number = 100
  
  emit(config: ParticleConfig): void {
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift() // Remover partícula más antigua
    }
    
    this.particles.push(new Particle(config))
  }
  
  update(deltaTime: number): void {
    this.particles = this.particles.filter(particle => {
      particle.update(deltaTime)
      return particle.isAlive()
    })
  }
  
  render(renderer: Renderer): void {
    this.particles.forEach(particle => particle.render(renderer))
  }
  
  // Efectos específicos del juego
  createGhostTrail(position: Vector2): void {
    this.emit({
      position: position.clone(),
      velocity: new Vector2(Math.random() * 2 - 1, Math.random() * 2 - 1),
      color: 'rgba(255, 255, 255, 0.5)',
      life: 1000,
      size: 4
    })
  }
  
  createDeathExplosion(position: Vector2): void {
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20
      this.emit({
        position: position.clone(),
        velocity: new Vector2(Math.cos(angle) * 5, Math.sin(angle) * 5),
        color: 'rgba(255, 100, 100, 1)',
        life: 2000,
        size: 6
      })
    }
  }
}
```

### Parallax Background System

```javascript
class BackgroundLayer {
  sprite: HTMLImageElement
  speed: number
  x: number = 0
  
  constructor(sprite: HTMLImageElement, speed: number) {
    this.sprite = sprite
    this.speed = speed
  }
  
  update(deltaTime: number): void {
    this.x -= this.speed * deltaTime
    
    // Reset cuando sale completamente de pantalla
    if (this.x <= -this.sprite.width) {
      this.x = 0
    }
  }
  
  render(renderer: Renderer): void {
    // Dibujar imagen principal
    renderer.drawSprite(this.sprite, this.x, 0)
    
    // Dibujar imagen repetida para seamless scrolling
    renderer.drawSprite(this.sprite, this.x + this.sprite.width, 0)
  }
}

class ParallaxBackground {
  layers: BackgroundLayer[] = []
  
  addLayer(sprite: HTMLImageElement, speed: number): void {
    this.layers.push(new BackgroundLayer(sprite, speed))
  }
  
  update(deltaTime: number): void {
    this.layers.forEach(layer => layer.update(deltaTime))
  }
  
  render(renderer: Renderer): void {
    // Renderizar de atrás hacia adelante
    this.layers.forEach(layer => layer.render(renderer))
  }
}
```

## Sistema de Audio

### Audio Manager

```javascript
class AudioSystem {
  private audioContext: AudioContext
  private sounds: Map<string, AudioBuffer> = new Map()
  private masterVolume: number = 1.0
  private sfxVolume: number = 0.8
  
  async init(): Promise<void> {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
      await this.loadSounds()
    } catch (error) {
      console.warn('Audio not available:', error)
    }
  }
  
  private async loadSounds(): Promise<void> {
    const soundFiles = {
      'jump': 'assets/jump.wav',
      'game_over': 'assets/game_over.wav'
    }
    
    for (const [name, url] of Object.entries(soundFiles)) {
      try {
        const response = await fetch(url)
        const arrayBuffer = await response.arrayBuffer()
        const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)
        this.sounds.set(name, audioBuffer)
      } catch (error) {
        console.warn(`Failed to load sound ${name}:`, error)
      }
    }
  }
  
  play(soundName: string, volume: number = 1.0): void {
    if (!this.audioContext || !this.sounds.has(soundName)) return
    
    const buffer = this.sounds.get(soundName)
    const source = this.audioContext.createBufferSource()
    const gainNode = this.audioContext.createGain()
    
    source.buffer = buffer
    gainNode.gain.value = volume * this.sfxVolume * this.masterVolume
    
    source.connect(gainNode)
    gainNode.connect(this.audioContext.destination)
    
    source.start()
    
    // Efectos especiales
    if (soundName === 'jump') {
      this.addReverbEffect(gainNode)
    } else if (soundName === 'game_over') {
      this.addFadeOutEffect(gainNode, 2000)
    }
  }
  
  private addReverbEffect(gainNode: GainNode): void {
    // Implementar reverb para efecto fantasmal
    const convolver = this.audioContext.createConvolver()
    // ... configuración de reverb
  }
  
  private addFadeOutEffect(gainNode: GainNode, duration: number): void {
    const currentTime = this.audioContext.currentTime
    gainNode.gain.exponentialRampToValueAtTime(0.01, currentTime + duration / 1000)
  }
}
```

## Manejo de Errores y Recuperación

### Error Handler Global

```javascript
class ErrorHandler {
  private static instance: ErrorHandler
  private errorLog: GameError[] = []
  
  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler()
    }
    return ErrorHandler.instance
  }
  
  init(): void {
    // Capturar errores JavaScript
    window.addEventListener('error', (event) => {
      this.handleError(new GameError('JavaScript Error', event.error))
    })
    
    // Capturar promesas rechazadas
    window.addEventListener('unhandledrejection', (event) => {
      this.handleError(new GameError('Promise Rejection', event.reason))
    })
  }
  
  handleError(error: GameError): void {
    this.errorLog.push(error)
    console.error('Game Error:', error)
    
    // Estrategias de recuperación
    switch (error.type) {
      case 'ASSET_LOAD_FAILED':
        this.handleAssetLoadFailure(error)
        break
      case 'AUDIO_UNAVAILABLE':
        this.handleAudioFailure(error)
        break
      case 'STORAGE_UNAVAILABLE':
        this.handleStorageFailure(error)
        break
      default:
        this.handleGenericError(error)
    }
  }
  
  private handleAssetLoadFailure(error: GameError): void {
    // Usar placeholders para assets faltantes
    AssetManager.usePlaceholder(error.assetName)
    GameEvents.emit('asset-load-failed', error.assetName)
  }
  
  private handleAudioFailure(error: GameError): void {
    // Continuar sin audio
    AudioSystem.disable()
    UI.showNotification('Audio no disponible - continuando sin sonido')
  }
  
  private handleStorageFailure(error: GameError): void {
    // Usar memoria temporal
    StorageManager.useMemoryFallback()
    UI.showNotification('Datos no se guardarán permanentemente')
  }
}
```

### Graceful Degradation

```javascript
class PerformanceMonitor {
  private frameCount: number = 0
  private lastFPSCheck: number = 0
  private currentFPS: number = 60
  private performanceMode: 'high' | 'medium' | 'low' = 'high'
  
  update(): void {
    this.frameCount++
    const now = performance.now()
    
    if (now - this.lastFPSCheck >= 1000) {
      this.currentFPS = this.frameCount
      this.frameCount = 0
      this.lastFPSCheck = now
      
      this.adjustPerformanceMode()
    }
  }
  
  private adjustPerformanceMode(): void {
    if (this.currentFPS < 30 && this.performanceMode !== 'low') {
      this.performanceMode = 'low'
      this.applyLowPerformanceSettings()
    } else if (this.currentFPS < 45 && this.performanceMode === 'high') {
      this.performanceMode = 'medium'
      this.applyMediumPerformanceSettings()
    }
  }
  
  private applyLowPerformanceSettings(): void {
    ParticleSystem.setMaxParticles(25)
    ParallaxBackground.disableLayer(0) // Deshabilitar capa más pesada
    Renderer.setQuality('low')
    console.log('Switched to low performance mode')
  }
  
  private applyMediumPerformanceSettings(): void {
    ParticleSystem.setMaxParticles(50)
    Renderer.setQuality('medium')
    console.log('Switched to medium performance mode')
  }
}
```

## Estrategia de Testing

### Testing de Unidades

El sistema incluirá tests unitarios para validar:

- **Funciones de física**: Gravedad, velocidad, aceleración
- **Detección de colisiones**: AABB, casos edge, precisión
- **Lógica de puntuación**: Incrementos, high scores, persistencia
- **Generación de tuberías**: Espaciado, progresión de dificultad
- **Manejo de entrada**: Detección de eventos, normalización cross-platform

### Testing de Integración

Tests de integración para validar:

- **Game loop completo**: Update → Render cycle
- **Transiciones de estado**: Menu → Playing → Game Over
- **Carga de assets**: Imágenes, audio, fallbacks
- **Persistencia de datos**: localStorage, recuperación de errores
- **Compatibilidad de navegadores**: Chrome, Firefox, Safari, Edge

### Testing de Rendimiento

- **Medición de FPS**: Validar 60 FPS en desktop, 30 FPS mínimo en móvil
- **Uso de memoria**: Máximo 50MB durante ejecución
- **Tiempo de carga**: Máximo 3 segundos en conexión 3G
- **Stress testing**: Múltiples partidas, memory leaks

### Testing Visual y de Regresión

- **Snapshot testing**: Capturas de diferentes estados del juego
- **Responsive testing**: Diferentes tamaños de pantalla
- **Cross-browser testing**: Consistencia visual entre navegadores
- **Mobile testing**: Touch controls, viewport, orientación

### Testing de Accesibilidad

- **Lectores de pantalla**: Descripciones de estado del juego
- **Controles alternativos**: Soporte para diferentes métodos de entrada
- **Contraste de colores**: Visibilidad en diferentes condiciones
- **Navegación por teclado**: Acceso completo sin mouse

La estrategia de testing incluye tanto tests automatizados como testing manual en dispositivos reales para asegurar una experiencia de usuario óptima en todos los escenarios de uso.
## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Game Loop Execution Order

*For any* game state and frame update, the game loop SHALL execute phases in the exact order: input processing → game state update → rendering, ensuring consistent execution sequence across all frames.

**Validates: Requirements 1.2**

### Property 2: Temporal Interpolation Consistency

*For any* delta time variation between frames, the temporal interpolation system SHALL maintain consistent game object positions and animations, ensuring smooth gameplay regardless of device performance variations.

**Validates: Requirements 1.5**

### Property 3: Gravitational Physics Consistency

*For any* duration without player input, the ghost SHALL consistently apply gravitational acceleration of 0.8 pixels per frame², ensuring predictable falling behavior across all game states.

**Validates: Requirements 2.4**

### Property 4: Horizontal Movement Invariant

*For any* game state during active gameplay, the ghost SHALL maintain constant horizontal velocity of 4 pixels per frame toward the right, ensuring consistent forward progression regardless of vertical movement or game events.

**Validates: Requirements 2.5**

### Property 5: Terminal Velocity Limit

*For any* falling duration, the ghost's downward velocity SHALL never exceed 15 pixels per frame, ensuring controlled falling speed regardless of how long gravity has been applied.

**Validates: Requirements 2.7**

### Property 6: Pipe Generation Continuity

*For any* pipe that exits the visible area on the left side, the system SHALL generate exactly one new pipe on the right side, maintaining continuous obstacle flow throughout gameplay.

**Validates: Requirements 3.2**

### Property 7: Difficulty Progression Consistency

*For any* score milestone (multiples of 10, 15, or 20 points), the game SHALL apply the corresponding difficulty adjustments (gap reduction, speed increase, spacing reduction) while respecting minimum and maximum limits, ensuring predictable progression scaling.

**Validates: Requirements 3.4, 3.5, 3.7**

### Property 8: Collision Detection Completeness

*For any* ghost position that intersects with pipes, ground (y ≤ 0), or ceiling (y ≥ viewport.height), the collision system SHALL detect the intersection and trigger game termination, ensuring comprehensive boundary and obstacle collision detection.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 9: Asset Failure Recovery

*For any* asset that fails to load, the system SHALL display an appropriate placeholder and continue normal game operation, ensuring graceful degradation without game interruption.

**Validates: Requirements 4.6**

### Property 10: Score Increment Accuracy

*For any* pipe that the ghost passes completely through, the scoring system SHALL increment the score by exactly 1 point, ensuring accurate score tracking for all successful pipe traversals.

**Validates: Requirements 5.1**

### Property 11: High Score Persistence

*For any* final score that exceeds the current high score, the system SHALL update and persist the new high score value, ensuring accurate record keeping across game sessions.

**Validates: Requirements 5.4**

### Property 12: Survival Rate Calculation Accuracy

*For any* set of game session data, the survival rate calculation SHALL equal (completed games / total attempts) × 100, ensuring mathematically correct statistical reporting.

**Validates: Requirements 5.7**
## Error Handling

### Error Classification and Recovery Strategies

El sistema de manejo de errores de Flappy Kiro está diseñado para proporcionar una experiencia de usuario robusta mediante estrategias de recuperación graceful y degradación controlada.

#### Categorías de Errores

**1. Errores de Carga de Assets**
- **Descripción**: Falla en la carga de imágenes, audio o otros recursos
- **Estrategia**: Uso de placeholders y continuación del juego
- **Implementación**: AssetManager con fallbacks automáticos

**2. Errores de Audio**
- **Descripción**: Web Audio API no disponible o falla en reproducción
- **Estrategia**: Modo silencioso sin interrumpir gameplay
- **Implementación**: AudioSystem con detección de capacidades

**3. Errores de Almacenamiento**
- **Descripción**: localStorage no disponible o cuota excedida
- **Estrategia**: Uso de memoria temporal para la sesión actual
- **Implementación**: StorageManager con fallback a memoria

**4. Errores de Rendimiento**
- **Descripción**: FPS por debajo del umbral mínimo
- **Estrategia**: Activación automática de modo de rendimiento reducido
- **Implementación**: PerformanceMonitor con ajustes dinámicos

**5. Errores de Entrada**
- **Descripción**: Eventos de input no reconocidos o dispositivos no soportados
- **Estrategia**: Normalización de eventos y controles alternativos
- **Implementación**: InputManager con detección de capacidades

#### Mecanismos de Recuperación

**Graceful Degradation**
```javascript
class GracefulDegradation {
  static applyFallbacks(): void {
    // Audio fallback
    if (!AudioSystem.isAvailable()) {
      UI.showNotification('Modo silencioso activado')
      GameConfig.audioEnabled = false
    }
    
    // Storage fallback
    if (!StorageManager.isAvailable()) {
      UI.showNotification('Puntuaciones no se guardarán')
      StorageManager.useMemoryMode()
    }
    
    // Performance fallback
    if (PerformanceMonitor.getCurrentFPS() < 30) {
      ParticleSystem.reduce()
      BackgroundSystem.simplify()
      UI.showNotification('Modo de rendimiento reducido')
    }
  }
}
```

**Error Boundaries**
- Aislamiento de errores por componente
- Prevención de cascada de fallos
- Logging detallado para debugging

**User Feedback**
- Notificaciones no intrusivas sobre degradaciones
- Mensajes informativos sobre limitaciones temporales
- Opciones de reinicio cuando sea apropiado

## Testing Strategy

### Enfoque de Testing Dual

La estrategia de testing para Flappy Kiro combina **unit tests** para casos específicos y **property-based tests** para validación comprehensiva de propiedades universales.

#### Unit Testing

**Scope**: Casos específicos, ejemplos concretos y condiciones edge

**Casos de Test Unitarios**:
- Valores iniciales específicos (abertura de tuberías: 150px, espaciado: 300px)
- Comportamientos de input específicos (espacio, click, touch → salto con -12 píxeles/frame)
- Transiciones de estado específicas (Menu → Playing → Game Over)
- Condiciones de error específicas (audio no disponible, localStorage no disponible)
- Timing específico (Game Over en <100ms tras colisión)

**Herramientas**: Jest para JavaScript, con mocks para Canvas y Web APIs

#### Property-Based Testing

**Scope**: Propiedades universales que deben mantenerse para todos los inputs válidos

**Configuración de Property Tests**:
- **Mínimo 100 iteraciones** por test debido a la naturaleza aleatoria
- **Librería**: fast-check para JavaScript
- **Tag format**: `Feature: flappy-kiro, Property {number}: {property_text}`

**Property Tests Implementados**:

1. **Game Loop Execution Order** - Verificar orden input→update→render para cualquier estado
2. **Temporal Interpolation Consistency** - Validar consistencia con diferentes delta times
3. **Gravitational Physics** - Verificar aplicación correcta de gravedad para cualquier duración
4. **Horizontal Movement Invariant** - Validar velocidad horizontal constante en cualquier estado
5. **Terminal Velocity Limit** - Verificar límite de velocidad para cualquier duración de caída
6. **Pipe Generation Continuity** - Validar generación 1:1 para cualquier pipe que salga
7. **Difficulty Progression** - Verificar ajustes correctos para cualquier milestone de puntuación
8. **Collision Detection** - Validar detección para cualquier posición de intersección
9. **Asset Failure Recovery** - Verificar placeholders para cualquier asset que falle
10. **Score Increment Accuracy** - Validar incremento correcto para cualquier pipe atravesado
11. **High Score Persistence** - Verificar actualización para cualquier nuevo récord
12. **Survival Rate Calculation** - Verificar cálculo matemático para cualquier dataset

#### Integration Testing

**Scope**: Validación de componentes trabajando juntos

**Tests de Integración**:
- Game loop completo con todos los sistemas activos
- Carga completa de assets y inicialización del juego
- Flujo completo de gameplay: inicio → juego → game over → reinicio
- Persistencia de datos end-to-end
- Compatibilidad cross-browser

#### Performance Testing

**Métricas Objetivo**:
- **Desktop**: 60 FPS constantes
- **Mobile**: Mínimo 30 FPS
- **Memoria**: Máximo 50MB durante ejecución
- **Carga**: Máximo 3 segundos en 3G

**Tests de Rendimiento**:
- Stress testing con múltiples partidas consecutivas
- Memory leak detection
- FPS monitoring en diferentes dispositivos
- Tiempo de carga en diferentes condiciones de red

#### Visual Regression Testing

**Scope**: Consistencia visual y responsive design

**Tests Visuales**:
- Snapshot testing de diferentes estados del juego
- Responsive testing en múltiples resoluciones
- Cross-browser visual consistency
- Mobile viewport y touch controls

#### Accessibility Testing

**Scope**: Inclusividad y usabilidad universal

**Tests de Accesibilidad**:
- Screen reader compatibility
- Keyboard navigation
- Color contrast validation
- Alternative input methods

### Continuous Integration

**Pipeline de CI/CD**:
1. **Unit Tests** - Ejecución rápida en cada commit
2. **Property Tests** - Ejecución en pull requests
3. **Integration Tests** - Ejecución nocturna
4. **Performance Tests** - Ejecución semanal
5. **Visual Tests** - Ejecución en releases

**Criterios de Aceptación**:
- 100% de unit tests pasando
- 100% de property tests pasando (mínimo 100 iteraciones cada uno)
- Performance tests dentro de métricas objetivo
- Zero visual regressions en browsers objetivo

Esta estrategia de testing comprehensiva asegura que Flappy Kiro mantenga alta calidad, rendimiento consistente y experiencia de usuario robusta a través de todas las plataformas y condiciones de uso soportadas.