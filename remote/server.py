#!/usr/bin/env python3
"""Zero-dependency Primary Web Remote, Keyboard & App Launcher for Samsung Tizen TVs."""

import argparse
import base64
import concurrent.futures
import json
import os
import select
import shutil
import socket
import ssl
import struct
import subprocess
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def resolve_state_dir():
    """Use remote/ when writable; fall back to ~/.config/samsung-tv-remote if repo dir is read-only."""
    fallback = os.path.join(os.path.expanduser("~"), ".config", "samsung-tv-remote")
    for fname in ("token.txt", "tv_state.json"):
        fpath = os.path.join(BASE_DIR, fname)
        if os.path.exists(fpath) and not os.access(fpath, os.W_OK):
            os.makedirs(fallback, exist_ok=True)
            return fallback
    if os.access(BASE_DIR, os.W_OK):
        return BASE_DIR
    os.makedirs(fallback, exist_ok=True)
    return fallback


STATE_DIR = resolve_state_dir()
TOKEN_PATH = os.path.join(STATE_DIR, "token.txt")
STATE_PATH = os.path.join(STATE_DIR, "tv_state.json")
LOCAL_CLI = os.path.join(BASE_DIR, "bin", "apps2samsung-cli")
HOST_TAG = socket.gethostname().split(".")[0][:18]
APP_NAME = f"PrimaryWebRemote-{HOST_TAG}" if HOST_TAG else "PrimaryWebRemote"

# Smart Hub numeric IDs verified to launch directly via REST port 8001
HUB_APP_IDS = {
    "netflix": "3201907018807",
    "org.tizen.netflix-app": "3201907018807",
    "3201907018807": "3201907018807",
    "prime": "3201910019365",
    "org.tizen.primevideo": "3201910019365",
    "3201910019365": "3201910019365",
    "youtube": "111299001912",
    "9Ur5IzDKqV.TizenYouTube": "111299001912",
    "111299001912": "111299001912",
    "spotify": "3201606009684",
    "rJeHak5zRg.Spotify": "3201606009684",
    "3201606009684": "3201606009684",
    "appletv": "3201807016597",
    "com.samsung.tv.aria-video": "3201807016597",
    "3201807016597": "3201807016597",
    "zee5": "3201810017104",
    "wKDM33Rods.ZEE5": "3201810017104",
    "3201810017104": "3201810017104",
}


def find_sdb_cli():
    if os.path.isfile(LOCAL_CLI) and os.access(LOCAL_CLI, os.X_OK):
        return LOCAL_CLI
    return shutil.which("apps2samsung-cli")


def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        s.close()


def fetch_tv_info(ip, rest_port=8001, timeout=1.0):
    try:
        with urllib.request.urlopen(f"http://{ip}:{rest_port}/api/v2/", timeout=timeout) as resp:
            if resp.status == 200:
                return json.loads(resp.read().decode("utf-8"))
    except Exception:
        return None
    return None


def discover_samsung_tv(rest_port=8001):
    local_ip = get_local_ip()
    parts = local_ip.split(".")
    if len(parts) != 4 or local_ip.startswith("127."):
        return None
    prefix = ".".join(parts[:3])

    def probe(ip):
        s = socket.socket()
        s.settimeout(0.35)
        try:
            s.connect((ip, rest_port))
            return ip
        except Exception:
            return None
        finally:
            s.close()

    candidates = [f"{prefix}.{i}" for i in range(1, 255)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=64) as ex:
        for ip in ex.map(probe, candidates):
            if ip:
                info = fetch_tv_info(ip, rest_port=rest_port, timeout=1.0)
                if info and info.get("device", {}).get("OS") == "Tizen":
                    return info["device"]
    return None


