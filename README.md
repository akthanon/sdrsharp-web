# SDR# Web — interfaz estilo SDRSharp para RTL-SDR sobre OpenWebRX+

Interfaz web completa estilo **SDRSharp (SDR#)** para una RTL-SDR, usando
**OpenWebRX+ v1.2.x** como motor DSP en el servidor (no modifica el backend:
habla con su mismo WebSocket `/ws/`).

> Standalone single-file web UI imitating SDRSharp, powered by an
> OpenWebRX+ backend (FFT + audio streaming over WebSocket).

## Características

- ☑ Botón de arranque/parada, frecuencia grande editable (MHz o Hz + Enter)
- ☑ **Flechas ◀ ▶ por dígito seleccionado** (clic en un dígito de la caja y
  las flechas suben/bajan ese dígito, como en SDR#); rueda sobre un dígito =
  ajustarlo; flechas ←/→ del teclado = un paso del dígito marcado
- ☑ Espectro + cascada con zoom/paneo, rejilla de frecuencias y etiquetas
- ☑ **Bordes del filtro visibles y arrastrables** sobre el espectro
  (redimensionado simétrico, como en SDR#), con deslizadores de ancho y shift IF
- ☑ Modos de audio: **WFM, BCFM estéreo, NFM, AM, SAM, USB, LSB, CW**
  (incluye los canales HD/tipo 4 y estéreo/tipo 6 que la UI original usa para WFM)
- ☑ Squelch, reducción de ruido, volumen, mute, **medidor VU de audio** y S-meter RF
- ☑ Peak-hold, congelar imagen, lectura de frecuencia/nivel bajo el cursor,
  ajuste a portadora (snap al pico), botón «Ir al pico»
- ☑ Selector de paleta de cascada (SDR#, Incendio, Océano, Monocromo)
- ☑ Paneles de banda/perfil SDR y **Gestor de frecuencias** con frecuencias
  conocidas agrupadas (FM, aérea, marina, NOAA, radioaficionados, APT,
  PMR446…) + marcadores del servidor, con filtro de búsqueda
- ☑ **Búsqueda automática de señal (seek)** ▲/▼ con umbral de nivel
- ☑ Memoria **A/B**, grabación de audio (WebM) con enlace de descarga
- ☑ Reconexión con backoff exponencial (no dispara el anti-bot del servidor)

## Requisitos

- OpenWebRX+ 1.2.x sirviendo en el puerto 8073 con una RTL-SDR configurada
  (perfiles con `center_freq`/`samp_rate`), `allow_center_freq_changes: true`
  y —recomendado en redes de confianza— `bot_ban_enabled: false` en
  `/var/lib/openwebrx/settings.json` (el anti-bot banea a los clientes que se
  reconectan varias veces en pocos segundos; ver Notas).

## Instalación

```bash
# copia el archivo a la carpeta de estáticos de OpenWebRX+ (ajusta la ruta)
sudo cp sdrsharp.html /usr/lib/python3/dist-packages/htdocs/sdrsharp.html

# o usa el instalador incluido:
./install.sh /ruta/a/htdocs
```

Después abre `http://<host>:8073/static/sdrsharp.html` (LAN, localhost o tu
dirección Tailscale/VPN) y pulsa **▶ Iniciar receptor** (el navegador exige un
clic para permitir el audio). Con **Ctrl+F5** fuerzas recarga sin caché.

El acceso directo también queda disponible desde la interfaz original si
instalas el plugin opcional `xdrtools` (ver `plugins/`): añade una barra de
sintonía rápida con un botón «SDR# Web ↗». Es opcional; la página funciona sola.

## Notas

- **Anti-bot de OpenWebRX+**: con el valor por defecto (`bot_ban_enabled: true`)
  el servidor banea 12 min a las IP que abren varias conexiones en <10 s. La
  página usa backoff con límite para no dispararlo, pero en receptores
  domésticos/LAN se recomienda desactivarlo.
- **Clave mágica**: el servidor exige `magic_key` para recentrar la SDR
  (`setfrequency`); por defecto es `memagic` y la página ya la envía. Si la
  cambias en los ajustes del servidor, ponla también en la URL con `#key=...`.
- Los modos IQ/DRM/DAB/HDR del servidor no producen audio por esta vía y por
  eso no aparecen en el panel RADIO.
- Funciona en navegadores modernos (Chrome/Firefox/Edge/Safari recientes).

## Licencia

MIT — ver `LICENSE`. Proyecto independiente, no afiliado a SDRSharp ni a
OpenWebRX+.
