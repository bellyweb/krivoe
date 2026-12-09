# Полная сборка: python3 build.py  (нужны node-пакеты из package.json: npm install)
import base64, pathlib, re, subprocess, os, sys
SRC = pathlib.Path(__file__).resolve().parent
SITE = SRC.parent / "site"; A = SITE / "assets"
NODE = pathlib.Path(os.environ.get("NODE_MODULES", SRC / "node_modules"))
subprocess.run([sys.executable, SRC/"page.py"], check=True)

svg = (A/"logo-mark.svg").read_text()
mark = svg[svg.index("<g"):svg.rindex("</svg>")]
for name in ["app", "demo", "scene", "tonconnect"]:
    banner = [f"--banner:js=window.KR_MARK={mark!r};"] if name == "scene" else []
    subprocess.run([NODE/".bin/esbuild", SRC/f"{name}.js", "--bundle", "--minify", "--format=iife", "--target=es2020",
                    f"--outfile={A}/{name}.js", "--log-level=warning", *banner], check=True, env={**os.environ, "NODE_PATH": str(NODE)})
(A/"styles.css").write_text((SRC/"styles.css").read_text())
(A/"demo.css").write_text((SRC/"demo.css").read_text())

# preview.html: весь сайт в одном файле, открывается двойным кликом
def uri(p):
    mime = {".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".webp":"image/webp", ".png":"image/png", ".svg":"image/svg+xml", ".woff2":"font/woff2"}[p.suffix]
    return f"data:{mime};base64,{base64.b64encode(p.read_bytes()).decode()}"
html = (SITE/"index.html").read_text()
css = re.sub(r"url\((fonts/[^)]+)\)", lambda m: f"url({uri(A/m[1])})", (A/"styles.css").read_text())
html = re.sub(r'<link rel="(preload|manifest|apple-touch-icon|canonical)"[^>]*>\n', "", html)
html = re.sub(r'<link rel="icon"[^>]*>\n', "", html)
html = html.replace('<link rel="stylesheet" href="assets/styles.css">', f'<link rel="icon" href="{uri(A/"favicon.svg")}">\n<style>{css}</style>')
html = html.replace('<link rel="stylesheet" href="assets/demo.css">', f'<style>{(A/"demo.css").read_text()}</style>')
html = html.replace('content="index,follow,max-image-preview:large"', 'content="noindex"')
for n in ["card-front.webp", "screen.webp", "logo-mark.svg"]:
    html = html.replace(f'src="assets/{n}"', f'src="{uri(A/n)}"')
js = lambda s: "<script>" + s.replace("</script", "<\\/script") + "</script>"
assets = ",".join(f'"{n}":"{uri(A/n)}"' for n in ["card-front.webp","card-back.webp","card-bump.webp"])
html = re.sub(r'<script src="[^"]+" defer></script>\n', "", html)
# логотипы банков из site/assets/banks/ (имя файла = id банка) встраиваются в предпросмотр
found = [p for p in sorted((A/"banks").glob("*")) if p.suffix.lower() in (".svg",".png",".webp",".jpg",".jpeg")]
logos = "window.KRIVOE.bankLogos=Object.assign(window.KRIVOE.bankLogos||{},{" + ",".join(f'"{p.stem}":"{uri(p)}"' for p in found) + "})"
scripts = js((SITE/"config.js").read_text()) + js(f"window.KR_ASSETS={{{assets}}}") + js(logos) + js((A/"app.js").read_text()) + js((A/"demo.js").read_text()) + js((A/"scene.js").read_text())
html = html.replace("</body>", scripts + "\n</body>")
(SRC.parent/"krivoe-preview.html").write_text(html)