def load_state():
    if os.path.exists(STATE_PATH):
        try:
            with open(STATE_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {}


def save_state(state):
    try:
        with open(STATE_PATH, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2)
    except Exception:
        pass


class SimpleWSSClient:
    """Minimal RFC 6455 TLS WebSocket client with non-blocking drain and ping/pong checks."""

    def __init__(self, host, port, path, connect_timeout=6, io_timeout=3.0):
        self.raw = socket.create_connection((host, port), timeout=connect_timeout)
        self.raw.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        ctx.options |= getattr(ssl, "OP_LEGACY_SERVER_CONNECT", 0)
        self.sock = ctx.wrap_socket(self.raw, server_hostname=host)
        self.sock.settimeout(connect_timeout)
        self.io_timeout = io_timeout
        self._extra = b""

        key = base64.b64encode(os.urandom(16)).decode("ascii")
        req = (
            f"GET {path} HTTP/1.1\r\n"
            f"Host: {host}:{port}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode("ascii"))

        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise ConnectionError("TV closed connection during handshake")
            buf += chunk
        header = buf.split(b"\r\n\r\n", 1)[0].decode("latin1")
        if " 101 " not in header.splitlines()[0]:
            raise ConnectionError(f"WebSocket upgrade rejected: {header.splitlines()[0]}")
        self._extra = buf.split(b"\r\n\r\n", 1)[1]

    def set_runtime_timeout(self):
        self.sock.settimeout(self.io_timeout)

    def _read_exact(self, n):
        out = bytearray()
        if self._extra:
            take = min(n, len(self._extra))
            out.extend(self._extra[:take])
            self._extra = self._extra[take:]
        while len(out) < n:
            chunk = self.sock.recv(n - len(out))
            if not chunk:
                raise ConnectionError("TV closed WebSocket connection")
            out.extend(chunk)
        return bytes(out)

    def _send_frame(self, opcode, payload):
        mask = os.urandom(4)
        length = len(payload)
        header = bytearray([0x80 | opcode])
        if length < 126:
            header.append(0x80 | length)
        elif length < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", length))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", length))
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def _read_frame(self, timeout):
        self.sock.settimeout(timeout)
        b1, b2 = self._read_exact(2)
        opcode = b1 & 0x0F
        masked = bool(b2 & 0x80)
        length = b2 & 0x7F
        if length == 126:
            (length,) = struct.unpack("!H", self._read_exact(2))
        elif length == 127:
            (length,) = struct.unpack("!Q", self._read_exact(8))
        mask = self._read_exact(4) if masked else None
        payload = self._read_exact(length)
        if masked:
            payload = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        return opcode, payload

    def _has_buffered(self):
        return bool(self._extra) or (hasattr(self.sock, "pending") and self.sock.pending() > 0)

    def drain(self):
        """Drain any pending incoming frames and detect closed/EOF sockets immediately."""
        while True:
            if not self._has_buffered():
                readable, _, _ = select.select([self.sock], [], [], 0)
                if not readable:
                    return
            opcode, payload = self._read_frame(self.io_timeout)
            if opcode == 0x9:
                self._send_frame(0xA, payload)
            elif opcode == 0x8:
                raise ConnectionError("TV closed WebSocket session")

    def ping_check(self, timeout=1.5):
        """Send WebSocket ping and wait briefly for pong to verify live connection."""
        self.drain()
        self._send_frame(0x9, b"hb")
        deadline = time.time() + timeout
        while time.time() < deadline:
            remaining = max(0.05, deadline - time.time())
            if not self._has_buffered():
                readable, _, _ = select.select([self.sock], [], [], remaining)
                if not readable:
                    raise TimeoutError("TV ping timed out")
            opcode, payload = self._read_frame(remaining)
            if opcode == 0xA:
                return
            if opcode == 0x9:
                self._send_frame(0xA, payload)
            elif opcode == 0x8:
                raise ConnectionError("TV closed WebSocket session")
        raise TimeoutError("TV ping timed out")

    def send_json(self, obj):
        self._send_frame(0x1, json.dumps(obj).encode("utf-8"))

    def recv_json(self, timeout=None):
        t = self.io_timeout if timeout is None else timeout
        while True:
            opcode, payload = self._read_frame(t)
            if opcode == 0x9:
                self._send_frame(0xA, payload)
                continue
            if opcode == 0x8:
                raise ConnectionError("TV closed WebSocket session")
            if opcode in (0x1, 0x2):
                return json.loads(payload.decode("utf-8"))

    def close(self):
        try:
            self.sock.settimeout(0.3)
            self._send_frame(0x8, b"")
        except Exception:
            pass
        try:
            self.sock.close()
        except Exception:
            pass


