# Генерирует фирменную графику KRIVOE: логотип, карту, экран бота, иконки, og-обложку
import base64, pathlib, io
from playwright.sync_api import sync_playwright
from PIL import Image

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
A = SITE / "assets"
F = A / "fonts"

STEM = "M13 7C23 11 31 11 40 7C36 21 35 35 35 50C35 65 36 79 40 93C31 89 23 89 13 93C18 79 19 65 19 50C19 35 18 21 13 7Z"
ARM  = "M91 6C89 29 76 42 55 50C76 58 89 71 91 94C80 92 71 87 67 77C62 66 53 58 39 54V46C53 42 62 34 67 23C71 13 80 8 91 6Z"
DOT  = "M81 41.5C82.6 46.4 84.6 48.4 89.5 50C84.6 51.6 82.6 53.6 81 58.5C79.4 53.6 77.4 51.6 72.5 50C77.4 48.4 79.4 46.4 81 41.5Z"

def mark(fill="#E4233F", size=100, extra="", op=1):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 104 100" width="{size*1.04}" height="{size}" {extra}>'
            f'<g fill="{fill}" opacity="{op}"><path d="{STEM}"/><path d="{ARM}"/><path d="{DOT}"/></g></svg>')

def font(name, file, weight="100 900"):
    b = base64.b64encode((F/file).read_bytes()).decode()
    rng = "U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116,U+20BD" if "cyrillic" in file else "U+0000-00FF,U+2013-2014,U+2022,U+2192"
    return f"@font-face{{font-family:{name};src:url(data:font/woff2;base64,{b}) format('woff2');font-weight:{weight};unicode-range:{rng}}}"

FONTS = "".join([font("U","unbounded-latin-wght-normal.woff2"), font("U","unbounded-cyrillic-wght-normal.woff2"),
    font("O","onest-latin-wght-normal.woff2"), font("O","onest-cyrillic-wght-normal.woff2"),
    font("M","ibm-plex-mono-latin-500-normal.woff2","500")])
BASE = f"<style>{FONTS}*{{margin:0;padding:0;box-sizing:border-box}}body{{background:transparent;font-family:O}}</style>"

# ---------- карта ----------
W, H = 1280, 807
def card_bg():
    return f'''<div style="position:absolute;inset:0;background:
      linear-gradient(118deg,transparent 30%,rgba(255,255,255,.75) 44%,transparent 58%),
      linear-gradient(160deg,#eeeff2 0%,#d8dae0 45%,#c4c6ce 72%,#dfe0e5 100%)"></div>
    <div style="position:absolute;left:-190px;top:-150px;transform:rotate(-8deg)">{mark("#8d909c",1100,"",.13)}</div>
    <div style="position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,rgba(0,0,0,.022) 1px 3px)"></div>'''

CHIP = '''<svg width="176" height="140" viewBox="0 0 176 140">
<defs><linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4f4f1"/><stop offset=".35" stop-color="#a8a9a6"/><stop offset=".6" stop-color="#e6e5df"/><stop offset="1" stop-color="#8e8f8c"/></linearGradient></defs>
<rect x="2" y="2" width="172" height="136" rx="24" fill="url(#c)" stroke="#75767a" stroke-width="3"/>
<g fill="none" stroke="#6d6e70" stroke-width="3"><path d="M2 48H52Q64 48 64 60V80Q64 92 52 92H2"/><path d="M174 48H124Q112 48 112 60V80Q112 92 124 92H174"/><path d="M64 70H112"/><path d="M58 2V30Q58 40 70 40H106Q118 40 118 30V2"/><path d="M58 138V110Q58 100 70 100H106Q118 100 118 110V138"/><path d="M88 40V100"/></g></svg>'''

EMBOSS = "color:#3c3e46;text-shadow:-1.5px -1.5px 0 rgba(255,255,255,.95),2px 3px 3px rgba(0,0,0,.35)"
NUM = ["7867","5678","2364","5978"]

def card_front(text=EMBOSS, bg=True):
    return f'''{BASE}<div style="width:{W}px;height:{H}px;position:relative;overflow:hidden">
    {card_bg() if bg else '<div style="position:absolute;inset:0;background:#000"></div>'}
    <div style="position:absolute;left:104px;top:236px;visibility:{'visible' if bg else 'hidden'}">{CHIP}</div>
    <div style="position:absolute;right:82px;top:76px;visibility:{'visible' if bg else 'hidden'}">{mark("#d31c38",150)}</div>
    <div style="position:absolute;left:98px;top:68px;font:800 50px U;letter-spacing:.04em;color:#2b2d35;visibility:{'visible' if bg else 'hidden'}">KRIVOE</div>
    <div style="position:absolute;left:104px;right:100px;top:500px;display:flex;justify-content:space-between;font:500 84px M;{text}">{"".join(f"<span>{n}</span>" for n in NUM)}</div>
    <div style="position:absolute;left:108px;top:640px;font:500 32px M;{text}">49576</div>
    <div style="position:absolute;left:546px;top:638px;font:600 27px/1.12 O;text-align:right;{text}">GOOD<br>THRU</div>
    <div style="position:absolute;left:650px;top:640px;font:500 56px M;{text}">12/31</div></div>'''

