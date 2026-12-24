# AlwaysOn · Mantén tu equipo despierto

Aplicación web estática, sin dependencias y 100 % offline para evitar que la pantalla o el equipo se bloqueen, con animaciones de fondo en Canvas y modo **Picture-in-Picture (PiP)**.

## Características

- **Protección multicapa contra bloqueo**
  - **Screen Wake Lock API** nativa en la ventana principal (se reactiva automáticamente al volver a la pestaña).
  - **Wake Lock en Document PiP** para mantener el bloqueo desactivado aunque minimices la ventana principal.
  - **Stream de vídeo silencioso continuo** como respaldo automático en entornos sin `navigator.wakeLock` (por ejemplo, al abrir con `file://`).
- **Picture-in-Picture (PiP) dual + respaldo**
  - **Document PiP interactivo** (Chrome / Edge en `https://` o `localhost`): mini ventana flotante con animación en vivo, reloj, temporizador y botones para pausar/activar, cambiar el fondo y volver.
  - **PiP de vídeo** (compatible también con Safari y `file://`): HUD en tiempo real con estado, hora, temporizador y barra de progreso que sigue actualizándose en segundo plano.
  - **Mini ventana emergente** como alternativa automática si el navegador no soporta ninguna API de PiP (p. ej. Firefox).
- **4 animaciones ambientales de bajo consumo**: *Aurora*, *Órbita*, *Constelación* y *Minimal*.
- **Temporizador opcional**: infinito (`∞`), `15m`, `30m`, `1h`, `2h` y `4h` con desactivación automática al terminar.
- **Modo Zen** y **Pantalla completa** para dejarlo limpio como fondo.

## Cómo usar

### Opción 1: Abrir directamente
Haz doble clic en `index.html`. El vídeo silencioso continuo y el PiP de vídeo funcionan directamente sin servidor.

### Opción 2: Servidor local (recomendado)
Para desbloquear la **Screen Wake Lock API** nativa y la ventana **Document PiP interactiva** en Chrome o Edge, sírvelo desde `localhost`:

```bash
python3 -m http.server 8000
```

Y abre `http://localhost:8000` en tu navegador.

## Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `Espacio` | Activar / Pausar |
| `P` | Abrir / Cerrar Picture-in-Picture |
| `T` | Cambiar animación de fondo |
| `H` | Alternar Modo Zen |
| `F` | Alternar Pantalla completa |
| `Esc` | Salir del Modo Zen |

> **Nota:** Las políticas de energía administradas por tu sistema operativo o empresa pueden seguir bloqueando la pantalla aunque una página web solicite mantenerla despierta.