class SamsungTVClient:
    """Thread-safe TV controller with WebSocket watchdog, REST 8001, SDB fallback & WoL."""

    def __init__(self, host, port, rest_port, mac, launcher_id, app_name=APP_NAME):
        self.host = host
        self.port = port
        self.rest_port = rest_port
        self.mac = mac
        self.launcher_id = launcher_id
        self.app_name = app_name
        self.last_error = ""
        self.sdb_cli = find_sdb_cli()
        self.lock = threading.Lock()
        self.ws = None
        threading.Thread(target=self._watchdog_loop, daemon=True).start()

    def _watchdog_loop(self):
        if os.path.exists(TOKEN_PATH):
            try:
                if self.is_online():
                    self.ensure_connected()
            except Exception:
                pass
        while True:
            time.sleep(12)
            if not self.lock.acquire(timeout=1.0):
                continue
            try:
                if self.ws is not None:
                    try:
                        self.ws.ping_check(timeout=1.5)
                    except Exception:
                        self.ws.close()
                        self.ws = None
            finally:
                self.lock.release()

    def _load_token(self):
        if os.path.exists(TOKEN_PATH):
            with open(TOKEN_PATH, "r", encoding="utf-8") as f:
                return f.read().strip()
        return ""

    def _save_token(self, token):
        if not token:
            return
        try:
            with open(TOKEN_PATH, "w", encoding="utf-8") as f:
                f.write(token.strip())
        except OSError as e:
            print(f"[TV token] Warning: failed to write {TOKEN_PATH}: {e}", flush=True)

    def _connect_locked(self, wait_for_pair=False):
        if self.ws:
            self.ws.close()
            self.ws = None

        token = self._load_token()
        if not token and not wait_for_pair:
            self.last_error = "Not paired yet. Tap Pair / Connect and select Allow on the TV."
            raise PermissionError(self.last_error)

        name_b64 = base64.b64encode(self.app_name.encode("utf-8")).decode("ascii")
        path = f"/api/v2/channels/samsung.remote.control?name={quote(name_b64)}"
        if token:
            path += f"&token={quote(token)}"

        timeout = 40 if wait_for_pair else 6
        print(f"[TV pair] Connecting to {self.host}:{self.port} as {self.app_name} (has_token={bool(token)})", flush=True)
        ws = SimpleWSSClient(self.host, self.port, path, connect_timeout=6, io_timeout=3.0)
        try:
            deadline = time.time() + timeout
            while time.time() < deadline:
                msg = ws.recv_json(timeout=max(1.0, deadline - time.time()))
                event = msg.get("event", "")
                print(f"[TV pair] event={event}", flush=True)
                if event == "ms.channel.connect":
                    new_token = msg.get("data", {}).get("token")
                    if new_token:
                        self._save_token(new_token)
                    ws.set_runtime_timeout()
                    self.ws = ws
                    self.last_error = ""
                    return {"paired": True, "has_token": bool(self._load_token())}
                if event == "ms.channel.unauthorized":
                    self.last_error = "Connection denied on TV screen. Tap Pair / Connect and select Allow."
                    raise PermissionError(self.last_error)
                if event == "ms.channel.timeOut":
                    self.last_error = "TV pairing popup timed out. Tap Pair / Connect and select Allow on the TV."
                    raise TimeoutError(self.last_error)
            self.last_error = "Timed out waiting for TV response."
            raise TimeoutError(self.last_error)
        except Exception as e:
            self.last_error = str(e)
            print(f"[TV pair] failed: {e}", flush=True)
            ws.close()
            raise

    def ensure_connected(self, wait_for_pair=True):
        with self.lock:
            if self.ws is not None:
                try:
                    self.ws.ping_check(timeout=1.2)
                    return {"paired": True, "has_token": bool(self._load_token())}
                except Exception:
                    self.ws.close()
                    self.ws = None
            return self._connect_locked(wait_for_pair=wait_for_pair)

    def _send_with_retry(self, payloads):
        with self.lock:
            for attempt in range(2):
                try:
                    if self.ws is None:
                        self._connect_locked(wait_for_pair=False)
                    else:
                        self.ws.drain()
                    for idx, p in enumerate(payloads):
                        if idx > 0:
                            time.sleep(0.03)
                        self.ws.send_json(p)
                    return
                except Exception:
                    if self.ws:
                        self.ws.close()
                        self.ws = None
                    if attempt == 1:
                        raise

    def send_text(self, text, finish=True):
        encoded = base64.b64encode(text.encode("utf-8")).decode("ascii")
        payloads = [
            {
                "method": "ms.remote.control",
                "params": {
                    "Cmd": encoded,
                    "DataOfCmd": "base64",
                    "TypeOfRemote": "SendInputString",
                },
            }
        ]
        if finish:
            payloads.append(
                {
                    "method": "ms.remote.control",
                    "params": {
                        "TypeOfRemote": "SendInputEnd",
                    },
                }
            )
        self._send_with_retry(payloads)

    def send_key(self, key, cmd="Click"):
        payload = {
            "method": "ms.remote.control",
            "params": {
                "Cmd": cmd,
                "DataOfCmd": key,
                "Option": "false",
                "TypeOfRemote": "SendRemoteKey",
            },
        }
        self._send_with_retry([payload])

    def _rest_get_app(self, app_id):
        try:
            with urllib.request.urlopen(f"http://{self.host}:{self.rest_port}/api/v2/applications/{quote(app_id)}", timeout=2.0) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception:
            return None

    def _rest_post_app(self, app_id, timeout=6.0):
        url = f"http://{self.host}:{self.rest_port}/api/v2/applications/{quote(app_id)}"
        req = urllib.request.Request(url, data=b"", method="POST")
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status == 200

    def _sdb_launch(self, app_id):
        if not self.sdb_cli:
            return False
        try:
            res = subprocess.run(
                [self.sdb_cli, "launch", app_id, "--tv", self.host, "--plain"],
                capture_output=True,
                text=True,
                timeout=8,
            )
            return res.returncode == 0
        except Exception:
            return False

    def open_home_launcher(self):
        """Reliably bring Minimal Home to the foreground from any app or TV Plus."""
        errors = []
        # 1. REST 8001 POST works independently of WebSocket state and wakes suspended MinimalHome
        try:
            if self._rest_post_app(self.launcher_id, timeout=6.0):
                return
        except Exception as e:
            errors.append(str(e))

        # 2. Try SDB launch if Developer Mode + CLI are available
        if self._sdb_launch(self.launcher_id):
            return

        # 3. Try WebSocket NATIVE_LAUNCH fallback
        try:
            self._send_with_retry([
                {
                    "method": "ms.channel.emit",
                    "params": {
                        "event": "ed.apps.launch",
                        "to": "host",
                        "data": {"appId": self.launcher_id, "action_type": "NATIVE_LAUNCH"},
                    },
                }
            ])
            return
        except Exception as e:
            errors.append(str(e))

        st = self._rest_get_app(self.launcher_id)
        if st and st.get("visible"):
            return
        if errors:
            raise RuntimeError(errors[-1])

    def launch_app(self, app_id, meta_tag=None):
        if app_id == self.launcher_id and not meta_tag:
            self.open_home_launcher()
            return

        # Opening a specific URL in TV Browser
        if meta_tag:
            self._send_with_retry([
                {
                    "method": "ms.channel.emit",
                    "params": {
                        "event": "ed.apps.launch",
                        "to": "host",
                        "data": {"appId": app_id, "action_type": "NATIVE_LAUNCH", "metaTag": meta_tag},
                    },
                }
            ])
            return

        # 1. If we have a verified Smart Hub numeric ID, REST 8001 reliably opens & foregrounds it
        hub_id = HUB_APP_IDS.get(app_id)
        if hub_id:
            if self._rest_post_app(hub_id, timeout=7.0):
                return

        # 2. Regional / system Tizen package IDs (Hotstar, JioCinema, SonyLIV, Browser): try SDB first if available
        if self._sdb_launch(app_id):
            return

        # 3. Final fallback: WebSocket ed.apps.launch
        self._send_with_retry([
            {
                "method": "ms.channel.emit",
                "params": {
                    "event": "ed.apps.launch",
                    "to": "host",
                    "data": {"appId": app_id, "action_type": "NATIVE_LAUNCH"},
                },
            }
        ])

    def wake_on_lan(self):
        if not self.mac:
            raise ValueError("TV MAC address unknown. Pair/connect once while the TV is on to cache its MAC.")
        clean_mac = self.mac.replace(":", "").replace("-", "").strip()
        if len(clean_mac) != 12:
            raise ValueError("Invalid TV MAC address")
        magic = b"\xff" * 6 + bytes.fromhex(clean_mac) * 16
        parts = self.host.split(".")
        bcast = ".".join(parts[:3] + ["255"]) if len(parts) == 4 else "255.255.255.255"
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
            sock.sendto(magic, ("255.255.255.255", 9))
            sock.sendto(magic, (bcast, 9))
        finally:
            sock.close()

    def is_online(self):
        info = fetch_tv_info(self.host, rest_port=self.rest_port, timeout=1.5)
        if info:
            mac = info.get("device", {}).get("wifiMac")
            if mac and mac != self.mac:
                self.mac = mac
                st = load_state()
                st["tv_ip"] = self.host
                st["tv_mac"] = mac
                save_state(st)
            return True
        return False


