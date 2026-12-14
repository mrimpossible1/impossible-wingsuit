#!/usr/bin/env python3
"""Fast single-process CDP visual element & mountain-horizon verifier."""
import os, base64, time
from playwright.sync_api import sync_playwright

OUT = "/home/antigravity/impossible-wingsuit/gauntlet/verify_elements"
os.makedirs(OUT, exist_ok=True)
URL = "http://127.0.0.1:4175/"

SHOTS = [
    ("01_lauterbrunnen_fpv_drone.png", "lauterbrunnen", "fpv_drone", 2, (-12, 18, 92, -0.06, -0.18, 0.45, 68, 0.55, False, 2.2)),
    ("02_lauterbrunnen_fpv_pilot.png", "lauterbrunnen", "fpv_pilot", 1, (-18, 12, 74,  0.04, -0.18, -0.32, 70, 0.60, False, 2.6)),
    ("03_moab_arch.png",               "moab",          "fpv_drone", 3, (-4,  18, 112, 0.02, -0.18, 0.28, 68, 0.50, False, 2.1)),
    ("04_wv_bridge.png",               "newriver",      "chase_3p",  1, (0,   24, 130, 0.00, -0.20, 0.16, 65, 0.35, False, 1.9)),
    ("05_dubai_burj.png",              "dubai",         "fpv_drone", 1, (0,   18, 102, 0.00, -0.18, 0.38, 70, 0.55, False, 2.5)),
    ("06_chute_logo.png",              "lauterbrunnen", "chase_3p",  6, (0,   26, 90,  0.00, -0.08, 0.06, 26, 0.00, True,  1.0)),
]

errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, args=[
        "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--no-sandbox"
    ])
    ctx = browser.new_context(viewport={"width": 1280, "height": 720})
    page = ctx.new_page()
    page.route("**/*fonts.g*", lambda r: r.fulfill(status=200, body="", content_type="text/css"))
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
    page.on("console", lambda m: errors.append(f"CONSOLE {m.type}: {m.text}") if m.type == "error" else None)

    cdp = ctx.new_cdp_session(page)
    page.goto(URL, wait_until="domcontentloaded")
    for _ in range(40):
        if page.evaluate("() => Boolean(window.__WINGSUIT__)"):
            break
        time.sleep(0.25)

    for fname, cid, cam_mode, r_idx, pose in SHOTS:
        dx, dy, dz, yaw, pitch, roll, speed, tuck, chute, prox = pose
        st = page.evaluate("""([cid, cam_mode, r_idx, dx, dy, dz, yaw, pitch, roll, speed, tuck, chute, prox]) => {
            window.__WINGSUIT__.setCourse(cid);
            window.__WINGSUIT__.setCamera(cam_mode);
            const info = window.__WINGSUIT__.getCourseInfo(cid);
            const r = info.rings[r_idx] || info.rings[0];
            window.__WINGSUIT__.setPose({
                x: r.x + dx, y: r.y + dy, z: r.z + dz,
                yaw, pitch, roll, speed, tuck, chute, prox
            });
            return window.__WINGSUIT__.getState();
        }""", [cid, cam_mode, r_idx, dx, dy, dz, yaw, pitch, roll, speed, tuck, chute, prox])
        time.sleep(0.55)
        raw = base64.b64decode(cdp.send("Page.captureScreenshot", {"format": "png"})["data"])
        with open(os.path.join(OUT, fname), "wb") as f:
            f.write(raw)
        print(f"OK {fname}: mode={st.get('cameraMode')} draws={st.get('drawCalls')} tris={st.get('triangles')} fov={st.get('fov')}", flush=True)

    browser.close()

print("ERRORS:", len(errors), errors[:5], flush=True)
