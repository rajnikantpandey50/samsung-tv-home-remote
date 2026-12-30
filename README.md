# Samsung TV Minimal Home Launcher & Primary Web Remote

An ad-free, Apple TV–inspired **Minimal Home** launcher (`.wgt` Tizen Web App) and a zero-dependency **Primary Wi-Fi Web Remote & Phone Keyboard** for Samsung Smart TVs (Tizen OS).

> Built so you can control your Samsung TV from any phone or computer browser on your Wi-Fi—with a **custom Home button** that always opens your minimalist launcher instead of Samsung's cluttered Smart Hub / Samsung TV Plus, plus full phone/desktop typing into the TV.

---

## Repository Structure

```text
.
├── docs/
│   └── NEXT_PROJECT_UNIVERSAL_REMOTE.md  # Next project roadmap: Universal TV Remote app
├── launcher/               # Minimal Home Tizen TV app (.wgt source)
│   ├── app.js              # TV UI, D-pad navigation, Immich Photo Frame, & app launching
│   ├── build.sh            # Packages MinimalHome.wgt
│   ├── config.xml          # Tizen app manifest & privileges
│   ├── home.css            # 1920x1080 scaled Apple TV-inspired layout
│   ├── icon.png            # Launcher tile icon
│   ├── icons/              # Brand icons (inspired by Free My TV)
│   └── index.html          # Main stage, drawer, and modal sheets
├── monitor/                # TV Resource Monitor Tizen TV app (.wgt source)
│   ├── app.js              # Live CPU, RAM, PMS memory, storage, Wi-Fi & active process viewer
│   ├── build.sh            # Packages TVMonitor.wgt
│   ├── config.xml          # Tizen system/power/network manifest
│   ├── icon.png            # App tile icon
│   ├── index.html          # Telemetry dashboard layout
│   └── style.css           # Dark Glass telemetry cards & sparklines
└── remote/                 # Zero-dependency Python Web Remote & Keyboard server
    └── server.py           # HTTP UI + TLS WebSocket (8002) + REST + WoL
```

---

## Prerequisites

