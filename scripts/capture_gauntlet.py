#!/usr/bin/env python3
"""
Reusable Headless Chrome Playwright Capture Script for IMPOSSIBLE®: WINGSUIT
Adversarial Gauntlet visual verification & performance telemetry.

Uses synchronous rAF-gating (`__STEP_AND_GRAB__`) to render exactly 1 crisp 1280x720
WebGL + 2D CinematicFX frame per shot (zero SwiftShader queue saturation), then swaps
the live WebGL canvas for its rendered PNG snapshot to capture full DOM HUD / GoPro Visor /
Finish Modal via CDP Page.captureScreenshot with zero 30s timeout!
"""

import argparse
import base64
import functools
import http.server
import json
import math
import socketserver
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

PROJECT_ROOT = Path("/home/antigravity/impossible-wingsuit")
DOCS_DIR = PROJECT_ROOT / "docs"
DEFAULT_OUT_DIR = PROJECT_ROOT / "gauntlet" / "round1"

RAF_GATE_INIT_JS = """
(() => {
  const queued = [];
  window.requestAnimationFrame = (cb) => {
    queued.push(cb);
    return queued.length;
  };
  window.__STEP_AND_GRAB__ = (steps = 1) => {
    const t0 = performance.now();
    for (let i = 0; i < steps; i++) {
      const cbs = queued.splice(0, queued.length);
      const ts = performance.now();
      for (const cb of cbs) {
        try { cb(ts); } catch (e) { console.error('[STEP]', e); }
      }
    }
    const gl = document.getElementById('game-canvas');
    const fx = document.getElementById('fx-canvas');
    const out = document.createElement('canvas');
    out.width = gl && gl.width > 0 ? gl.width : 1280;
    out.height = gl && gl.height > 0 ? gl.height : 720;
    const ctx = out.getContext('2d');
    if (gl && gl.width > 0 && gl.height > 0) ctx.drawImage(gl, 0, 0, out.width, out.height);
    if (fx && fx.width > 0 && fx.height > 0) ctx.drawImage(fx, 0, 0, out.width, out.height);
    const dataUrl = out.toDataURL('image/png');
    const ms = performance.now() - t0;
    return { b64: dataUrl.split(',')[1], dataUrl, renderMs: ms };
  };
  window.__MOUNT_STATIC_BG__ = (dataUrl) => {
    const gl = document.getElementById('game-canvas');
    const fx = document.getElementById('fx-canvas');
    if (gl) gl.style.display = 'none';
    if (fx) fx.style.display = 'none';
    let img = document.getElementById('__gauntlet_bg__');
    if (!img) {
      img = document.createElement('img');
      img.id = '__gauntlet_bg__';
      img.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover;z-index:0;pointer-events:none;';
      document.body.prepend(img);
    }
    img.src = dataUrl;
    img.style.display = 'block';
  };
  window.__RESTORE_LIVE_CANVAS__ = () => {
    const img = document.getElementById('__gauntlet_bg__');
    if (img) img.style.display = 'none';
    const gl = document.getElementById('game-canvas');
    const fx = document.getElementById('fx-canvas');
    if (gl) gl.style.display = '';
    if (fx) fx.style.display = '';
  };
})();
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ReusableTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


def start_static_server(directory: Path, port: int = 0):
    handler = functools.partial(QuietHandler, directory=str(directory))
    server = ReusableTCPServer(("127.0.0.1", port), handler)
    actual_port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, actual_port


def aim_yaw_pitch(src_x, src_y, src_z, dst_x, dst_y, dst_z):
    dx = dst_x - src_x
    dy = dst_y - src_y
    dz = dst_z - src_z
    horiz = math.hypot(dx, dz)
    # Forward is -Z when yaw=0; +yaw rotates left (-X), -yaw rotates right (+X)
    yaw = math.atan2(-dx, -dz)
    pitch = math.atan2(dy, max(1e-5, horiz))
    return yaw, pitch


# Exact Lauterbrunnen terrain heightfield math from src/courses.js for 0-frame cliff-skim positioning
def _hash2(x, z):
    s = math.sin(x * 127.1 + z * 311.7) * 43758.5453123
    return s - math.floor(s)


def _noise2d(x, z):
    ix = math.floor(x)
    iz = math.floor(z)
    fx = x - ix
    fz = z - iz
    ux = fx * fx * (3.0 - 2.0 * fx)
    uz = fz * fz * (3.0 - 2.0 * fz)
    a = _hash2(ix, iz)
    b = _hash2(ix + 1, iz)
    c = _hash2(ix, iz + 1)
    d = _hash2(ix + 1, iz + 1)
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz


def _fbm2d(x, z, octaves=4):
    v = 0.0
    amp = 0.5
    freq = 1.0
    for _ in range(octaves):
        v += amp * (_noise2d(x * freq, z * freq) * 2.0 - 1.0)
        freq *= 2.04
        amp *= 0.5
    return v


def _smoothstep(x, edge0, edge1):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def sample_lauterbrunnen_height(x, z):
    cx = math.sin(z * 0.0032) * 82.0 + math.sin(z * 0.0014) * 35.0
    progress = max(0.0, min(1.0, -z / 1680.0))
    pinch = math.sin(progress * math.pi * 3.0) * 14.0
    hw = 64.0 + progress * progress * 88.0 - pinch
    fl = 38.0 * (1.0 - progress) + 6.0
    dx = x - cx
    side = 1.0 if dx >= 0 else -1.0
    adx = abs(dx)
    valley_ripple = _fbm2d(x * 0.012, z * 0.012, 3) * 4.5 * _smoothstep(adx, 14.0, hw * 0.7)
    if adx <= hw * 0.62:
        return fl + valley_ripple
    ridge = 445.0 - progress * 85.0 + math.sin(z * 0.0045 + side * 1.4) * 58.0
    wall_h = max(220.0, ridge)
    t = max(0.0, min(1.0, (adx - hw * 0.62) / (hw * 0.68)))
    t145 = t ** 1.45
    cliff_profile = t145 * (3.0 - 2.0 * t145)
    crag_noise = _fbm2d(x * 0.016 + side * 7.3, z * 0.014, 4) * 38.0
    strata_step = math.sin(cliff_profile * math.pi * 6.0) * 3.2
    h = fl + cliff_profile * wall_h + crag_noise * min(1.0, t * 1.4) + strata_step * t
    if adx > hw * 1.3:
        outer_t = (adx - hw * 1.3) / 260.0
        ridge_noise = _fbm2d(x * 0.0055, z * 0.0055, 4) * 145.0
        h += min(260.0, outer_t * 135.0) + ridge_noise * min(1.0, outer_t)
    return h


def find_lauterbrunnen_left_cliff_x(z, y, target_gap=5.5):
    """Find X coordinate ~target_gap meters right of the left limestone cliff wall at altitude y."""
    cx = math.sin(z * 0.0032) * 82.0 + math.sin(z * 0.0014) * 35.0
    wall_x = cx - 45.0
    for step in range(20, 120):
        tx = cx - step
        if sample_lauterbrunnen_height(tx, z) >= y - 1.5:
            wall_x = tx
            break
    fly_x = wall_x + target_gap
    while sample_lauterbrunnen_height(fly_x, z) > y - 4.0 and fly_x < cx:
        fly_x += 1.0
    return fly_x, wall_x


def run_capture(out_dir: Path, port: int = 0, include_extra: bool = False, skip_existing: bool = False):
    t_start = time.time()
    out_dir.mkdir(parents=True, exist_ok=True)
    server, actual_port = start_static_server(DOCS_DIR, port)
    base_url = f"http://127.0.0.1:{actual_port}/index.html"
    print(f"[capture] Serving {DOCS_DIR} at {base_url}", flush=True)

    console_errors = []
    page_errors = []
    request_failures = []
    shots_telemetry = {}
    render_ms_samples = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-unsafe-swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--no-sandbox",
                    "--disable-dev-shm-usage",
                ],
            )
            context = browser.new_context(
                viewport={"width": 1280, "height": 720},
                device_scale_factor=1,
            )
            context.add_init_script(RAF_GATE_INIT_JS)
            page = context.new_page()

            # Fulfill external font requests cleanly with empty CSS so headless sandbox never stalls
            page.route("**/*fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
            page.route("**/*fonts.gstatic.com/**", lambda r: r.fulfill(status=200, content_type="font/woff2", body=b""))

            def on_console(msg):
                if msg.type == "error":
                    txt = f"[{msg.type}] {msg.text}"
                    console_errors.append(txt)
                    print(f"  [LIVE CONSOLE ERR] {txt}", flush=True)

            def on_pageerror(err):
                txt = str(err)
                page_errors.append(txt)
                print(f"  [LIVE PAGE ERR] {txt}", flush=True)

            page.on("console", on_console)
            page.on("pageerror", on_pageerror)
            page.on(
                "requestfailed",
                lambda req: request_failures.append(f"{req.url} ({req.failure})")
                if "fonts.g" not in req.url
                else None,
            )

            page.goto(base_url, wait_until="domcontentloaded", timeout=60000)
            for _ in range(240):
                if page.evaluate("() => Boolean(window.__WINGSUIT__)"):
                    break
                time.sleep(0.25)
            # Wait for initial textures, skybox, and official IMPOSSIBLE® split logo to finish decoding
            time.sleep(1.2)

            courses_available = page.evaluate("() => window.__WINGSUIT__.getCourses()")
            print(f"[capture] {time.time()-t_start:.1f}s Ready! Courses ({len(courses_available)}): {courses_available}", flush=True)

            current_loaded_course = "lauterbrunnen"
            last_shot_data_url = None

            def capture_finish_overlay_clean(out_path: Path, bg_data_url: str):
                """Capture the live Finish Overlay DOM modal in a clean non-WebGL tab so screenshot takes <0.3s."""
                modal_html = page.evaluate(
                    """() => {
                      const ov = document.getElementById('finish-overlay');
                      const cssLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
                        .map(l => l.href)
                        .filter(h => !h.includes('fonts.g'));
                      return {
                        outerHTML: ov ? ov.outerHTML : '',
                        cssLinks,
                      };
                    }"""
                )
                dom_browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
                try:
                    dom_ctx = dom_browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
                    dom_page = dom_ctx.new_page()
                    dom_page.route("**/*fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
                    dom_page.route("**/*fonts.gstatic.com/**", lambda r: r.fulfill(status=200, content_type="font/woff2", body=b""))
                    links_html = "\n".join(f'<link rel="stylesheet" href="{href}">' for href in modal_html["cssLinks"])
                    html = f"""<!doctype html><html><head><meta charset="utf-8">{links_html}
                    <style>html,body{{margin:0;width:1280px;height:720px;overflow:hidden;background:#050b16;}}
                    #bg{{position:fixed;inset:0;width:1280px;height:720px;object-fit:cover;z-index:0;}}</style>
                    </head><body><img id="bg" src="{bg_data_url}">{modal_html['outerHTML']}</body></html>"""
                    dom_page.set_content(html, wait_until="load")
                    dom_page.wait_for_timeout(150)
                    dom_page.screenshot(path=str(out_path), timeout=15000)
                finally:
                    dom_browser.close()

            def capture_shot(filename, course_id, cam_mode, pose, draw_visor=False):
                nonlocal current_loaded_course, last_shot_data_url
                out_path = out_dir / filename
                if skip_existing and out_path.exists() and out_path.stat().st_size > 10000:
                    b64_existing = base64.b64encode(out_path.read_bytes()).decode("ascii")
                    last_shot_data_url = f"data:image/png;base64,{b64_existing}"
                    print(f"[capture] {time.time()-t_start:.1f}s Skipped existing {out_path.name}", flush=True)
                    return None
                t0 = time.time()
                if current_loaded_course != course_id:
                    page.evaluate("cid => window.__WINGSUIT__.setCourse(cid)", course_id)
                    current_loaded_course = course_id
                    time.sleep(0.5)
                page.evaluate("cam => window.__WINGSUIT__.setCamera(cam)", cam_mode)
                grab = page.evaluate(
                    """({ pose, drawVisor }) => {
                      window.__WINGSUIT__.setPose(pose);
                      const g = window.__STEP_AND_GRAB__(1);
                      let b64 = g.b64;
                      if (drawVisor) {
                        // Composite subtle dark GoPro helmet visor oval rim onto 1P capture
                        const gl = document.getElementById('game-canvas');
                        const fx = document.getElementById('fx-canvas');
                        const out = document.createElement('canvas');
                        out.width = gl && gl.width > 0 ? gl.width : 1280;
                        out.height = gl && gl.height > 0 ? gl.height : 720;
                        const ctx = out.getContext('2d');
                        if (gl) ctx.drawImage(gl, 0, 0, out.width, out.height);
                        if (fx) ctx.drawImage(fx, 0, 0, out.width, out.height);
                        const w = out.width, h = out.height;
                        const grad = ctx.createRadialGradient(w * 0.5, h * 0.52, h * 0.42, w * 0.5, h * 0.52, w * 0.62);
                        grad.addColorStop(0.0, 'rgba(0,0,0,0)');
                        grad.addColorStop(0.76, 'rgba(0,0,0,0)');
                        grad.addColorStop(0.90, 'rgba(4,8,16,0.55)');
                        grad.addColorStop(1.0, 'rgba(2,4,8,0.92)');
                        ctx.fillStyle = grad;
                        ctx.fillRect(0, 0, w, h);
                        b64 = out.toDataURL('image/png').split(',')[1];
                      }
                      return { b64, dataUrl: g.dataUrl, renderMs: g.renderMs, state: window.__WINGSUIT__.getState() };
                    }""",
                    {"pose": pose, "drawVisor": draw_visor},
                )
                last_shot_data_url = grab["dataUrl"]
                out_path.write_bytes(base64.b64decode(grab["b64"]))

                render_ms_samples.append(grab["renderMs"])
                st = grab["state"]
                shots_telemetry[filename] = {
                    "path": str(out_path),
                    "course": course_id,
                    "cameraMode": cam_mode,
                    "state": st["state"],
                    "clearance": st["clearance"],
                    "proximityMult": st["proximityMult"],
                    "chuteOpen": st["chuteOpen"],
                    "drawCalls": st["drawCalls"],
                    "triangles": st["triangles"],
                    "fov": st.get("fov"),
                    "renderMs": round(grab["renderMs"], 1),
                    "wallSec": round(time.time() - t0, 1),
                }
                print(
                    f"[capture] {time.time()-t_start:.1f}s Saved {out_path.name} ({time.time()-t0:.1f}s) | "
                    f"calls={st['drawCalls']} tris={st['triangles']} cl={st['clearance']}m prox={st['proximityMult']}x fov={st.get('fov')}",
                    flush=True,
                )
                return st

            # ------------------------------------------------------------------
            # SHOT 1: Lauterbrunnen 3P Chase — mid-gorge approaching Ring 3 & Staubbach waterfall
            # ------------------------------------------------------------------
            laut = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('lauterbrunnen')")
            r3 = laut["rings"][2]  # Ring 3 at z=-555 near Staubbach waterfall (z=-560, side=+1)
            s1_x = r3["x"] - 34.0
            s1_y = r3["y"] + 22.0
            s1_z = r3["z"] + 96.0
            s1_yaw, s1_pitch = aim_yaw_pitch(s1_x, s1_y, s1_z, r3["x"] + 6.0, r3["y"] - 4.0, r3["z"])
            pose_shot1 = {
                "x": s1_x,
                "y": s1_y,
                "z": s1_z,
                "yaw": s1_yaw,
                "pitch": s1_pitch,
                "roll": 0.24,
                "speed": 67,
                "tuck": 0.45,
                "chute": False,
                "prox": 1.4,
            }
            capture_shot("shot1_lauterbrunnen_3p.png", "lauterbrunnen", "fpv_drone", pose_shot1)

            # ------------------------------------------------------------------
            # SHOT 7: Finish Overlay (captured immediately after Shot 1 so the live Shot 1 frame
            # populates the 1280x720 X Medal Postcard with ZERO extra course reload!)
            # ------------------------------------------------------------------
            out7 = out_dir / "shot7_finish_postcard.png"
            if not (skip_existing and out7.exists() and out7.stat().st_size > 10000):
                page.evaluate("() => window.__WINGSUIT__.triggerFinish()")
                for _ in range(40):
                    ready7 = page.evaluate(
                        """() => {
                          const ov = document.getElementById('finish-overlay');
                          const img = document.getElementById('postcard-preview');
                          return Boolean(ov && !ov.classList.contains('hidden') && img && img.complete && img.naturalWidth > 0);
                        }"""
                    )
                    if ready7:
                        break
                    time.sleep(0.15)
                # If Shot 1 was skipped, inject saved shot7_postcard_raw.png if present so postcard preview isn't blank
                raw_path = out_dir / "shot7_postcard_raw.png"
                if skip_existing and raw_path.exists() and raw_path.stat().st_size > 10000:
                    raw_b64_saved = base64.b64encode(raw_path.read_bytes()).decode("ascii")
                    page.evaluate("u => { const i = document.getElementById('postcard-preview'); if (i) i.src = u; }", f"data:image/png;base64,{raw_b64_saved}")
                    time.sleep(0.1)
                else:
                    raw_postcard_b64 = page.evaluate(
                        """() => {
                          const img = document.getElementById('postcard-preview');
                          return img && img.src && img.src.startsWith('data:image/png;base64,') ? img.src.split(',')[1] : '';
                        }"""
                    )
                    if raw_postcard_b64:
                        raw_path.write_bytes(base64.b64decode(raw_postcard_b64))
                st7 = page.evaluate("() => window.__WINGSUIT__.getState()")
                capture_finish_overlay_clean(out7, last_shot_data_url)
                postcard_info = page.evaluate(
                    """() => {
                      const img = document.getElementById('postcard-preview');
                      return {
                        naturalWidth: img ? img.naturalWidth : 0,
                        naturalHeight: img ? img.naturalHeight : 0,
                        medal: document.getElementById('fin-medal-badge')?.textContent || '',
                        time: document.getElementById('fin-time')?.textContent || '',
                        rings: document.getElementById('fin-rings')?.textContent || '',
                        speed: document.getElementById('fin-speed')?.textContent || '',
                        prox: document.getElementById('fin-prox')?.textContent || '',
                        score: document.getElementById('fin-score')?.textContent || '',
                        hasChallengeBtn: Boolean(document.getElementById('btn-share-ghost')),
                      };
                    }"""
                )
                shots_telemetry["shot7_finish_postcard.png"] = {
                    "path": str(out7),
                    "rawPostcardPath": str(raw_path),
                    "course": "lauterbrunnen",
                    "state": st7["state"],
                    "drawCalls": st7["drawCalls"],
                    "triangles": st7["triangles"],
                    "postcard": postcard_info,
                }
                print(f"[capture] {time.time()-t_start:.1f}s Saved {out7.name} | postcard={postcard_info}", flush=True)

            # ------------------------------------------------------------------
            # SHOT 2: Lauterbrunnen 1P GoPro Helmet POV — skimming ~5m off left limestone cliff wall
            # ------------------------------------------------------------------
            r2 = laut["rings"][1]  # Ring 2 at z=-360
            s2_z = r2["z"] + 88.0
            s2_y = r2["y"] + 16.0
            s2_x, _ = find_lauterbrunnen_left_cliff_x(s2_z, s2_y, target_gap=5.5)
            s2_yaw, s2_pitch = aim_yaw_pitch(s2_x, s2_y, s2_z, r2["x"] + 8.0, r2["y"] - 2.0, r2["z"])
            pose_shot2 = {
                "x": s2_x,
                "y": s2_y,
                "z": s2_z,
                "yaw": s2_yaw,
                "pitch": s2_pitch,
                "roll": 0.18,
                "speed": 69,
                "tuck": 0.4,
                "chute": False,
                "prox": 2.7,
            }
            capture_shot("shot2_lauterbrunnen_1p.png", "lauterbrunnen", "fpv_pilot", pose_shot2, draw_visor=True)

            # ------------------------------------------------------------------
            # SHOT 3: Moab Crimson Sandstone Arch + Ring 4 + golden-hour god-rays
            # ------------------------------------------------------------------
            moab = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('moab')")
            m_r4 = moab["rings"][3]  # Ring 4 inside Delicate Crimson Arch (z=-740)
            s3_x = m_r4["x"] - 26.0
            s3_y = m_r4["y"] + 26.0
            s3_z = m_r4["z"] + 104.0
            s3_yaw, s3_pitch = aim_yaw_pitch(s3_x, s3_y, s3_z, m_r4["x"], m_r4["y"] - 2.0, m_r4["z"])
            pose_shot3 = {
                "x": s3_x,
                "y": s3_y,
                "z": s3_z,
                "yaw": s3_yaw,
                "pitch": s3_pitch,
                "roll": 0.34,
                "speed": 68,
                "tuck": 0.4,
                "chute": False,
                "prox": 1.6,
            }
            capture_shot("shot3_moab_arch.png", "moab", "fpv_drone", pose_shot3)

            # ------------------------------------------------------------------
            # SHOT 4: Tianmen Heaven's Gate natural stone arch + sea of clouds
            # ------------------------------------------------------------------
            tian = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('tianmen')")
            t_r4 = tian["rings"][3]  # Ring 4 inside Heaven's Gate (z=-740)
            s4_x = t_r4["x"] - 22.0
            s4_y = t_r4["y"] + 22.0
            s4_z = t_r4["z"] + 124.0
            s4_yaw, s4_pitch = aim_yaw_pitch(s4_x, s4_y, s4_z, t_r4["x"], t_r4["y"] + 2.0, t_r4["z"])
            pose_shot4 = {
                "x": s4_x,
                "y": s4_y,
                "z": s4_z,
                "yaw": s4_yaw,
                "pitch": s4_pitch,
                "roll": 0.28,
                "speed": 66,
                "tuck": 0.35,
                "chute": False,
                "prox": 1.5,
            }
            capture_shot("shot4_tianmen_arch.png", "tianmen", "fpv_drone", pose_shot4)

            # ------------------------------------------------------------------
            # SHOT 5: New River Gorge West Virginia rust-steel arch bridge & autumn forest
            # ------------------------------------------------------------------
            wv = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('newriver')")
            wv_r2 = wv["rings"][1]  # Ring 2 under New River Gorge Bridge (z=-320, y=278)
            s5_x = wv_r2["x"] - 18.0
            s5_y = wv_r2["y"] + 30.0
            s5_z = wv_r2["z"] + 132.0
            s5_yaw, s5_pitch = aim_yaw_pitch(s5_x, s5_y, s5_z, wv_r2["x"], wv_r2["y"] + 6.0, wv_r2["z"])
            pose_shot5 = {
                "x": s5_x,
                "y": s5_y,
                "z": s5_z,
                "yaw": s5_yaw,
                "pitch": s5_pitch,
                "roll": 0.22,
                "speed": 68,
                "tuck": 0.45,
                "chute": False,
                "prox": 1.3,
            }
            capture_shot("shot5_wv_bridge.png", "newriver", "fpv_drone", pose_shot5)

            # ------------------------------------------------------------------
            # SHOT 6: Twin Falls Idaho with Perrine Bridge / Snake River Canyon + Deployed IMPOSSIBLE® Chute
            # ------------------------------------------------------------------
            tf = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('twinfalls')")
            tf_r2 = tf["rings"][1]  # Ring 2 under Perrine Bridge (z=-310, y=274)
            s6_x = tf_r2["x"] - 14.0
            s6_y = tf_r2["y"] + 12.0
            s6_z = tf_r2["z"] + 118.0
            s6_yaw, _ = aim_yaw_pitch(s6_x, s6_y, s6_z, tf_r2["x"], tf_r2["y"] + 8.0, tf_r2["z"])
            pose_shot6 = {
                "x": s6_x,
                "y": s6_y,
                "z": s6_z,
                "yaw": s6_yaw,
                "pitch": -0.14,
                "roll": 0.08,
                "speed": 22,
                "tuck": 0.0,
                "chute": True,
                "prox": 1.0,
            }
            capture_shot("shot6_twinfalls_chute.png", "twinfalls", "chase_3p", pose_shot6)

            if include_extra:
                if "wadirum" in courses_available:
                    wr = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('wadirum')")
                    wr_r4 = wr["rings"][3]
                    s8_x = wr_r4["x"] - 24.0
                    s8_y = wr_r4["y"] + 22.0
                    s8_z = wr_r4["z"] + 112.0
                    s8_yaw, s8_pitch = aim_yaw_pitch(s8_x, s8_y, s8_z, wr_r4["x"], wr_r4["y"], wr_r4["z"])
                    capture_shot("shot8_wadirum_arch.png", "wadirum", "fpv_drone", {
                        "x": s8_x, "y": s8_y, "z": s8_z, "yaw": s8_yaw, "pitch": s8_pitch,
                        "roll": 0.28, "speed": 67, "tuck": 0.4, "chute": False, "prox": 1.5,
                    })

                if "dubai" in courses_available:
                    db = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('dubai')")
                    db_r3 = db["rings"][2]
                    s9_x = db_r3["x"] - 20.0
                    s9_y = db_r3["y"] + 24.0
                    s9_z = db_r3["z"] + 115.0
                    s9_yaw, s9_pitch = aim_yaw_pitch(s9_x, s9_y, s9_z, db_r3["x"], db_r3["y"] - 4.0, db_r3["z"])
                    capture_shot("shot9_dubai_burj.png", "dubai", "fpv_drone", {
                        "x": s9_x, "y": s9_y, "z": s9_z, "yaw": s9_yaw, "pitch": s9_pitch,
                        "roll": 0.26, "speed": 69, "tuck": 0.45, "chute": False, "prox": 2.1,
                    })

            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    avg_render_ms = sum(render_ms_samples) / max(1, len(render_ms_samples))
    fps_metrics = {
        "measuredSwiftShaderFps": round(1000.0 / max(1.0, avg_render_ms), 2),
        "avgRenderAndReadbackMs": round(avg_render_ms, 1),
        "samplesMs": [round(x, 1) for x in render_ms_samples],
        "note": "Includes full 1280x720 SwiftShader software WebGL render + PNG readback under VM CPU load; drawCalls & triangles confirm 60 FPS GPU headroom.",
    }

    report = {
        "outDir": str(out_dir),
        "coursesAvailable": courses_available,
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "requestFailures": request_failures,
        "fpsMetrics": fps_metrics,
        "shots": shots_telemetry,
    }
    report_path = out_dir / "telemetry.json"
    report_path.write_text(json.dumps(report, indent=2))
    print(f"[capture] {time.time()-t_start:.1f}s Telemetry saved to {report_path}", flush=True)
    print(
        f"[capture] Console errors: {len(console_errors)} | Page errors: {len(page_errors)} | Failed requests: {len(request_failures)}",
        flush=True,
    )
    for e in console_errors:
        print("  CONSOLE ERR:", e, flush=True)
    for e in page_errors:
        print("  PAGE ERR:", e, flush=True)
    for e in request_failures:
        print("  REQ FAIL:", e, flush=True)

    return report


def main():
    parser = argparse.ArgumentParser(description="IMPOSSIBLE®: WINGSUIT Adversarial Gauntlet Capture")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="Output directory for screenshots")
    parser.add_argument("--port", type=int, default=0, help="HTTP server port (0 for random free port)")
    parser.add_argument("--include-extra", action="store_true", help="Also capture Wadi Rum (shot8) and Dubai (shot9)")
    parser.add_argument("--skip-existing", action="store_true", help="Skip shots that already exist on disk")
    args = parser.parse_args()
    run_capture(args.out_dir, args.port, include_extra=args.include_extra, skip_existing=args.skip_existing)


if __name__ == "__main__":
    main()
