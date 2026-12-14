#!/usr/bin/env python3
"""
Automated End-to-End Gameplay, Physics, Ghost Replay & Viral Loop QA Suite
for IMPOSSIBLE®: WINGSUIT (serves /home/antigravity/impossible-wingsuit/docs).

Tests:
1. All 6 drop zones load cleanly via hotkeys 1-6 with 0 console/page errors.
2. 3-2-1 cliff-edge jump countdown transitions cleanly into FLYING state.
3. 6-DOF flight controls (W/S, A/D, SHIFT boost, SPACE flare/chute), [C] dual POV
   toggle (3P Chase <-> 1P GoPro Helmet), and instant <0.1s [R] restart.
4. Proximity multiplier spikes > 2.0x when skimming within 6m of a cliff wall or arch.
5. Full Ghost Replay + ?challenge= URL encode/decode roundtrip (reload page with
   ?challenge=... and confirm challenge banner & Ghost Flyer activate on the right course).
6. 1280x720 X Medal Postcard PNG generates cleanly with real non-blank pixels,
   official IMPOSSIBLE® split logo (no un-split text), and GOLD medal telemetry.
"""

import base64
import functools
import http.server
import io
import json
import socket
import sys
import threading
import time
import urllib.parse
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT_DIR = Path("/home/antigravity/impossible-wingsuit")
DOCS_DIR = ROOT_DIR / "docs"
OUT_DIR = ROOT_DIR / "gauntlet"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Order visits 2..6 then 1 so every hotkey 1-6 is verified and we land on Lauterbrunnen for Test 2
HOTKEY_SEQUENCE = [
    ("2", "moab", "MOAB"),
    ("3", "yosemite", "YOSEMITE"),
    ("4", "tianmen", "TIANMEN"),
    ("5", "newriver", "NEW RIVER GORGE"),
    ("6", "twinfalls", "TWIN FALLS"),
    ("1", "lauterbrunnen", "LAUTERBRUNNEN"),
]


