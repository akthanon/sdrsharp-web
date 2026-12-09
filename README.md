# SDR# Web — SDRSharp-style interface for RTL-SDR over OpenWebRX+

Complete web interface in the style of **SDRSharp (SDR#)** for an RTL-SDR, using
**OpenWebRX+ v1.2.x** as the DSP engine on the server (it does not modify the backend:
it talks to its same WebSocket `/ws/`).

> Standalone single-file web UI imitating SDRSharp, powered by an
> OpenWebRX+ backend (FFT + audio streaming over WebSocket).

## Features

- ☑ Start/stop button, large editable frequency (MHz or Hz + Enter)
- ☑ **◀ ▶ arrows per selected digit** (click a digit in the box and
  the arrows increase/decrease that digit, like in SDR#); mouse wheel over a digit =
  adjust it; keyboard ←/→ arrows = one step of the selected digit
- ☑ Spectrum + waterfall with zoom/pan, frequency grid, and labels
- ☑ **Visible and draggable filter edges** on the spectrum
  (symmetric resizing, like in SDR#), with bandwidth and IF shift sliders
- ☑ Audio modes: **WFM, stereo BCFM, NFM, AM, SAM, USB, LSB, CW**
  (includes the HD/type 4 and stereo/type 6 channels that the original UI uses for WFM)
- ☑ Squelch, noise reduction, volume, mute, **audio VU meter**, and RF S-meter
- ☑ Peak-hold, freeze display, frequency/level readout under the cursor,
  snap to carrier (peak snap), "Go to peak" button
- ☑ Waterfall palette selector (SDR#, Fire, Ocean, Monochrome)
- ☑ SDR band/profile panels and **Frequency manager** with grouped
  known frequencies (FM, aviation, marine, NOAA, amateur radio, APT,
  PMR446…) + server markers, with search filter
- ☑ **Automatic signal search (seek)** ▲/▼ with level threshold
- ☑ **A/B** memory, audio recording (WebM) with download link
- ☑ Reconnection with exponential backoff (does not trigger the server anti-bot)

## Requirements

- OpenWebRX+ 1.2.x serving on port 8073 with an RTL-SDR configured
  (profiles with `center_freq`/`samp_rate`), `allow_center_freq_changes: true`
  and — recommended on trusted networks — `bot_ban_enabled: false` in
  `/var/lib/openwebrx/settings.json` (the anti-bot bans clients that
  reconnect several times within a few seconds; see Notes).

## Installation

```bash
# copy the file to the OpenWebRX+ static folder (adjust the path)
sudo cp sdrsharp.html /usr/lib/python3/dist-packages/htdocs/sdrsharp.html

# or use the included installer:
./install.sh /path/to/htdocs
```

Then open `http://<host>:8073/static/sdrsharp.html` (LAN, localhost, or your
Tailscale/VPN address) and press **▶ Start receiver** (the browser requires a
click to allow audio). Use **Ctrl+F5** to force a cache-free reload.

The direct shortcut is also available from the original interface if you install
the optional `xdrtools` plugin (see `plugins/`): it adds a quick tuning bar
with an "SDR# Web ↗" button. It is optional; the page works on its own.

## Notes

- **OpenWebRX+ anti-bot**: with the default value (`bot_ban_enabled: true`),
  the server bans IPs for 12 min if they open several connections in <10 s. The
  page uses capped backoff to avoid triggering it, but on home/LAN receivers
  it is recommended to disable it.
- **Magic key**: the server requires `magic_key` to recenter the SDR
  (`setfrequency`); by default it is `memagic`, and the page already sends it. If
  you change it in the server settings, also set it in the URL with `#key=...`.
- The server's IQ/DRM/DAB/HDR modes do not produce audio through this path,
  so they do not appear in the RADIO panel.
- Works in modern browsers (recent Chrome/Firefox/Edge/Safari).

## License

MIT — see `LICENSE`. Independent project, not affiliated with SDRSharp or
OpenWebRX+.
