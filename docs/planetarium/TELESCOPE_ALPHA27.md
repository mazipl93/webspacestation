# WSS Observatory ALPHA.27 / Android telescope candidate

All functions are free. No Cloudflare, Supabase or production changes. Native Android local networking only. No account or third-party native library. 

## Supported
- Offline virtual mount with simulated slew, sidereal tracking, stop, park, unpark, reticle on the existing sky and fixed J2000 object selection.
- Alpaca IPv4 manual entry (Wi-Fi/Ethernet), UDP discovery port 32227, telemetry. In explicit simulator mode only, a server whose device name identifies as a simulator may receive commands. Verify the simulator is not attached to any physical mount. Real mode never sends PUT.
- SynScan App Protocol UDP port 11881 (configurable), read-only; use SynScan itself for alignment and motion. No physical commands.
- USB device inventory only. No serial driver or Bluetooth control yet.
- Android 17 local network runtime permission. Native LAN-only sockets, timeouts, command allowlists, bounded responses; no WebView mixed content or global cleartext switch.
- Fixed stars/deep-sky only. GoTo blocked below 5 degrees or within 30 degrees of Sun. External simulator requires matching location, real time 1x, known frame and tracking. Topocentric conversion is approximate (precession/nutation) and NOT approved for physical pointing. Stop does not guarantee hardware motion ceases; physical hand controller is required. No real mount movements have been validated.

## Test on Pixel 8
1. Install as update; Settings > Telescope > Virtual telescope > Connect. Pick a visible fixed star or deep-sky object (use simulated time if needed). From its object card choose Telescope, GoTo, then Show reticle on sky. Check tracking, stop, park/unpark, app background/resume, back and disconnect.
2. On Windows run official ASCOM Alpaca Omni Simulator: https://ascom-standards.org/Downloads/Index.htm . Enable telescope simulator, set location to match WSS and real time, permit local firewall for the private network. Enter PC LAN IP and actual port (commonly 32323), device number (commonly 0), explicit simulator mode. No physical hardware connected. Check connect, telemetry, tracking, GoTo and stop; unplug Wi-Fi during telemetry. Discovery may be blocked by firewall/router; use manual IP.
3. For SynScan use manufacturer app emulator if available: https://www.skywatcher.com/download/software/synscan-app/about/ . Select local address/port (default UDP 11881). Verify telemetry only.
4. USB detection only: plug in a known USB OTG device, list VID/PID; do not connect RJ45 hand-controller jacks to Ethernet.

## Protocol sources
- https://ascom-standards.org/newdocs/telescope.html
- https://ascom-standards.org/newdocs/refframe-faq.html
- https://inter-static.skywatcher.com/downloads/synscan_app_protocol_20230902.pdf
- https://developer.android.com/privacy-and-security/local-network-permission

## Gates before physical write support
Validate exact coordinate frame incl. aberration/refraction, mount alignment and UTC/site, hardware limits, meridian flip, path to target (not just endpoint), real emergency stop, loss of connection, reconnect and duplicate command handling, confirmation and hardware tests with an observer present. Direct USB serial drivers and Bluetooth need separate real-device testing. 
