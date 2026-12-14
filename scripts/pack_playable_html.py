#!/usr/bin/env python3
"""
Packs the built Vite static bundle in docs/ into a 100% self-contained single-file
interactive WebGL HTML artifact (impossible_wingsuit.html) with all skyboxes, PBR textures,
official IMPOSSIBLE® split logos, CSS, and JS inlined so it plays at 60 FPS directly
inside any browser or artifact viewer with zero external network or localhost dependencies.
"""
import os, re, glob, json, base64, io
from PIL import Image

DOCS = "/home/antigravity/impossible-wingsuit/docs"
OUT_HTML = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/09523e46-b998-4005-8b9a-d010edac7327/impossible_wingsuit.html"

with open(os.path.join(DOCS, "index.html"), "r") as f:
    html = f.read()

# Strip Google Fonts links so sandboxed iframe never stalls on CSP/network
html = re.sub(r'<link[^>]+fonts\.g[^>]+>', '', html)

css_files = sorted(glob.glob(os.path.join(DOCS, "assets", "*.css")))
js_files = sorted(glob.glob(os.path.join(DOCS, "assets", "*.js")))
assert css_files and js_files, "Missing built CSS/JS in docs/assets"

with open(css_files[0], "r") as f:
    css = f.read()
with open(js_files[0], "r") as f:
    js = f.read()

assets = {}
def encode_file(rel_path, full_path, max_dim=None, quality=76):
    ext = os.path.splitext(full_path)[1].lower()
    if ext == ".glb":
        with open(full_path, "rb") as f:
            data = f.read()
        mime = "model/gltf-binary"
    elif ext == ".png":
        if max_dim:
            im = Image.open(full_path).convert("RGBA")
            im.thumbnail((max_dim, max_dim), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, format="PNG", optimize=True)
            data = buf.getvalue()
        else:
            with open(full_path, "rb") as f:
                data = f.read()
        mime = "image/png"
    else:
        im = Image.open(full_path).convert("RGB")
        if max_dim:
            im.thumbnail((max_dim, max_dim), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=quality, optimize=True)
        data = buf.getvalue()
        mime = "image/jpeg"
    data_uri = f"data:{mime};base64,{base64.b64encode(data).decode('ascii')}"
    assets[rel_path] = data_uri
    assets[rel_path.lstrip("./")] = data_uri

for folder, max_d, q in [("brand", None, 95), ("skyboxes", 1280, 78), ("textures", 512, 76), ("models", None, 95)]:
    d = os.path.join(DOCS, folder)
    if not os.path.isdir(d):
        continue
    for fn in sorted(os.listdir(d)):
        fp = os.path.join(d, fn)
        if os.path.isfile(fp):
            encode_file(f"./{folder}/{fn}", fp, max_dim=max_d, quality=q)

logo_uri = assets.get("./brand/impossible-logo-white.png", "")
html = html.replace("./brand/impossible-logo-white.png", logo_uri)
html = re.sub(r'<link[^>]+href="\./assets/[^"]+"[^>]*>', '', html)
html = re.sub(r'<script[^>]+src="\./assets/[^"]+"[^>]*></script>', '', html)

interceptor = f"""
<style>{css}</style>
<script>
window.__INLINE_ASSETS__ = {json.dumps(assets)};
(function() {{
  const map = window.__INLINE_ASSETS__;
  function resolveInline(url) {{
    if (typeof url !== 'string') return url;
    if (map[url]) return map[url];
    const clean = url.replace(/^\\.?\\//, '');
    if (map[clean]) return map[clean];
    if (map['./' + clean]) return map['./' + clean];
    return url;
  }}
  const origDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (origDesc && origDesc.set) {{
    Object.defineProperty(HTMLImageElement.prototype, 'src', {{
      get: function() {{ return origDesc.get.call(this); }},
      set: function(v) {{ origDesc.set.call(this, resolveInline(v)); }},
      configurable: true
    }});
  }}
  const origSetAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(name, value) {{
    if (name === 'src' && this.tagName === 'IMG') value = resolveInline(value);
    return origSetAttr.call(this, name, value);
  }};
  const origFetch = window.fetch;
  window.fetch = function(input, init) {{
    if (typeof input === 'string') {{
      input = resolveInline(input);
    }} else if (input && typeof input.url === 'string') {{
      const u = input.url;
      const m = u.match(/((?:brand|skyboxes|textures|models)\\/[^?#]+)$/);
      const key = m ? './' + m[1] : u;
      const resolved = resolveInline(key);
      if (resolved !== key && resolved.startsWith('data:')) {{
        input = resolved;
      }}
    }}
    return origFetch.call(this, input, init);
  }};
}})();
</script>
"""

safe_js = js.replace("</script>", "<\\/script>")
html = html.replace("</head>", interceptor + "\n</head>")
html = html.replace("</body>", f'<script type="module">\n{safe_js}\n</script>\n</body>')

with open(OUT_HTML, "w") as f:
    f.write(html)
print(f"Packed self-contained 12-drop-zone + BASE Trick Arena HTML artifact: {OUT_HTML} ({os.path.getsize(OUT_HTML)/1024/1024:.2f} MB)")