def log(msg: str):
    print(f"[QA {time.strftime('%H:%M:%S')}] {msg}", flush=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_static_server(directory: Path):
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    sock.close()

    handler = functools.partial(QuietHandler, directory=str(directory))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def wait_frames(page, count=2):
    page.evaluate(
        """(n) => new Promise(resolve => {
            let i = 0;
            function step() {
                if (++i >= n) resolve();
                else requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
        })""",
        count,
    )


def canvas_nonblank_stats(page):
    return page.evaluate(
        """() => {
            const c = document.getElementById('game-canvas');
            const tmp = document.createElement('canvas');
            tmp.width = 160;
            tmp.height = 90;
            const ctx = tmp.getContext('2d');
            ctx.drawImage(c, 0, 0, 160, 90);
            const data = ctx.getImageData(0, 0, 160, 90).data;
            let sum = 0, sumSq = 0, nonZero = 0;
            const n = 160 * 90;
            for (let i = 0; i < data.length; i += 4) {
                const lum = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
                sum += lum;
                sumSq += lum * lum;
                if (lum > 3) nonZero++;
            }
            const mean = sum / n;
            const std = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
            return { mean: Number(mean.toFixed(2)), std: Number(std.toFixed(2)), nonZeroPct: Number((100 * nonZero / n).toFixed(1)) };
        }"""
    )


def decode_b64url_json(code: str):
    padded = code.replace("-", "+").replace("_", "/")
    padded += "=" * ((4 - len(padded) % 4) % 4)
    return json.loads(base64.b64decode(padded).decode("utf-8"))


def run_qa():
    if not DOCS_DIR.exists():
        print(f"ERROR: docs directory not found at {DOCS_DIR}", file=sys.stderr)
        sys.exit(1)

    server, port = start_static_server(DOCS_DIR)
    base_url = f"http://127.0.0.1:{port}/index.html"
    results = {
        "base_url": base_url,
        "tests": {},
        "console_errors": [],
        "page_errors": [],
        "local_failed_requests": [],
    }

    try:
        with sync_playwright() as p:
            log("Launching headless Chromium with SwiftShader WebGL...")
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--no-sandbox",
                ],
            )
            context = browser.new_context(
                viewport={"width": 640, "height": 360},
                permissions=["clipboard-read", "clipboard-write"],
            )
            page = context.new_page()
            page.set_default_timeout(90000)

            console_errors = []
            page_errors = []
            local_failed_requests = []

            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on(
                "requestfailed",
                lambda r: local_failed_requests.append(f"{r.url} ({r.failure})")
                if r.url.startswith(f"http://127.0.0.1:{port}")
                else None,
            )

            page.add_init_script(
                """() => {
                    window.__COPIED_TEXT__ = '';
                    const orig = navigator.clipboard && navigator.clipboard.writeText
                        ? navigator.clipboard.writeText.bind(navigator.clipboard)
                        : null;
                    Object.defineProperty(navigator, 'clipboard', {
                        value: {
                            writeText: async (txt) => {
                                window.__COPIED_TEXT__ = txt;
                                if (orig) { try { await orig(txt); } catch {} }
                            },
                            readText: async () => window.__COPIED_TEXT__,
                        },
                        configurable: true,
                    });
                }"""
            )

            page.route("https://fonts.googleapis.com/**", lambda route: route.abort())
            page.route("https://fonts.gstatic.com/**", lambda route: route.abort())

            page.goto(base_url, wait_until="load", timeout=60000)
            page.wait_for_function("() => Boolean(window.__WINGSUIT__)", polling=200, timeout=45000)
            wait_frames(page, 2)

            # ------------------------------------------------------------------
            # TEST 1: All 6 drop zones via hotkeys 1-6 + 0 console/page errors
            # ------------------------------------------------------------------
            log("TEST 1: Testing all 6 drop zones via hotkeys 1-6...")
            t1_zones = []
            t1_ok = True
            for key, expected_id, expected_name in HOTKEY_SEQUENCE:
                t_z = time.monotonic()
                page.keyboard.press(f"Digit{key}")
                wait_frames(page, 2)
                st = page.evaluate("() => window.__WINGSUIT__.getState()")
                active_pill = page.evaluate(
                    "() => document.querySelector('.course-pill.active')?.dataset.course || ''"
                )
                active_card = page.evaluate(
                    "() => document.querySelector('.dz-card.active')?.dataset.course || ''"
                )
                info = page.evaluate("() => window.__WINGSUIT__.getCourseInfo()")
                pix = canvas_nonblank_stats(page)
                zone_ok = (
                    st["course"] == expected_id
                    and active_pill == expected_id
                    and active_card == expected_id
                    and info["name"] == expected_name
                    and st["drawCalls"] > 0
                    and st["triangles"] > 0
                    and pix["std"] > 3.0
                )
                if not zone_ok:
                    t1_ok = False
                t1_zones.append(
                    {
                        "key": key,
                        "course": st["course"],
                        "expected": expected_id,
                        "drawCalls": st["drawCalls"],
                        "triangles": st["triangles"],
                        "canvasStd": pix["std"],
                        "loadSec": round(time.monotonic() - t_z, 2),
                        "pass": zone_ok,
                    }
                )
                log(
                    f"  [{key}] {st['course']} calls={st['drawCalls']} tris={st['triangles']} "
                    f"std={pix['std']} ({round(time.monotonic()-t_z,1)}s) -> {'PASS' if zone_ok else 'FAIL'}"
                )

            t1_ok = (
                t1_ok
                and len(console_errors) == 0
                and len(page_errors) == 0
                and len(local_failed_requests) == 0
            )
            results["tests"]["1_drop_zones_hotkeys"] = {
                "pass": t1_ok,
                "zones": sorted(t1_zones, key=lambda z: int(z["key"])),
                "consoleErrors": len(console_errors),
                "pageErrors": len(page_errors),
                "localFailedRequests": list(local_failed_requests),
            }

            # ------------------------------------------------------------------
            # TEST 2: 3-2-1 cliff-edge jump countdown -> FLYING state (already on Lauterbrunnen!)
            # ------------------------------------------------------------------
            log("TEST 2: Testing 3-2-1 countdown -> FLYING...")
            state_before = page.evaluate("() => window.__WINGSUIT__.getState().state")
            page.click("#btn-jump")
            wait_frames(page, 2)
            state_cd = page.evaluate("() => window.__WINGSUIT__.getState().state")
            cd_visible = page.evaluate(
                "() => !document.getElementById('countdown-overlay').classList.contains('hidden')"
            )
            title_hidden = page.evaluate(
                "() => document.getElementById('title-overlay').classList.contains('hidden')"
            )
            seen_digits = set()
            t_start = time.monotonic()
            reached_flying = False
            while time.monotonic() - t_start < 45.0:
                snap = page.evaluate(
                    """() => ({
                        state: window.__WINGSUIT__.getState().state,
                        digit: document.getElementById('countdown-num').textContent.trim(),
                    })"""
                )
                if snap["state"] == "COUNTDOWN" and snap["digit"]:
                    seen_digits.add(snap["digit"])
                if snap["state"] == "FLYING":
                    reached_flying = True
                    break
                time.sleep(0.12)

            wait_frames(page, 4)
            hud_time_after = page.evaluate("() => document.getElementById('hud-time').textContent.trim()")
            cd_hidden_after = page.evaluate(
                "() => document.getElementById('countdown-overlay').classList.contains('hidden')"
            )
            t2_ok = (
                state_before == "TITLE"
                and state_cd == "COUNTDOWN"
                and cd_visible
                and title_hidden
                and reached_flying
                and cd_hidden_after
                and hud_time_after != "0:00.00"
            )
            results["tests"]["2_countdown_to_flying"] = {
                "pass": t2_ok,
                "stateBefore": state_before,
                "stateDuringCountdown": state_cd,
                "countdownVisible": cd_visible,
                "seenDigits": sorted(seen_digits, reverse=True),
                "reachedFlying": reached_flying,
                "countdownHiddenAfter": cd_hidden_after,
                "hudTimeAfter": hud_time_after,
                "wallSec": round(time.monotonic() - t_start, 2),
            }
            log(
                f"  Countdown -> FLYING: {'PASS' if t2_ok else 'FAIL'} "
                f"(digits={sorted(seen_digits, reverse=True)}, time={hud_time_after}, wall={round(time.monotonic()-t_start,2)}s)"
            )

            # ------------------------------------------------------------------
            # TEST 3: 6-DOF flight controls, [C] Dual POV, instant <0.1s [R] restart
            # ------------------------------------------------------------------
            log("TEST 3: Testing 6-DOF controls, [C] Dual POV, instant <0.1s [R] restart...")
            page.keyboard.press("KeyR")
            wait_frames(page, 2)
            base_state = page.evaluate("() => window.__WINGSUIT__.getState()")

            # 3a. W + SHIFT tuck-dive boost (20 frames)
            page.keyboard.down("KeyW")
            page.keyboard.down("ShiftLeft")
            wait_frames(page, 20)
            boost_state = page.evaluate("() => window.__WINGSUIT__.getState()")
            page.keyboard.up("ShiftLeft")
            page.keyboard.up("KeyW")

            # 3b. S + SPACE flare (20 frames)
            page.keyboard.down("KeyS")
            page.keyboard.down("Space")
            wait_frames(page, 20)
            flare_state = page.evaluate("() => window.__WINGSUIT__.getState()")
            page.keyboard.up("Space")
            page.keyboard.up("KeyS")

            # 3c. A (left bank) vs D (right bank)
            page.keyboard.press("KeyR")
            wait_frames(page, 1)
            page.keyboard.down("KeyA")
            wait_frames(page, 16)
            page.keyboard.up("KeyA")
            cue_left = page.evaluate("() => document.getElementById('hud-cue').textContent")
            clr_left = page.evaluate("() => window.__WINGSUIT__.getState().clearance")

            page.keyboard.press("KeyR")
            wait_frames(page, 1)
            page.keyboard.down("KeyD")
            wait_frames(page, 16)
            page.keyboard.up("KeyD")
            cue_right = page.evaluate("() => document.getElementById('hud-cue').textContent")
            clr_right = page.evaluate("() => window.__WINGSUIT__.getState().clearance")

            # 3d. SPACE chute deployment near valley finish zone (z < -1440)
            page.evaluate(
                "() => window.__WINGSUIT__.setPose({ x: 0, y: 95, z: -1490, yaw: 0, pitch: -0.15, speed: 55, chute: false })"
            )
            wait_frames(page, 1)
            chute_before = page.evaluate("() => window.__WINGSUIT__.getState().chuteOpen")
            page.keyboard.press("Space")
            wait_frames(page, 2)
            chute_after = page.evaluate("() => window.__WINGSUIT__.getState().chuteOpen")
            chute_toast = page.evaluate("() => document.getElementById('event-toast').textContent")

            # 3e. [C] Dual POV toggle (3P Chase <-> 1P GoPro Helmet)
            pov_init = page.evaluate(
                """() => ({
                    isFirstPerson: window.__WINGSUIT__.getState().isFirstPerson,
                    label: document.getElementById('cam-label').textContent.trim(),
                    visorHidden: document.getElementById('gopro-visor').classList.contains('hidden'),
                })"""
            )
            page.keyboard.press("KeyC")
            wait_frames(page, 2)
            pov_1p = page.evaluate(
                """() => ({
                    isFirstPerson: window.__WINGSUIT__.getState().isFirstPerson,
                    label: document.getElementById('cam-label').textContent.trim(),
                    visorHidden: document.getElementById('gopro-visor').classList.contains('hidden'),
                })"""
            )
            page.keyboard.press("KeyC")
            wait_frames(page, 2)
            pov_3p = page.evaluate(
                """() => ({
                    isFirstPerson: window.__WINGSUIT__.getState().isFirstPerson,
                    label: document.getElementById('cam-label').textContent.trim(),
                    visorHidden: document.getElementById('gopro-visor').classList.contains('hidden'),
                })"""
            )

            # 3f. Instant <0.1s [R] restart latency
            wait_frames(page, 6)
            hud_time_before_r = page.evaluate("() => document.getElementById('hud-time').textContent.trim()")
            restart_metrics = page.evaluate(
                """() => {
                    const t0 = performance.now();
                    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
                    const st = window.__WINGSUIT__.getState();
                    const hudTime = document.getElementById('hud-time').textContent.trim();
                    const t1 = performance.now();
                    return {
                        elapsedMs: Number((t1 - t0).toFixed(2)),
                        state: st.state,
                        ringsHit: st.ringsHit,
                        chuteOpen: st.chuteOpen,
                        hudTime,
                    };
                }"""
            )
            wait_frames(page, 3)
            t_r0 = time.monotonic()
            page.keyboard.press("KeyR")
            r_state = page.evaluate(
                """() => ({
                    state: window.__WINGSUIT__.getState().state,
                    hudTime: document.getElementById('hud-time').textContent.trim(),
                    chuteOpen: window.__WINGSUIT__.getState().chuteOpen,
                })"""
            )
            r_wall_ms = round((time.monotonic() - t_r0) * 1000, 2)

            controls_ok = (
                boost_state["speedMph"] > base_state["speedMph"] + 15
                and boost_state["speedMph"] >= 140
                and flare_state["speedMph"] < boost_state["speedMph"] - 10
                and (cue_left != cue_right or clr_left != clr_right)
                and (not chute_before)
                and chute_after
            )
            pov_ok = (
                (not pov_init["isFirstPerson"])
                and pov_init["label"] == "3P CHASE"
                and pov_init["visorHidden"]
                and pov_1p["isFirstPerson"]
                and pov_1p["label"] == "GOPRO 1P"
                and (not pov_1p["visorHidden"])
                and (not pov_3p["isFirstPerson"])
                and pov_3p["label"] == "3P CHASE"
                and pov_3p["visorHidden"]
            )
            restart_ok = (
                restart_metrics["elapsedMs"] < 100.0
                and restart_metrics["state"] == "FLYING"
                and restart_metrics["hudTime"] == "0:00.00"
                and (not restart_metrics["chuteOpen"])
                and r_state["state"] == "FLYING"
                and r_state["hudTime"] == "0:00.00"
            )
            results["tests"]["3_controls_pov_restart"] = {
                "pass": controls_ok and pov_ok and restart_ok,
                "controlsOk": controls_ok,
                "povOk": pov_ok,
                "restartOk": restart_ok,
                "baseSpeedMph": base_state["speedMph"],
                "boostSpeedMph": boost_state["speedMph"],
                "flareSpeedMph": flare_state["speedMph"],
                "bankLeftCue": cue_left,
                "bankRightCue": cue_right,
                "bankLeftClearance": clr_left,
                "bankRightClearance": clr_right,
                "chuteBefore": chute_before,
                "chuteAfter": chute_after,
                "chuteToast": chute_toast,
                "povInit": pov_init,
                "pov1P": pov_1p,
                "pov3P": pov_3p,
                "restartInPageMs": restart_metrics["elapsedMs"],
                "restartPlaywrightMs": r_wall_ms,
                "hudTimeBeforeR": hud_time_before_r,
                "restartHudTime": restart_metrics["hudTime"],
            }
            log(
                f"  Controls/POV/Restart: {'PASS' if (controls_ok and pov_ok and restart_ok) else 'FAIL'} "
                f"(speed {base_state['speedMph']}->{boost_state['speedMph']}->{flare_state['speedMph']} MPH, "
                f"chute={chute_after}, POV={pov_ok}, R={restart_metrics['elapsedMs']}ms)"
            )

            # ------------------------------------------------------------------
            # TEST 4: Proximity multiplier spikes > 2.0x within 6m of cliff wall or arch
            # ------------------------------------------------------------------
            log("TEST 4: Testing proximity multiplier > 2.0x within 6m of cliff wall & arch...")
            # 4a. Cliff wall proximity in Lauterbrunnen (already loaded!)
            r2 = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('lauterbrunnen').rings[1]")
            cliff_peak_prox = 1.0
            cliff_min_clearance = 999
            cliff_banner_shown = False
            cliff_source = ""
            page.evaluate(
                f"() => window.__WINGSUIT__.setPose({{ x: {r2['x'] - 18:.2f}, y: {r2['y'] - 35:.2f}, z: {r2['z'] + 45:.2f}, yaw: 0.10, pitch: -0.15, speed: 54, prox: 1.0 }})"
            )
            page.keyboard.down("KeyA")
            for _ in range(24):
                wait_frames(page, 1)
                snap = page.evaluate(
                    """() => ({
                        st: window.__WINGSUIT__.getState(),
                        bannerHidden: document.getElementById('prox-banner').classList.contains('hidden'),
                        clrText: document.getElementById('hud-clearance').textContent,
                    })"""
                )
                st = snap["st"]
                if st["state"] == "CRASHED":
                    break
                if st["proximityMult"] > cliff_peak_prox:
                    cliff_peak_prox = st["proximityMult"]
                    cliff_source = snap["clrText"]
                if st["clearance"] < cliff_min_clearance:
                    cliff_min_clearance = st["clearance"]
                if not snap["bannerHidden"]:
                    cliff_banner_shown = True
                if cliff_peak_prox > 2.15 and cliff_min_clearance <= 6:
                    break
            page.keyboard.up("KeyA")

            # 4b. Arch proximity in Moab (Delicate Crimson Arch at z = -740, centerY = 186, rx=35.7, ry=29.7)
            page.evaluate("() => window.__WINGSUIT__.setCourse('moab')")
            wait_frames(page, 2)
            r4_moab = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('moab').rings[3]")
            page.evaluate(
                f"() => window.__WINGSUIT__.setPose({{ x: {r4_moab['x'] + 32.0:.2f}, y: {r4_moab['y'] + 4:.2f}, z: {r4_moab['z'] + 16:.2f}, yaw: 0.0, pitch: -0.05, speed: 52, prox: 1.0 }})"
            )
            arch_peak_prox = 1.0
            arch_min_clearance = 999
            arch_source = ""
            for _ in range(14):
                wait_frames(page, 1)
                snap = page.evaluate(
                    """() => ({
                        st: window.__WINGSUIT__.getState(),
                        clrText: document.getElementById('hud-clearance').textContent,
                    })"""
                )
                st = snap["st"]
                if st["state"] == "CRASHED":
                    break
                if st["proximityMult"] > arch_peak_prox:
                    arch_peak_prox = st["proximityMult"]
                    arch_source = snap["clrText"]
                if st["clearance"] < arch_min_clearance:
                    arch_min_clearance = st["clearance"]

            t4_ok = (cliff_peak_prox > 2.0 and cliff_min_clearance <= 6) or (
                arch_peak_prox > 2.0 and arch_min_clearance <= 6
            )
            results["tests"]["4_proximity_multiplier"] = {
                "pass": t4_ok,
                "cliffPeakProx": cliff_peak_prox,
                "cliffMinClearanceM": cliff_min_clearance,
                "cliffBannerShown": cliff_banner_shown,
                "cliffClearanceHud": cliff_source,
                "archPeakProx": arch_peak_prox,
                "archMinClearanceM": arch_min_clearance,
                "archClearanceHud": arch_source,
            }
            log(
                f"  Proximity: {'PASS' if t4_ok else 'FAIL'} "
                f"(cliff={cliff_peak_prox}x @ {cliff_min_clearance}m [{cliff_source}], "
                f"arch={arch_peak_prox}x @ {arch_min_clearance}m [{arch_source}])"
            )

            # ------------------------------------------------------------------
            # TEST 5: Full Ghost Replay + ?challenge= URL encode/decode roundtrip
            # (Already on Moab — non-default course proves course routing!)
            # ------------------------------------------------------------------
            log("TEST 5: Testing Ghost Replay + ?challenge= URL encode/decode roundtrip...")
            page.evaluate("() => localStorage.clear()")
            page.keyboard.press("KeyR")
            wait_frames(page, 2)
            # Fly 14 frames so GhostRecorder captures genuine 10Hz samples
            page.keyboard.down("ShiftLeft")
            wait_frames(page, 14)
            page.keyboard.up("ShiftLeft")
            # Cross finish plane naturally to trigger finishRun() with real recorded samples
            page.evaluate(
                "() => window.__WINGSUIT__.setPose({ x: 0, y: 45, z: -1725, yaw: 0, pitch: -0.1, speed: 50, chute: true })"
            )
            wait_frames(page, 2)

            fin_state = page.evaluate("() => window.__WINGSUIT__.getState().state")
            page.click("#btn-share-ghost")
            wait_frames(page, 1)
            share_toast_visible = page.evaluate(
                "() => !document.getElementById('share-toast').classList.contains('hidden')"
            )
            share_url = page.evaluate("() => window.__COPIED_TEXT__")

            parsed = urllib.parse.urlparse(share_url)
            qs = urllib.parse.parse_qs(parsed.query)
            challenge_code = qs.get("challenge", [""])[0]
            decoded_payload = decode_b64url_json(challenge_code) if challenge_code else None

            # Open fresh page with the exact ?challenge=... URL!
            page2 = context.new_page()
            page2.set_default_timeout(90000)
            page2.route("https://fonts.googleapis.com/**", lambda route: route.abort())
            page2.route("https://fonts.gstatic.com/**", lambda route: route.abort())
            page2_errors = []
            page2.on("console", lambda m: page2_errors.append(m.text) if m.type == "error" else None)
            page2.on("pageerror", lambda e: page2_errors.append(str(e)))
            page2.goto(share_url, wait_until="load", timeout=60000)
            page2.wait_for_function("() => Boolean(window.__WINGSUIT__)", polling=200, timeout=45000)
            wait_frames(page2, 2)

            ch_loaded = page2.evaluate(
                """() => ({
                    course: window.__WINGSUIT__.getState().course,
                    state: window.__WINGSUIT__.getState().state,
                    bannerVisible: !document.getElementById('challenge-banner').classList.contains('hidden'),
                    bannerText: document.getElementById('challenge-text').textContent.trim(),
                    activeCard: document.querySelector('.dz-card.active')?.dataset.course || '',
                })"""
            )
            page2.keyboard.press("Space")
            wait_frames(page2, 1)
            page2.keyboard.press("KeyR")
            wait_frames(page2, 6)

            ghost_live = page2.evaluate(
                """() => ({
                    state: window.__WINGSUIT__.getState().state,
                    course: window.__WINGSUIT__.getState().course,
                    ghostDeltaVisible: !document.getElementById('ghost-delta').classList.contains('hidden'),
                    ghostDeltaText: document.getElementById('ghost-delta').textContent.trim(),
                })"""
            )
            page2.close()

            t5_ok = (
                fin_state == "FINISH"
                and share_toast_visible
                and bool(challenge_code)
                and decoded_payload is not None
                and decoded_payload.get("c") == "moab"
                and isinstance(decoded_payload.get("s"), list)
                and len(decoded_payload["s"]) >= 2
                and ch_loaded["course"] == "moab"
                and ch_loaded["activeCard"] == "moab"
                and ch_loaded["bannerVisible"]
                and "MOAB" in ch_loaded["bannerText"].upper()
                and ghost_live["state"] == "FLYING"
                and ghost_live["ghostDeltaVisible"]
                and "GHOST" in ghost_live["ghostDeltaText"].upper()
                and len(page2_errors) == 0
            )
            results["tests"]["5_ghost_challenge_roundtrip"] = {
                "pass": t5_ok,
                "finishState": fin_state,
                "shareToastVisible": share_toast_visible,
                "challengeCodeLen": len(challenge_code),
                "decodedCourse": decoded_payload.get("c") if decoded_payload else None,
                "decodedSampleCount": len(decoded_payload.get("s", [])) if decoded_payload else 0,
                "reloaded": ch_loaded,
                "ghostLive": ghost_live,
                "page2Errors": page2_errors,
            }
            log(
                f"  Ghost ?challenge= roundtrip: {'PASS' if t5_ok else 'FAIL'} "
                f"(samples={len(decoded_payload.get('s', [])) if decoded_payload else 0}, "
                f"reloaded={ch_loaded['course']}, ghost='{ghost_live['ghostDeltaText']}')"
            )

            # ------------------------------------------------------------------
            # TEST 6: 1280x720 X Medal Postcard PNG (non-blank, official split logo, GOLD medal)
            # ------------------------------------------------------------------
            log("TEST 6: Testing 1280x720 X Medal Postcard PNG generation...")
            page.set_viewport_size({"width": 1280, "height": 720})
            page.evaluate("() => window.__WINGSUIT__.setCourse('lauterbrunnen')")
            wait_frames(page, 2)
            r3 = page.evaluate("() => window.__WINGSUIT__.getCourseInfo('lauterbrunnen').rings[2]")
            page.evaluate(
                f"() => window.__WINGSUIT__.setPose({{ x: {r3['x'] - 10:.2f}, y: {r3['y'] + 16:.2f}, z: {r3['z'] + 75:.2f}, yaw: -0.08, pitch: -0.18, roll: 0.25, speed: 68, tuck: 0.5 }})"
            )
            wait_frames(page, 3)
            logo_loaded = page.evaluate(
                """() => {
                    const img = document.querySelector('.finish-logo');
                    return { complete: Boolean(img && img.complete), w: img ? img.naturalWidth : 0, h: img ? img.naturalHeight : 0 };
                }"""
            )
            page.evaluate("() => window.__WINGSUIT__.triggerFinish()")
            wait_frames(page, 2)

            postcard_info = page.evaluate(
                """() => ({
                    src: document.getElementById('postcard-preview').src,
                    medalText: document.getElementById('fin-medal-badge').textContent.trim(),
                    timeText: document.getElementById('fin-time').textContent.trim(),
                    ringsText: document.getElementById('fin-rings').textContent.trim(),
                    speedText: document.getElementById('fin-speed').textContent.trim(),
                    proxText: document.getElementById('fin-prox').textContent.trim(),
                    scoreText: document.getElementById('fin-score').textContent.trim(),
                })"""
            )
            src = postcard_info["src"]
            assert src.startswith("data:image/png;base64,"), "Postcard preview src is not a PNG data URL"
            png_bytes = base64.b64decode(src.split(",", 1)[1])
            postcard_path = OUT_DIR / "qa_postcard_gold.png"
            postcard_path.write_bytes(png_bytes)

            img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
            w, h = img.size
            px = img.load()

            r_vals = []
            for yy in range(40, 680, 8):
                for xx in range(640, 1260, 8):
                    r, g, b = px[xx, yy]
                    r_vals.append(0.299 * r + 0.587 * g + 0.114 * b)
            right_mean = sum(r_vals) / len(r_vals)
            right_std = (sum((v - right_mean) ** 2 for v in r_vals) / len(r_vals)) ** 0.5

            # Check official IMPOSSIBLE® split logo region (x=62..300, y=54..98)
            logo_row_white_counts = []
            for yy in range(54, 98):
                cnt = 0
                for xx in range(62, 300):
                    r, g, b = px[xx, yy]
                    if r > 200 and g > 200 and b > 200:
                        cnt += 1
                logo_row_white_counts.append(cnt)
            total_logo_white = sum(logo_row_white_counts)
            top_peak = max(logo_row_white_counts[4:16])
            mid_min = min(logo_row_white_counts[16:28])
            bot_peak = max(logo_row_white_counts[28:40])
            has_split_gap = top_peak > 40 and bot_peak > 40 and mid_min < min(top_peak, bot_peak) * 0.35

            gold_pixels = 0
            for yy in range(176, 224, 2):
                for xx in range(64, 274, 2):
                    r, g, b = px[xx, yy]
                    if r > 220 and g > 175 and b < 95:
                        gold_pixels += 1

            t6_ok = (
                w == 1280
                and h == 720
                and len(png_bytes) > 50_000
                and right_std > 12.0
                and total_logo_white > 1000
                and has_split_gap
                and gold_pixels > 500
                and postcard_info["medalText"] == "GOLD MEDAL"
                and postcard_info["ringsText"] == "8/8"
                and postcard_info["speedText"] == "158 MPH"
                and postcard_info["proxText"] == "2.8x"
            )
            results["tests"]["6_medal_postcard_png"] = {
                "pass": t6_ok,
                "path": str(postcard_path),
                "dimensions": f"{w}x{h}",
                "bytes": len(png_bytes),
                "logoNaturalSize": logo_loaded,
                "rightHalfLumMean": round(right_mean, 2),
                "rightHalfLumStd": round(right_std, 2),
                "logoWhitePixels": total_logo_white,
                "logoSplitProfile": {
                    "topPeak": top_peak,
                    "midMin": mid_min,
                    "botPeak": bot_peak,
                    "hasSplitGap": has_split_gap,
                },
                "goldBadgePixels": gold_pixels,
                "telemetry": {
                    "medal": postcard_info["medalText"],
                    "time": postcard_info["timeText"],
                    "rings": postcard_info["ringsText"],
                    "speed": postcard_info["speedText"],
                    "prox": postcard_info["proxText"],
                    "score": postcard_info["scoreText"],
                },
            }
            log(
                f"  Postcard PNG: {'PASS' if t6_ok else 'FAIL'} "
                f"({w}x{h}, {len(png_bytes)}B, rightStd={round(right_std,1)}, "
                f"splitGap={has_split_gap}, goldPx={gold_pixels})"
            )

            results["console_errors"] = console_errors
            results["page_errors"] = page_errors
            results["local_failed_requests"] = local_failed_requests
            browser.close()
    finally:
        server.shutdown()

    all_pass = (
        all(t["pass"] for t in results["tests"].values())
        and len(results["console_errors"]) == 0
        and len(results["page_errors"]) == 0
    )
    results["overall_pass"] = all_pass

    report_path = OUT_DIR / "qa_gameplay_report.json"
    report_path.write_text(json.dumps(results, indent=2))
    print("\n=== FINAL QA JSON REPORT ===", flush=True)
    print(json.dumps(results, indent=2), flush=True)
    sys.exit(0 if all_pass else 1)


if __name__ == "__main__":
    run_qa()
