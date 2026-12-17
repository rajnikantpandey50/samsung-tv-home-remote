# Next Project: Universal TV Remote App & Multi-Brand Pairing

> **Status:** Planned (Next Step in the Journey)  
> **Goal:** Evolve our custom Samsung Web Remote ([`remote/server.py`](../remote/server.py)) into a **universal TV remote** that anyone can pair with their TV on local Wi-Fi—with minimal or zero computer setup.

---

## Why Move Beyond a Local Python Web Server?

The current Web Remote (`remote/server.py`) runs cleanly on a Mac/PC/Linux host, but mobile web browsers (`Safari` / `Chrome`) cannot connect directly to most Smart TVs on a home network due to browser security restrictions:

1. **Untrusted Local TLS (`wss://<TV_IP>:8002`):** Smart TVs use self-signed local certificates that browsers reject on WebSocket upgrades.
2. **No CORS (`http://<TV_IP>:8001/api/v2/`):** Browser JavaScript cannot freely read REST device/app states from local TV endpoints.
3. **No Raw UDP / Multicast:** Browsers cannot run **SSDP / mDNS auto-discovery** or broadcast **Wake-on-LAN (WoL)** magic packets to turn on a sleeping TV.

To make pairing effortless for anyone, the transport/discovery layer needs native OS networking permissions.

---

## Architecture Options Under Consideration

### Option A: Native Mobile App *(Recommended — Zero Computer Required)*
Anyone installs the mobile app on their phone, joins their home Wi-Fi, picks a discovered TV, accepts the on-screen pairing prompt once, and immediately gets D-Pad, Touchpad, Keyboard, Media, App Launcher, and Power/WoL controls.

* **Candidate Stacks:**
  * **Flutter** or **React Native** *(single iOS + Android UI codebase paired with native Swift/Kotlin plugins for raw TCP/TLS sockets, mDNS/SSDP, and UDP WoL)*.
  * **Native SwiftUI (iOS-first):** Uses Apple's built-in `Network.framework` (`NWConnection` + `NWBrowser`) cleanly for custom TLS certificate handling, mDNS, and UDP broadcasts with zero third-party networking dependencies.
* **Pros:** Truly standalone—no terminal, Python, or always-on computer needed; supports native haptics, Home Screen widgets, and instant touchpad latency.
* **Trade-offs:**
  * Requires Local Network / Multicast entitlements on iOS and `ACCESS_WIFI_STATE` / multicast lock on Android.
  * iOS distribution requires an Apple Developer account (App Store / TestFlight) or local Xcode signing.
  * Installing custom Tizen `.wgt` apps (like `Minimal Home`) still relies on a desktop installer (`apps2samsung-cli` / TV-Store) once per TV.

### Option B: Portable Hybrid Companion *(Single-Binary Host Bridge + Mobile PWA)*
Package the backend as a lightweight **Go / Rust / Tauri** tray app (macOS, Windows, Linux, Docker, or Raspberry Pi) that serves the mobile Touchpad/Keyboard web UI with **QR-code onboarding** and `http://tvremote.local`.

* **Pros:** No App Store fees/review; works identically in Safari & Android Chrome; supports Developer Mode SDB operations and heavily encrypted protocols like Apple TV.
* **Cons:** Requires keeping one small host device (computer, NAS, or Raspberry Pi) running on the home LAN.

### Option C: Recommended Architecture — Native App Core + Modular TV Brand Adapters
Design a clean **protocol-adapter core** so one unified UI (D-Pad, Touchpad, Text Input, Power/WoL, App Shelf, Volume/Channel) drives multiple TV brands seamlessly:

| Brand / Platform | Discovery | Transport & Pairing | Power On |
| :--- | :--- | :--- | :--- |
| **Samsung Tizen (2016+)** | SSDP + `:8001` REST | TLS WebSocket `:8002` + Token + REST `:8001` | Wake-on-LAN UDP |
| **Android TV / Google TV** | `_androidtvremote2._tcp` mDNS | TLS Protobuf v2 (`:6466` / `:6467`) + 6-digit PIN | WoL / CEC |
| **LG webOS** | SSDP | WebSocket `:3000/:3001` (`SSAP` pairing key) | Wake-on-LAN UDP |
| **Roku** | SSDP (`roku:ecp`) | Plain HTTP ECP `:8060` (no pairing needed) | WoL / HTTP |
| **Apple TV** | `_companion-link._tcp` mDNS | HAP / Companion encrypted pairing | Wake-on-LAN / AirPlay |

---

## Planned Milestones

1. **Extract Protocol Specification:** Formalize the discovery, pairing, key-mapping, text-input, and app-launch interface learned from `remote/server.py` (including WebSocket heartbeat/watchdog & Touchpad sensitivity tuning).
2. **Choose Mobile Target & Prototype Discovery/Pairing:** Build an MVP pairing flow (auto-scan Wi-Fi → select TV → accept prompt → save per-TV profile/token/MAC).
3. **Add Brand Adapters:** Launch with universal **Samsung Tizen** support (working seamlessly alongside **Minimal Home** when installed), then layer **Android TV / Google TV**, **LG webOS**, and **Roku**.
4. **Polish User Experience:** Multi-TV room switching, saved custom shortcuts, haptic feedback, and one-tap Wake-on-LAN.