def build_html(tv_ip, launcher_id):
    quick_apps = [
        {"name": "Minimal Home", "id": launcher_id, "color": "#2563eb"},
        {"name": "Netflix", "id": "3201907018807", "color": "#b91c1c"},
        {"name": "Prime Video", "id": "3201910019365", "color": "#0284c7"},
        {"name": "YouTube", "id": "111299001912", "color": "#dc2626"},
        {"name": "JioHotstar", "id": "fiZNCxMH9Y.Hotstar", "color": "#1d4ed8"},
        {"name": "JioCinema", "id": "KCKrPXpbAS.JioCinema", "color": "#a21caf"},
        {"name": "SonyLIV", "id": "EUKHUxrGQA.SonyLIV", "color": "#ca8a04"},
        {"name": "Zee 5", "id": "3201810017104", "color": "#7c3aed"},
        {"name": "Spotify", "id": "3201606009684", "color": "#15803d"},
        {"name": "Apple TV", "id": "3201807016597", "color": "#475569"},
        {"name": "Internet", "id": "org.tizen.browser", "color": "#334155"},
    ]
    app_buttons_html = "\n".join(
        f'<button class="app-btn" style="border-left:4px solid {a["color"]}" onclick="launchApp(\'{a["id"]}\', \'{a["name"]}\')">{a["name"]}</button>'
        for a in quick_apps
    )

    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>TV Remote</title>