* A **Samsung Smart TV** running Tizen OS (2017+ / Tizen 3.0+ recommended) connected to your Wi-Fi/LAN.
* A **Mac, Linux, or Windows PC** on the **same Wi-Fi network** with:
  * **Python 3** (no third-party `pip` packages required)
  * `zip` (built into macOS/Linux)
  * **[Apps2Samsung CLI](https://github.com/Apps2Samsung/Apps2Samsung/releases)** (or Tizen Studio) to sign & install `.wgt` packages onto the TV.

---

## Part 1: Enable Developer Mode on Your Samsung TV

1. Turn on your Samsung TV and open the **Apps** screen.
2. Press **`1` `2` `3` `4` `5`** on your remote (use the `123` button on smart remotes).
3. In the **Developer Mode** popup:
   * Toggle **Developer Mode** to **ON**.
   * Enter your **computer's local IP address** in **Host PC IP** (find it on macOS with `ipconfig getifaddr en0`, or `ipconfig` / `hostname -I` on Windows/Linux).
   * Click **OK**.
4. **Full restart the TV**: Hold the **Power** button on the remote until the TV shuts down and the Samsung logo reappears (or unplug power for 10 seconds and plug back in).

---

## Part 2: Build & Install the Minimal Home Launcher

1. Clone this repository and package `MinimalHome.wgt`:
   ```bash
   git clone https://github.com/rajnikantpandey50/samsung-tv-home-remote.git
   cd samsung-tv-home-remote
   chmod +x launcher/build.sh
   ./launcher/build.sh
   ```
   This creates `launcher/MinimalHome.wgt`.

2. Find your TV's IP address (TV **Settings → General → Network → Network Status** or run `apps2samsung-cli scan`).

3. Prepare a signing certificate (no Samsung account required on older Tizen models like Tizen 5.5; on Tizen 7+, omit `--tizen-cert public` to sign with a Samsung account):
   ```bash
   apps2samsung-cli cert --prepare --tizen-cert public
   ```

4. Install and launch **Minimal Home** on your TV:
   ```bash
   apps2samsung-cli install launcher/MinimalHome.wgt --tv <TV_IP> --tizen-cert public --launch
   ```
   *(If your TV is Tizen 7+ and rejects `--tizen-cert public`, run `apps2samsung-cli install launcher/MinimalHome.wgt --tv <TV_IP> --launch` and sign in via the browser prompt once.)*

5. *(Optional)* Pin **Minimal Home** to slot #1 on your TV bar:
   * Go to **Apps** → highlight **Minimal Home** → hold **OK** → **Add to Home** → **Move** it to the far left.

---

## Part 3: Using & Customizing Minimal Home

* **Main Screen:**
  * Shows your **Clock & Date** in the top-left corner (or **Focused App Spotlight**), top-right quick icons, and a centered **Frosted Glass Shelf** of your favorite apps.
  * **Left / Right** moves across the shelf; **Up** reaches top actions; **OK** launches the highlighted app.
* **Bottom Drawer (`Down ▼` from the Shelf):**
  * Displays **TV Inputs** (`Live TV`, `HDMI 1–3`), **Web Shortcuts**, and quick tools (**Photo Frame**, **All Apps**, **Home Settings**).
  * Press **Up** or **Back** to close the drawer.
* **Home Settings (Gear icon):**
  * Change the **Home Title**
  * Switch **Appearance**: *Dark Glass*, *Light Glass*, or *Auto (Sunset)*
  * Switch **Top Area**: *Big Clock* vs *App Spotlight*, and toggle **Tile Labels**
  * **Shelf Editor**: Pin/unpin apps to the glass shelf, reorder (`◀` / `▶`), and hide any unwanted/preinstalled apps (includes built-in brand icon support for **Jellyfin** `AprZAARz4r.Jellyfin`).
  * **Photo Frame (Immich):** Runs natively on the TV using your Immich Server URL and `x-api-key` (no intermediate server needed). Loads multiple albums sequentially via lightweight `POST /api/search/metadata` requests (with caching and `GET /api/albums/{id}` fallback), displays photos **full screen** behind the frosted glass apps tray and top-left clock on the **Home Screen** while keeping all apps clickable, and supports **Auto-Start When Idle** (`Off`, `15s`–`15m`).
    * Inside Fullscreen Photo Frame: `◀ / ▶` switches photos, `OK` / `Play-Pause` pauses, `▲` selects the top-right **Settings** icon, `▼` toggles clock/info, and `Back` exits.
    * **Settings Form Navigation:** Visual row-by-row D-pad navigation; text inputs only open the TV keypad when you explicitly press `OK` (press `Back` or `▲ / ▼` to close the keypad without exiting the form). If Immich fails to load, **Photo Frame** opens **Immich Photo Frame Settings** automatically with the exact error message.
  * **TV Monitor (`monitor/`):** Companion diagnostic app installable via `./monitor/build.sh` that tracks live CPU load, system RAM & PMS web memory, storage capacity, Wi-Fi signal/bandwidth test, active background TV processes, and display/power state.

---

## Part 4: Run the Primary Web Remote & Phone Keyboard

The remote server runs on your computer and serves a mobile-friendly web remote on your local Wi-Fi—**no Samsung account or SmartThings app needed**.

1. Start the server (auto-discovers your Samsung TV on the local network, or pass `--tv <TV_IP>` explicitly):
   ```bash
   python3 remote/server.py
   ```
   Optional flags:
   ```bash
   python3 remote/server.py --tv <TV_IP> --port 8888
   ```
   The terminal prints the URL to open:
   * **On your phone (same Wi-Fi):** `http://<YOUR_MAC_IP>:8888`
   * **On this computer:** `http://localhost:8888`

2. **First-time pairing (once only):**
   * Open the remote URL and tap **Pair / Connect**.
   * When the TV pops up *"Allow PrimaryWebRemote?"*, select **Allow** with your physical remote.
   * The pairing token is saved locally in `remote/token.txt` (gitignored).

3. **Add to your Phone Home Screen:**
   * **iOS Safari:** Share → **Add to Home Screen**
   * **Android Chrome:** Menu (`⋮`) → **Add to Home screen**

### Remote Features
* **🏠 Home (Minimal Launcher):** Launches `Minimal Home` directly (`mH0m3L4unC.MinimalHome`) instead of Samsung Smart Hub / Samsung TV Plus. *(A separate **TV Hub** button is beside it if you need Samsung's stock menu.)*
* **⏻ Power & Wake-on-LAN:** Powers the TV off when online, or sends a WoL magic packet when asleep/off.
* **Full Controls:** D-pad + OK **or Touchpad mode** (swipe to navigate, tap = OK, 2-finger tap = Back), Volume ＋/－ & Mute, Channel ▲/▼ & Channel List, Source/Input, TV Settings Menu, Back, Exit App, Info, Playback (`⏪ ⏯ ⏹ ⏩`), Color buttons, and Number Pad (`0–9`, `Prev Ch`, `Sleep`).
* **Keyboard & URL Tab:**
  * **Type on TV / Type + Enter:** Type or paste text from your phone/Mac directly into any open Samsung TV keyboard/search box.
  * **Open Website on TV:** Launch `org.tizen.browser` straight to a URL without opening the on-screen keyboard.
* **Mac/PC Keyboard Shortcuts** *(when not typing in a text box)*:
  * `Arrow keys` = D-pad · `Enter` = OK · `Backspace` / `Esc` = Back · `Space` = Play/Pause · `+` / `-` = Volume · `M` = Mute · **`H`** = **Minimal Home**

---

## Tips & Troubleshooting

* **Stop Samsung TV Plus from hijacking the screen:**
  1. On Samsung's Home bar, highlight **Samsung TV Plus** → press **Down** (or hold **OK**) → **Remove** → **Disable**.
  2. In TV **Settings → General → Smart Features** (or *Start Screen Options*), turn **OFF** *Autorun Samsung TV Plus* and *Autorun Smart Hub*.
* **Physical Home Button Limitation:** Samsung hardcodes the physical remote's **Home** button to Samsung Smart Hub on non-rooted Tizen TVs. Using the Web Remote's **🏠 Home** button bypasses that and opens **Minimal Home** directly.
* **Phone can't reach `http://<MAC_IP>:8888`:** Ensure your phone and computer are on the same Wi-Fi subnet and allow Python incoming connections if macOS/Windows firewall prompts.
* **Known Issues / Roadmap:**
  * Regional apps without public Smart Hub numeric IDs (such as JioHotstar/JioCinema/SonyLIV) use `apps2samsung-cli` over Developer Mode when present on the host computer.

---

## Next Step in the Journey: Universal TV Remote (Next Project)

Our next project expands the current Python LAN bridge into a **Universal TV Remote** that anyone can pair directly with their TV on local Wi-Fi—removing the need to run a Python server manually on a computer and supporting multiple TV brands.

See the full design exploration, protocol comparison (Native Mobile App vs. Hybrid Companion Bridge), and milestone plan in **[`docs/NEXT_PROJECT_UNIVERSAL_REMOTE.md`](docs/NEXT_PROJECT_UNIVERSAL_REMOTE.md)**.