def card_back():
    return f'''{BASE}<div style="width:{W}px;height:{H}px;position:relative;overflow:hidden">{card_bg()}
    <div style="position:absolute;left:0;right:0;top:84px;height:150px;background:linear-gradient(#17181d,#2b2d34 50%,#101115)"></div>
    <div style="position:absolute;left:90px;top:300px;width:850px;height:112px;border-radius:8px;background:repeating-linear-gradient(-24deg,#fff 0 7px,#e4e5ea 7px 14px)"></div>
    <div style="position:absolute;left:970px;top:300px;width:210px;height:112px;border-radius:8px;background:#fff;font:italic 500 50px/112px M;text-align:center;color:#222">•••</div>
    <div style="position:absolute;left:94px;top:470px;width:780px;font:500 29px/1.6 O;color:#555864">Карта привязана к счёту KRIVOE в Telegram.<br>Никому не сообщайте код с этой стороны.</div>
    <div style="position:absolute;left:94px;bottom:78px;display:flex;align-items:center;gap:22px">{mark("#2b2d35",74)}<span style="font:800 48px U;color:#2b2d35;letter-spacing:.04em">KRIVOE</span></div></div>'''

# ---------- экран бота ----------
PW, PH = 390, 844
def ic(d): return f'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{d}</svg>'
I = dict(sbp=ic('<path d="M12 5v14M5 12h14"/>'), send=ic('<path d="M7 17 17 7M8 7h9v9"/>'), swap=ic('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'),
    user=ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>'), help=ic('<path d="M4 5h16v11H9l-5 4z"/>'), wal=ic('<path d="M3 7h18v13H3zM3 7l13-4v4M16 14h2"/>'))
def btn(i, t, bg, wide=False):
    return f'<div style="{"grid-column:1/-1;" if wide else ""}height:46px;border-radius:13px;background:{bg};display:flex;align-items:center;justify-content:center;gap:8px;font:600 14.5px O;color:#fff;border:1px solid rgba(255,255,255,.09)">{I[i]}{t}</div>'

def screen():
    pat = base64.b64encode(f'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><g opacity=".07" transform="translate(8 8) scale(.26)" fill="#fff"><path d="{STEM}"/><path d="{ARM}"/></g><g opacity=".06" fill="none" stroke="#fff" stroke-width="1.5"><circle cx="70" cy="66" r="11"/><path d="M58 18h22m-6-6 6 6-6 6M12 70l12 12 12-12"/></g></svg>'.encode()).decode()
    G = "rgba(255,255,255,.10)"
    return f'''{BASE}<div style="width:{PW}px;height:{PH}px;position:relative;overflow:hidden;color:#fff;background:url(data:image/svg+xml;base64,{pat}),radial-gradient(120% 70% at 80% 0%,#331226,transparent 60%),radial-gradient(90% 60% at 0% 100%,#161a45,transparent 70%),#0d0d14">
    <div style="position:absolute;top:17px;left:34px;font:600 16px O">17:00</div>
    <div style="position:absolute;top:11px;left:133px;width:124px;height:35px;border-radius:20px;background:#000"></div>
    <div style="position:absolute;top:21px;right:26px;display:flex;gap:7px;align-items:center;font:600 12px O"><span>LTE</span><span style="width:25px;height:12px;border:1px solid #888;border-radius:4px;padding:1.5px"><span style="display:block;width:72%;height:100%;background:#fff;border-radius:2px"></span></span></div>
    <div style="position:absolute;top:58px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center">
      <div style="width:42px;height:42px;border-radius:50%;background:{G};display:grid;place-items:center;font:400 26px O;padding-bottom:4px">‹</div>
      <div style="height:42px;padding:0 38px;border-radius:22px;background:{G};text-align:center;font:600 15px/1.1 O;padding-top:6px">KRIVOE<div style="font:400 11px O;color:#9a9cab">бот</div></div>
      <div style="width:42px;height:42px;border-radius:50%;background:#0a0a0e;display:grid;place-items:center;border:1px solid #333">{mark("#E4233F",24)}</div></div>
    <div style="position:absolute;left:12px;right:12px;bottom:78px">
      <div style="background:#1c1c27;border-radius:20px 20px 20px 6px;padding:6px;margin-bottom:8px">
        <div style="height:146px;border-radius:15px;display:flex;gap:14px;align-items:center;justify-content:center;background:radial-gradient(70% 90% at 20% 20%,#9b1535,transparent 70%),radial-gradient(60% 80% at 100% 100%,#35208a,transparent 70%),#130a14">{mark("#fff",52)}<span style="font:800 28px U;letter-spacing:.03em">KRIVOE</span></div>
        <div style="padding:11px 10px 6px"><div style="font:600 16px O;margin-bottom:9px">Ваш счёт открыт</div>
          <div style="border-left:3px solid #E4233F;background:rgba(228,35,63,.12);border-radius:8px;padding:9px 12px">
            <div style="font:400 12px O;color:#b9bac6">Баланс</div><div style="font:600 27px U;margin:3px 0 7px">24 500 ₽</div>
            <div style="display:flex;justify-content:space-between;font:500 12.5px O;color:#c9cad4"><span>120 USDT</span><span>35 GRAM</span><span style="color:#7d7f8e">16:59</span></div></div></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        {btn("sbp","Пополнить по СБП","linear-gradient(180deg,#ec2f4b,#bd1431)",True)}
        {btn("send","Перевести в банк",G,True)}{btn("swap","Обменять",G)}{btn("user","Профиль",G)}{btn("help","Поддержка",G,True)}
        {btn("wal","Подключить Keeper","linear-gradient(180deg,#3d7bff,#2753c9)",True)}</div></div>
    <div style="position:absolute;left:12px;right:12px;bottom:24px;height:44px;border-radius:22px;background:{G};font:400 15px/44px O;color:#8a8c9b;padding-left:18px">Сообщение</div>
    <div style="position:absolute;bottom:8px;left:128px;width:134px;height:5px;border-radius:3px;background:#fff"></div></div>'''

def shoot(page, html, w, h, out, scale=1, radius=0, quality=92):
    page.set_viewport_size({"width": w, "height": h})
    page.set_content(html); page.evaluate("document.fonts.ready")
    img = Image.open(io.BytesIO(page.screenshot(omit_background=True))).convert("RGBA")
    if out.suffix == ".webp": img.save(out, quality=quality, method=6)
    else: img.save(out)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    shoot(pg, card_front(), W, H, A/"card-front.webp")
    shoot(pg, card_front("color:#fff;filter:blur(1.4px)", False), W, H, A/"card-bump.webp")
    shoot(pg, card_back(), W, H, A/"card-back.webp")
    ctx = b.new_context(device_scale_factor=2.5); p2 = ctx.new_page()
    shoot(p2, screen(), PW, PH, A/"screen.webp")
    for s, n in [(512,"icon-512.png"),(192,"icon-192.png"),(180,"apple-touch-icon.png"),(48,"favicon-48.png")]:
        shoot(pg, f'{BASE}<div style="width:{s}px;height:{s}px;background:#07070b;display:grid;place-items:center">{mark("#E4233F",s*.68)}</div>', s, s, A/n)
    card_uri = "data:image/webp;base64," + base64.b64encode((A/"card-front.webp").read_bytes()).decode()
    shoot(pg, f'''{BASE}<div style="width:1200px;height:630px;position:relative;overflow:hidden;color:#fff;background:radial-gradient(50% 70% at 85% 30%,#4a0f22,transparent),radial-gradient(40% 60% at 60% 100%,#1d1658,transparent),#07070b">
      <div style="position:absolute;left:72px;top:70px;display:flex;gap:16px;align-items:center">{mark("#E4233F",56)}<span style="font:800 32px U">KRIVOE</span></div>
      <div style="position:absolute;left:72px;top:230px;font:700 54px/1.2 U">Рубли и крипта<br>в Telegram</div>
      <div style="position:absolute;left:72px;top:420px;font:400 25px O;color:#a4a6b5">СБП, переводы и обмен</div>
      <img src="{card_uri}" style="position:absolute;width:520px;right:-20px;top:170px;border-radius:30px;transform:rotate(-12deg);box-shadow:0 50px 90px #000"></div>''', 1200, 630, A/"og.png")
    b.close()

(A/"logo-mark.svg").write_text(mark())
(A/"favicon.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="#07070b"/>'
    f'<g transform="translate(8 10)" fill="#E4233F"><path d="{STEM}"/><path d="{ARM}"/><path d="{DOT}"/></g></svg>')

# полный логотип в кривых (не зависит от шрифтов)
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
f = instantiateVariableFont(TTFont(F/"unbounded-latin-wght-normal.woff2"), {"wght": 800})
gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
x, paths = 0, []
for ch in "KRIVOE":
    g = cmap[ord(ch)]; pen = SVGPathPen(gs); gs[g].draw(pen)
    paths.append(f'<path transform="translate({x} 0)" d="{pen.getCommands()}"/>'); x += gs[g].width + 30
cap = f["OS/2"].sCapHeight; sc = 56 / cap
word = "".join(paths)
(A/"logo.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {130+x*sc:.0f} 100"><g fill="#E4233F"><path d="{STEM}"/><path d="{ARM}"/><path d="{DOT}"/></g><g fill="#f1f2f6" transform="translate(122 78) scale({sc:.5f} {-sc:.5f})">{word}</g></svg>')
print("art ok")