<style>
  :root {{
    --bg: #0b0d13; --card: #151924; --btn: #1f2535; --btn-hi: #2b3348;
    --border: rgba(255,255,255,0.1); --text: #f3f5f8; --muted: #8f9bb0;
    --accent: #3b82f6; --green: #16a34a; --red: #dc2626;
  }}
  * {{ box-sizing: border-box; -webkit-tap-highlight-color: transparent; }}
  body {{ margin: 0; font: 500 15px/1.35 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); padding: 12px 12px 28px; }}
  .wrap {{ max-width: 440px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }}
  .card {{ background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 12px; }}
  .top-row {{ display: flex; justify-content: space-between; align-items: center; gap: 8px; }}
  .brand {{ font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px; }}
  .dot {{ width: 9px; height: 9px; border-radius: 50%; background: #64748b; display: inline-block; }}
  .dot.on {{ background: #22c55e; }}
  .sub {{ font-size: 12px; color: var(--muted); }}
  .status {{ font-size: 12px; padding: 8px 12px; border-radius: 10px; background: #10141e; color: var(--muted); border: 1px solid var(--border); }}
  .status.ok {{ color: #6ee7b7; border-color: rgba(16,185,129,0.4); }}
  .status.err {{ color: #fca5a5; border-color: rgba(239,68,68,0.4); }}

  button {{ font: inherit; font-weight: 600; border: 1px solid var(--border); border-radius: 12px; background: var(--btn); color: var(--text); padding: 11px 10px; cursor: pointer; touch-action: manipulation; user-select: none; }}
  button:active {{ transform: scale(0.95); background: var(--btn-hi); }}
  button:disabled {{ opacity: 0.6; cursor: wait; }}
  button.primary {{ background: var(--accent); border-color: var(--accent); color: #fff; }}
  button.power {{ background: var(--red); border-color: var(--red); color: #fff; }}
  button.wake {{ background: var(--green); border-color: var(--green); color: #fff; }}
  button.home-launcher {{ background: linear-gradient(135deg, #2563eb, #1d4ed8); border-color: #3b82f6; color: #fff; font-size: 15px; }}

  .main-bar {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }}
  .home-row {{ display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 8px; margin-top: 8px; }}

  .tabs {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; background: #10141e; padding: 4px; border-radius: 12px; border: 1px solid var(--border); }}
  .tab {{ background: transparent; border: 0; padding: 8px; border-radius: 9px; color: var(--muted); font-size: 13px; }}
  .tab.active {{ background: var(--btn-hi); color: #fff; }}
  .pane {{ display: none; flex-direction: column; gap: 10px; }}
  .pane.active {{ display: flex; }}

  .remote-split {{ display: grid; grid-template-columns: 1fr 2fr 1fr; gap: 10px; align-items: center; }}
  .rocker {{ display: flex; flex-direction: column; background: #10141e; border: 1px solid var(--border); border-radius: 16px; overflow: hidden; }}
  .rocker button {{ border: 0; border-radius: 0; padding: 16px 6px; background: transparent; }}
  .rocker .lbl {{ text-align: center; font-size: 11px; color: var(--muted); padding: 4px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }}
  .dpad {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }}
  .dpad button {{ padding: 15px 0; font-size: 18px; border-radius: 14px; }}
  .dpad .ok-btn {{ background: var(--accent); border-color: var(--accent); color: #fff; font-size: 15px; border-radius: 50%; aspect-ratio: 1; display: flex; align-items: center; justify-content: center; }}
  .dpad .empty {{ visibility: hidden; }}

  .pad-toggle {{ display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 10px; background: #10141e; padding: 4px; border-radius: 10px; border: 1px solid var(--border); }}
  .pad-toggle button {{ border: 0; background: transparent; padding: 6px; font-size: 12px; color: var(--muted); border-radius: 8px; }}
  .pad-toggle button.active {{ background: var(--btn-hi); color: #fff; }}
  .touchpad {{ height: 210px; border-radius: 18px; background: linear-gradient(160deg, #1a2030, #10141f); border: 1.5px solid rgba(255,255,255,0.14); position: relative; display: flex; align-items: center; justify-content: center; touch-action: none; user-select: none; cursor: grab; overflow: hidden; }}
  .touchpad:active {{ border-color: var(--accent); }}
  .tp-guide {{ text-align: center; color: var(--muted); font-size: 13px; pointer-events: none; line-height: 1.6; }}
  .tp-flash {{ position: absolute; padding: 8px 18px; border-radius: 999px; background: rgba(59,130,246,0.9); color: #fff; font-size: 16px; font-weight: 700; opacity: 0; transition: opacity 0.18s; pointer-events: none; }}
  .tp-flash.show {{ opacity: 1; }}
  .tp-rockers {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px; }}
  .hidden {{ display: none !important; }}

  .nav-row {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px; }}
  .media-row {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }}
  .color-row {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 8px; }}
  .c-btn {{ height: 28px; padding: 0; border-radius: 8px; }}

  textarea, input[type=text] {{ width: 100%; font: inherit; font-size: 15px; padding: 11px 12px; border-radius: 12px; border: 1px solid var(--border); background: #0c0f17; color: var(--text); outline: none; }}
  textarea:focus, input[type=text]:focus {{ border-color: var(--accent); }}
  .btn-row {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }}
  .numpad {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }}
  .apps-grid {{ display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }}
  .app-btn {{ text-align: left; padding: 12px 14px; }}
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="top-row" style="margin-bottom:10px;">
      <div>
        <div class="brand"><span id="tv-dot" class="dot"></span> Samsung TV Remote</div>
        <div class="sub">TV: {tv_ip} · <span id="tv-state">Checking...</span></div>
      </div>
      <button onclick="pairTV()" style="padding:8px 12px; font-size:13px;">Pair / Connect</button>
    </div>

    <div class="main-bar">
      <button class="power" onclick="powerAction()">⏻ Power</button>
      <button onclick="sendKey('KEY_SOURCE')">Source</button>
      <button onclick="sendKey('KEY_MUTE')">🔇 Mute</button>
      <button onclick="sendKey('KEY_MENU')">⚙ TV Menu</button>
    </div>

    <div class="home-row">
      <button id="home-btn" class="home-launcher" onclick="openLauncher()">🏠 Home (Minimal Launcher)</button>
      <button onclick="sendKey('KEY_RETURN')">↩ Back</button>
      <button onclick="sendKey('KEY_HOME')">TV Hub</button>
    </div>
  </div>

  <div id="status" class="status">Ready · Hold arrows/Vol/CH to repeat.</div>

  <div class="tabs">
    <button class="tab active" onclick="showTab('remote', this)">Remote</button>
    <button class="tab" onclick="showTab('keyboard', this)">Keyboard &amp; URL</button>
    <button class="tab" onclick="showTab('apps', this)">Apps &amp; Pad</button>
  </div>

  <div id="pane-remote" class="pane active">
    <div class="card">
      <div class="pad-toggle">
        <button id="mode-dpad" class="active" onclick="setPadMode('dpad')">D-Pad</button>
        <button id="mode-touch" onclick="setPadMode('touch')">Touchpad</button>
      </div>

      <div id="dpad-view" class="remote-split">
        <div class="rocker">
          <button data-hold="KEY_VOLUP" onclick="sendKey('KEY_VOLUP')">＋</button>
          <div class="lbl">VOL</div>
          <button data-hold="KEY_VOLDOWN" onclick="sendKey('KEY_VOLDOWN')">－</button>
        </div>

        <div class="dpad">
          <div class="empty"></div>
          <button data-hold="KEY_UP" onclick="sendKey('KEY_UP')">▲</button>
          <div class="empty"></div>
          <button data-hold="KEY_LEFT" onclick="sendKey('KEY_LEFT')">◀</button>
          <button class="ok-btn" onclick="sendKey('KEY_ENTER')">OK</button>
          <button data-hold="KEY_RIGHT" onclick="sendKey('KEY_RIGHT')">▶</button>
          <div class="empty"></div>
          <button data-hold="KEY_DOWN" onclick="sendKey('KEY_DOWN')">▼</button>
          <div class="empty"></div>
        </div>

        <div class="rocker">
          <button data-hold="KEY_CHUP" onclick="sendKey('KEY_CHUP')">▲</button>
          <div class="lbl">CH</div>
          <button data-hold="KEY_CHDOWN" onclick="sendKey('KEY_CHDOWN')">▼</button>
        </div>
      </div>

      <div id="touch-view" class="hidden">
        <div id="touchpad" class="touchpad">
          <div class="tp-guide">
            <div style="font-size:15px; color:var(--text); font-weight:600; margin-bottom:4px;">Swipe anywhere to navigate</div>
            <div>Tap = OK &nbsp;·&nbsp; 2-finger tap = Back</div>
          </div>
          <div id="tp-flash" class="tp-flash"></div>
        </div>
        <div class="tp-rockers">
          <button data-hold="KEY_VOLUP" onclick="sendKey('KEY_VOLUP')">Vol ＋</button>
          <button data-hold="KEY_VOLDOWN" onclick="sendKey('KEY_VOLDOWN')">Vol －</button>
          <button data-hold="KEY_CHUP" onclick="sendKey('KEY_CHUP')">CH ▲</button>
          <button data-hold="KEY_CHDOWN" onclick="sendKey('KEY_CHDOWN')">CH ▼</button>
        </div>
      </div>

      <div class="nav-row">
        <button onclick="sendKey('KEY_RETURN')">Back</button>
        <button onclick="sendKey('KEY_EXIT')">Exit App</button>
        <button onclick="sendKey('KEY_INFO')">Info</button>
        <button onclick="sendKey('KEY_CH_LIST')">Ch List</button>
      </div>
    </div>

    <div class="card">
      <div class="media-row">
        <button onclick="sendKey('KEY_REWIND')">⏪</button>
        <button class="primary" onclick="sendKey('KEY_PLAY_PAUSE')">⏯</button>
        <button onclick="sendKey('KEY_STOP')">⏹</button>
        <button onclick="sendKey('KEY_FF')">⏩</button>
      </div>
      <div class="color-row">
        <button class="c-btn" style="background:#dc2626;" onclick="sendKey('KEY_RED')" title="Red"></button>
        <button class="c-btn" style="background:#16a34a;" onclick="sendKey('KEY_GREEN')" title="Green"></button>
        <button class="c-btn" style="background:#eab308;" onclick="sendKey('KEY_YELLOW')" title="Yellow"></button>
        <button class="c-btn" style="background:#2563eb;" onclick="sendKey('KEY_BLUE')" title="Blue"></button>
      </div>
    </div>
  </div>

  <div id="pane-keyboard" class="pane">
    <div class="card">
      <div class="sub" style="margin-bottom:6px;">Type into TV's open keyboard / search box:</div>
      <textarea id="txt" rows="2" placeholder="Type or paste URL / search text..."></textarea>
      <div class="btn-row">
        <button class="primary" onclick="sendText(false)">Type on TV</button>
        <button class="wake" onclick="sendText(true)">Type + Enter</button>
        <button onclick="clearBox()">Clear</button>
      </div>
    </div>

    <div class="card">
      <div class="sub" style="margin-bottom:6px;">Or open a website directly in TV Browser (no typing needed):</div>
      <input id="direct-url" type="text" placeholder="https://youtube.com or google.com">
      <div class="btn-row" style="grid-template-columns: 2fr 1fr;">
        <button class="primary" onclick="openUrlOnTv()">Open Website on TV</button>
        <button onclick="document.getElementById('direct-url').value=''">Clear</button>
      </div>
    </div>
  </div>

  <div id="pane-apps" class="pane">
    <div class="card">
      <div class="sub" style="margin-bottom:8px;">Quick Launch Apps</div>
      <div class="apps-grid">
        {app_buttons_html}
      </div>
    </div>

    <div class="card">
      <div class="sub" style="margin-bottom:8px;">Number Pad &amp; Tools</div>
      <div class="numpad">
        <button onclick="sendKey('KEY_1')">1</button>
        <button onclick="sendKey('KEY_2')">2</button>
        <button onclick="sendKey('KEY_3')">3</button>
        <button onclick="sendKey('KEY_4')">4</button>
        <button onclick="sendKey('KEY_5')">5</button>
        <button onclick="sendKey('KEY_6')">6</button>
        <button onclick="sendKey('KEY_7')">7</button>
        <button onclick="sendKey('KEY_8')">8</button>
        <button onclick="sendKey('KEY_9')">9</button>
        <button onclick="sendKey('KEY_PRECH')">Prev Ch</button>
        <button onclick="sendKey('KEY_0')">0</button>
        <button onclick="sendKey('KEY_SLEEP')">Sleep</button>
      </div>
    </div>
  </div>
</div>

<script>
const statusEl = document.getElementById('status');
const txtEl = document.getElementById('txt');
const urlEl = document.getElementById('direct-url');
const dotEl = document.getElementById('tv-dot');
const stateEl = document.getElementById('tv-state');
let busyLaunch = false;

function setStatus(msg, cls) {{
  statusEl.textContent = msg;
  statusEl.className = 'status ' + (cls || '');
}}

function showTab(name, btn) {{
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.pane').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('pane-' + name).classList.add('active');
}}

async function api(path, body, timeoutMs = 4500) {{
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {{
    const res = await fetch(path, {{
      method: 'POST',
      headers: {{ 'Content-Type': 'application/json' }},
      body: JSON.stringify(body || {{}}),
      signal: ctrl.signal
    }});
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Request failed');
    return data;
  }} catch (e) {{
    const msg = e.name === 'AbortError' ? 'TV took too long to respond' : e.message;
    setStatus(msg, 'err');
    throw e;
  }} finally {{
    clearTimeout(timer);
  }}
}}

async function refreshStatus() {{
  if (document.hidden) return;
  try {{
    const r = await fetch('/api/status');
    const d = await r.json();
    dotEl.className = d.online ? 'dot on' : 'dot';
    stateEl.textContent = d.online ? 'Online' : 'Standby / Off';
  }} catch (e) {{
    dotEl.className = 'dot';
    stateEl.textContent = 'Server unreachable';
  }}
}}

async function pairTV() {{
  setStatus('Connecting... if asked on TV, select Allow.', '');
  await api('/api/connect', {{}}, 42000);
  setStatus('Connected & paired with TV!', 'ok');
  refreshStatus();
}}

async function openLauncher() {{
  if (busyLaunch) return;
  busyLaunch = true;
  const btn = document.getElementById('home-btn');
  btn.disabled = true;
  setStatus('Opening Minimal Home...', '');
  try {{
    await api('/api/home', {{}}, 15000);
    setStatus('Minimal Home opened!', 'ok');
  }} finally {{
    busyLaunch = false;
    btn.disabled = false;
  }}
}}

async function powerAction() {{
  const data = await api('/api/power', {{}}, 5000);
  setStatus(data.message || 'Power command sent', 'ok');
  setTimeout(refreshStatus, 1500);
}}

async function launchApp(appId, name) {{
  if (busyLaunch) return;
  busyLaunch = true;
  setStatus('Opening ' + name + '...', '');
  try {{
    await api('/api/launch', {{ appId }}, 15000);
    setStatus('Opened ' + name, 'ok');
  }} finally {{
    busyLaunch = false;
  }}
}}

async function openUrlOnTv() {{
  let url = urlEl.value.trim();
  if (!url) {{ setStatus('Enter a website URL first.', 'err'); return; }}
  if (!/^[a-z]+:\\/\\//i.test(url)) url = 'https://' + url;
  setStatus('Opening ' + url + ' on TV...', '');
  await api('/api/open_url', {{ url }}, 8000);
  setStatus('Launched browser to ' + url, 'ok');
}}

async function sendText(submit) {{
  const text = txtEl.value.trim();
  if (!text) {{ setStatus('Type or paste something first.', 'err'); return; }}
  setStatus('Sending text to TV...', '');
  await api('/api/text', {{ text, submit }}, 6000);
  setStatus(submit ? 'Sent & pressed Enter!' : 'Typed onto TV!', 'ok');
}}

async function sendKey(key) {{
  try {{
    await api('/api/key', {{ key }}, 4000);
    setStatus('Sent ' + key.replace('KEY_', ''), 'ok');
  }} catch (e) {{}}
}}

function clearBox() {{
  txtEl.value = '';
  txtEl.focus();
}}

function setPadMode(mode) {{
  const isTouch = mode === 'touch';
  document.getElementById('mode-dpad').classList.toggle('active', !isTouch);
  document.getElementById('mode-touch').classList.toggle('active', isTouch);
  document.getElementById('dpad-view').classList.toggle('hidden', isTouch);
  document.getElementById('touch-view').classList.toggle('hidden', !isTouch);
  try {{ localStorage.setItem('tv_pad_mode', mode); }} catch (e) {{}}
}}
try {{
  if (localStorage.getItem('tv_pad_mode') === 'touch') setPadMode('touch');
}} catch (e) {{}}

/* Touchpad swipe-to-navigate + tap-to-OK */
(function initTouchpad() {{
  const pad = document.getElementById('touchpad');
  const flashEl = document.getElementById('tp-flash');
  let active = false, lastX = 0, lastY = 0, moved = false, twoFinger = false, flashTimer = null;
  const STEP = 34;

  function showFlash(txt) {{
    flashEl.textContent = txt;
    flashEl.classList.add('show');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => flashEl.classList.remove('show'), 260);
  }}

  function handleMove(x, y) {{
    if (!active || twoFinger) return;
    const dx = x - lastX;
    const dy = y - lastY;
    if (Math.abs(dx) < STEP && Math.abs(dy) < STEP) return;
    moved = true;
    lastX = x;
    lastY = y;
    if (Math.abs(dx) >= Math.abs(dy)) {{
      if (dx > 0) {{ sendKey('KEY_RIGHT'); showFlash('▶'); }}
      else {{ sendKey('KEY_LEFT'); showFlash('◀'); }}
    }} else {{
      if (dy > 0) {{ sendKey('KEY_DOWN'); showFlash('▼'); }}
      else {{ sendKey('KEY_UP'); showFlash('▲'); }}
    }}
  }}

  pad.addEventListener('touchstart', (e) => {{
    e.preventDefault();
    active = true;
    moved = false;
    twoFinger = e.touches.length >= 2;
    lastX = e.touches[0].clientX;
    lastY = e.touches[0].clientY;
  }}, {{ passive: false }});

  pad.addEventListener('touchmove', (e) => {{
    e.preventDefault();
    if (e.touches.length) handleMove(e.touches[0].clientX, e.touches[0].clientY);
  }}, {{ passive: false }});

  pad.addEventListener('touchend', (e) => {{
    e.preventDefault();
    if (!active) return;
    active = false;
    if (!moved) {{
      if (twoFinger) {{ sendKey('KEY_RETURN'); showFlash('Back'); }}
      else {{ sendKey('KEY_ENTER'); showFlash('OK'); }}
    }}
  }}, {{ passive: false }});

  pad.addEventListener('mousedown', (e) => {{
    active = true;
    moved = false;
    twoFinger = false;
    lastX = e.clientX;
    lastY = e.clientY;
  }});
  window.addEventListener('mousemove', (e) => handleMove(e.clientX, e.clientY));
  window.addEventListener('mouseup', () => {{
    if (!active) return;
    active = false;
    if (!moved) {{ sendKey('KEY_ENTER'); showFlash('OK'); }}
  }});
}})();

/* Hold-to-repeat on D-pad, Volume, and Channel buttons */
document.querySelectorAll('button[data-hold]').forEach((btn) => {{
  let holdTimer = null, repeatTimer = null, didRepeat = false;
  const key = btn.getAttribute('data-hold');
  const start = () => {{
    didRepeat = false;
    holdTimer = setTimeout(() => {{
      didRepeat = true;
      repeatTimer = setInterval(() => sendKey(key), 180);
    }}, 380);
  }};
  const stop = (e) => {{
    clearTimeout(holdTimer);
    clearInterval(repeatTimer);
    if (didRepeat && e && e.cancelable) e.preventDefault();
  }};
  btn.addEventListener('touchstart', start, {{ passive: true }});
  btn.addEventListener('touchend', stop);
  btn.addEventListener('touchcancel', stop);
  btn.addEventListener('mousedown', start);
  btn.addEventListener('mouseup', stop);
  btn.addEventListener('mouseleave', stop);
}});

txtEl.addEventListener('keydown', (e) => {{
  if (e.key === 'Enter' && !e.shiftKey) {{
    e.preventDefault();
    sendText(false);
  }}
}});

document.addEventListener('keydown', (e) => {{
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'TEXTAREA' || tag === 'INPUT') return;
  const map = {{
    ArrowUp: 'KEY_UP', ArrowDown: 'KEY_DOWN', ArrowLeft: 'KEY_LEFT', ArrowRight: 'KEY_RIGHT',
    Enter: 'KEY_ENTER', Backspace: 'KEY_RETURN', Escape: 'KEY_RETURN',
    ' ': 'KEY_PLAY_PAUSE', '=': 'KEY_VOLUP', '+': 'KEY_VOLUP', '-': 'KEY_VOLDOWN',
    m: 'KEY_MUTE', M: 'KEY_MUTE'
  }};
  if (e.key === 'h' || e.key === 'H') {{ e.preventDefault(); openLauncher(); return; }}
  if (map[e.key]) {{ e.preventDefault(); sendKey(map[e.key]); }}
}});

refreshStatus();
setInterval(refreshStatus, 8000);
</script>
</body>
</html>
"""


def make_handler(tv_client, html_page):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass

        def _send_json(self, code, obj):
            body = json.dumps(obj).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path == "/" or self.path.startswith("/?"):
                body = html_page.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            elif self.path == "/api/status":
                self._send_json(200, {
                    "ok": True,
                    "online": tv_client.is_online(),
                    "tv": tv_client.host,
                    "launcher": tv_client.launcher_id,
                    "has_token": bool(tv_client._load_token()),
                    "connected": tv_client.ws is not None,
                    "app_name": tv_client.app_name,
                    "last_error": tv_client.last_error,
                })
            else:
                self.send_error(404)

        def do_POST(self):
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length else b"{}"
            try:
                data = json.loads(raw.decode("utf-8"))
            except Exception:
                self._send_json(400, {"ok": False, "error": "Invalid JSON"})
                return

            try:
                if self.path == "/api/connect":
                    info = tv_client.ensure_connected(wait_for_pair=True)
                    self._send_json(200, {"ok": True, **info})
                elif self.path == "/api/home":
                    tv_client.open_home_launcher()
                    self._send_json(200, {"ok": True})
                elif self.path == "/api/power":
                    if tv_client.is_online():
                        tv_client.send_key("KEY_POWER")
                        self._send_json(200, {"ok": True, "message": "Sent Power Off / Toggle"})
                    else:
                        tv_client.wake_on_lan()
                        self._send_json(200, {"ok": True, "message": "Sent Wake-on-LAN packet to TV"})
                elif self.path == "/api/launch":
                    app_id = str(data.get("appId", "")).strip()
                    if not app_id:
                        self._send_json(400, {"ok": False, "error": "Missing appId"})
                        return
                    tv_client.launch_app(app_id)
                    self._send_json(200, {"ok": True})
                elif self.path == "/api/open_url":
                    url = str(data.get("url", "")).strip()
                    if not url:
                        self._send_json(400, {"ok": False, "error": "Missing url"})
                        return
                    tv_client.launch_app("org.tizen.browser", meta_tag=url)
                    self._send_json(200, {"ok": True})
                elif self.path == "/api/text":
                    text = str(data.get("text", ""))
                    if not text:
                        self._send_json(400, {"ok": False, "error": "Empty text"})
                        return
                    tv_client.send_text(text, finish=True)
                    if data.get("submit"):
                        time.sleep(0.15)
                        tv_client.send_key("KEY_ENTER")
                    self._send_json(200, {"ok": True})
                elif self.path == "/api/key":
                    key = str(data.get("key", ""))
                    if not key.startswith("KEY_"):
                        self._send_json(400, {"ok": False, "error": "Invalid key"})
                        return
                    tv_client.send_key(key)
                    self._send_json(200, {"ok": True})
                else:
                    self._send_json(404, {"ok": False, "error": "Not found"})
            except Exception as e:
                self._send_json(500, {"ok": False, "error": str(e)})

    return Handler


def main():
    parser = argparse.ArgumentParser(description="Samsung Tizen TV Primary Web Remote & Keyboard")
    parser.add_argument("--tv", default=os.environ.get("SAMSUNG_TV_IP", ""), help="Samsung TV IP address (auto-discovers if omitted)")
    parser.add_argument("--mac", default=os.environ.get("SAMSUNG_TV_MAC", ""), help="Samsung TV Wi-Fi/LAN MAC for Wake-on-LAN")
    parser.add_argument("--port", type=int, default=int(os.environ.get("LISTEN_PORT", "8888")), help="Web remote listen port (default: 8888)")
    parser.add_argument("--launcher", default=os.environ.get("LAUNCHER_APP_ID", "mH0m3L4unC.MinimalHome"), help="App ID opened by the Home button")
    parser.add_argument("--name", default=os.environ.get("REMOTE_APP_NAME", APP_NAME), help="Client name shown in TV pairing popup")
    args = parser.parse_args()

    state = load_state()
    tv_ip = args.tv or state.get("tv_ip", "")
    tv_mac = args.mac or state.get("tv_mac", "")

    if not tv_ip:
        print("Scanning local network for Samsung Tizen TV...", flush=True)
        dev = discover_samsung_tv()
        if dev:
            tv_ip = dev.get("ip", "")
            tv_mac = tv_mac or dev.get("wifiMac", "")
            print(f"Found {dev.get('name', 'Samsung TV')} at {tv_ip}", flush=True)
        else:
            raise SystemExit("Could not find a Samsung TV automatically. Pass --tv <TV_IP>.")

    if tv_ip and not tv_mac:
        info = fetch_tv_info(tv_ip)
        if info:
            tv_mac = info.get("device", {}).get("wifiMac", "")

    state.update({"tv_ip": tv_ip, "tv_mac": tv_mac})
    save_state(state)

    tv_client = SamsungTVClient(tv_ip, 8002, 8001, tv_mac, args.launcher, app_name=args.name)
    html_page = build_html(tv_ip, args.launcher)
    local_ip = get_local_ip()

    ThreadingHTTPServer.allow_reuse_address = True
    httpd = ThreadingHTTPServer(("0.0.0.0", args.port), make_handler(tv_client, html_page))
    print(f"Primary TV Remote running on:", flush=True)
    print(f"  Phone (same Wi-Fi): http://{local_ip}:{args.port}", flush=True)
    print(f"  This computer:      http://localhost:{args.port}", flush=True)
    print(f"  Target TV:          {tv_ip} (Home -> {args.launcher})", flush=True)
    print(f"  Client name:        {args.name}", flush=True)
    print(f"  Token/state file:   {TOKEN_PATH}", flush=True)
    httpd.serve_forever()


if __name__ == "__main__":
    main()
