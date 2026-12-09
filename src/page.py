# Собирает site/index.html. Тексты и вопросы правятся здесь, затем: python3 build.py
import json, pathlib
SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
DOMAIN = "https://krivoe.example"
TITLE = "KRIVOE — счёт в Telegram: СБП, переводы и обмен криптовалют"
DESC = "KRIVOE: оплата по СБП, переводы и обмен USDT, Gram (бывший Toncoin), Bitcoin на рубли прямо в Telegram. Подключение Keeper (Tonkeeper) через TON Connect."

# id, название, подпись на заглушке (пока нет файла логотипа)
BANKS = [("sber","Сбер","Сб"),("tbank","Т-Банк","ТБ"),("alfa","Альфа-Банк","АБ"),("vtb","ВТБ","ВТБ"),("raiffeisen","Райффайзен Банк","РБ"),
 ("gazprombank","Газпромбанк","ГПБ"),("sovcombank","Совкомбанк","СКБ"),("rshb","Россельхозбанк","РСХ"),("psb","ПСБ","ПСБ"),("mtsbank","МТС Банк","МТС"),
 ("ozonbank","Озон Банк","ОБ"),("otpbank","ОТП Банк","ОТП"),("uralsib","Уралсиб","УС"),("akbars","Ак Барс Банк","АК"),("mkb","МКБ","МКБ")]

FAQ = [
 ("Нужно ли что-то устанавливать?", "Нет. KRIVOE открывается внутри Telegram на телефоне и компьютере."),
 ("Что значит анонимный счёт?", "Для входа достаточно аккаунта Telegram: на этом сайте нет анкет и регистрации. Платежи по СБП проходят через банки, а переводы в блокчейне видны всем, поэтому полной невидимости они не дают."),
 ("Какие валюты можно обменивать?", "Рубли, USDT (Tether), Gram, Bitcoin и Ethereum. Gram — это новое название Toncoin с 15 июня 2026 года, адреса и балансы при переименовании не менялись."),
 ("Какая комиссия за перевод в банк?", "4% от суммы перевода по СБП. Получателю приходит указанная вами сумма, комиссия списывается сверху: при переводе 1 000 ₽ спишется 1 040 ₽."),
 ("Как подключить Keeper (Tonkeeper)?", "Tonkeeper теперь называется Keeper. Нажмите «Подключить Keeper» и подтвердите запрос в кошельке. С компьютера можно отсканировать QR-код телефоном."),
 ("Получает ли KRIVOE мою сид-фразу?", "Нет. TON Connect передаёт только адрес кошелька, а каждую операцию вы подтверждаете сами. Никому не сообщайте сид-фразу, даже тем, кто представляется поддержкой."),
 ("Где увидеть курс обмена?", "Калькулятор на сайте показывает рыночный курс без комиссии. Итоговую сумму проверьте в боте перед подтверждением."),
]

def svg(d, s=22): return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>'
ARROW = svg('<path d="M7 17 17 7M8 7h9v9"/>', 18)
art = (SITE/"assets/logo-mark.svg").read_text()
MARK = art[art.index("<g"):art.rindex("</svg>")].replace('fill="#E4233F" opacity="1"', 'fill="currentColor"')
def mark(cls="mark"): return f'<svg class="{cls}" viewBox="0 0 104 100" aria-hidden="true">{MARK}</svg>'
logo = f'<a class="logo" href="#top" aria-label="KRIVOE, в начало">{mark()}<span>KRIVOE</span></a>'
NAV = [("card","Операции"),("banks","Переводы"),("app","Демо"),("exchange","Обмен"),("wallet","Кошелёк"),("faq","Вопросы")]
nav = "".join(f'<a href="#{i}">{t}</a>' for i,t in NAV)

# декоративный узор для блока СБП (не является настоящим QR-кодом)
import random; random.seed(7)
cells = "".join(f'<rect x="{x}" y="{y}" width=".82" height=".82" rx=".25"/>' for x in range(21) for y in range(21)
    if random.random()<.46 and not ((x<8 and y<8) or (x>12 and y<8) or (x<8 and y>12) or (7<x<13 and 7<y<13)))
eyes = "".join(f'<rect x="{x+.4}" y="{y+.4}" width="6.2" height="6.2" rx="1.8" fill="none" stroke="currentColor" stroke-width=".9"/><rect x="{x+2.1}" y="{y+2.1}" width="2.8" height="2.8" rx=".8"/>' for x,y in [(0,0),(14,0),(0,14)])
qr = f'<svg class="qr" viewBox="0 0 21 21" aria-hidden="true"><g fill="currentColor">{cells}{eyes}</g><g transform="translate(8.2 8.2) scale(.045)" fill="#E4233F">{MARK.replace("currentColor","#E4233F")}</g></svg>'

ld = [
 {"@context":"https://schema.org","@type":"Organization","name":"KRIVOE","url":DOMAIN+"/","logo":DOMAIN+"/assets/icon-512.png"},
 {"@context":"https://schema.org","@type":"WebSite","name":"KRIVOE","url":DOMAIN+"/","inLanguage":"ru-RU"},
 {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in FAQ]},
]

faq = "".join(f'''<div class="qa"><h3><button type="button" aria-expanded="false" aria-controls="a{i}" id="q{i}"><span>{q}</span><i aria-hidden="true"></i></button></h3>
<div class="qa-body" id="a{i}" role="region" aria-labelledby="q{i}"><div><p>{a}</p></div></div></div>''' for i,(q,a) in enumerate(FAQ))

def feature(i, t, p): return f'<li>{svg(i)}<div><h3>{t}</h3><p>{p}</p></div></li>'

def field(side, label, readonly):
    return f'''<div class="field" data-side="{side}">
  <label for="amt-{side}">{label}</label>
  <input id="amt-{side}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="14" placeholder="0" {"readonly tabindex='-1'" if readonly else "value='10000' aria-describedby='calc-error'"}>
  <div class="select" data-select="{side}"><button type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="Валюта: {label.lower()}"><span class="coin"></span><b></b>{svg('<path d="m7 10 5 5 5-5"/>',16)}</button><ul role="listbox" tabindex="-1" data-lenis-prevent></ul></div>
</div>'''

banks_json = json.dumps([{"id":i,"name":n,"short":s} for i,n,s in BANKS], ensure_ascii=False)
tiles = "".join(f'<li><button type="button" data-open-bank="{i}"><span class="bank-ic" data-logo="{i}">{s}</span><span>{n}</span></button></li>' for i,n,s in BANKS)

banks_section = f'''<section class="wrap block" id="banks">
  <div class="banks-head">
    <div><h2>Переводы в&nbsp;банки по&nbsp;СБП</h2><p class="lead">Комиссия 4% от суммы. Нажмите на банк, чтобы попробовать перевод в демо.</p></div>
    <form class="fee panel" novalidate autocomplete="off">
      <label for="fee-amount">Сумма перевода, ₽</label>
      <input id="fee-amount" type="text" inputmode="decimal" autocomplete="off" maxlength="10" value="10000">
      <dl><div><dt>Комиссия 4%</dt><dd id="fee-value">400 ₽</dd></div><div><dt>Спишется со счёта</dt><dd id="fee-total">10 400 ₽</dd></div></dl>
    </form>
  </div>
  <ul class="banks">{tiles}</ul>
  <p class="fine">Названия банков принадлежат их правообладателям и указаны, чтобы обозначить получателя перевода.</p>
</section>'''

phone = f'''<div class="phone-stage">
    <div class="phone-view" data-cursor="drag">
      <div class="scaler"><div class="device">
        <div class="layers" aria-hidden="true"></div>
        <div class="side-keys" aria-hidden="true"><i class="k1"></i><i class="k2"></i><i class="k3"></i><i class="k4"></i><i class="k5"></i></div>
        <div class="bottom-edge" aria-hidden="true"><span></span><b></b><span></span></div>
        <div class="front"><span class="speaker"></span><div class="glassbox"><div class="screen"></div></div><span class="glare"></span></div>
        <div class="rear" aria-hidden="true">
          <div class="cam"><i class="lens l1"></i><i class="lens l2"></i><i class="lens l3"></i><i class="flash"></i><i class="lidar"></i><i class="mic"></i></div>
          {mark("rear-logo")}<span class="rear-word">KRIVOE</span>
        </div>
      </div></div>
    </div>
    <div class="phone-tools">
      <button type="button" class="btn btn-ghost" data-flip>Повернуть телефон</button>
      <button type="button" class="btn btn-ghost" data-restart>Начать заново</button>
      <button type="button" class="btn btn-main" data-full>На весь экран</button>
    </div>
    <noscript><img src="assets/screen.webp" width="975" height="2110" alt="Бот KRIVOE в Telegram"></noscript>
  </div>'''

html = f'''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{DOMAIN}/">
<meta name="theme-color" content="#07070b">
<meta name="color-scheme" content="dark">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="website">
<meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="KRIVOE">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{DOMAIN}/">
<meta property="og:image" content="{DOMAIN}/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/favicon-48.png" sizes="48x48">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="assets/fonts/unbounded-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/onest-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/styles.css">
<link rel="stylesheet" href="assets/demo.css">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body id="top">
<a class="skip" href="#main">К содержимому</a>
<div class="progress" aria-hidden="true"></div>

<header class="bar">
  {logo}
  <nav aria-label="Разделы">{nav}</nav>
  <a class="btn btn-ghost bar-cta" data-bot href="#">Открыть в Telegram {ARROW}</a>
  <button class="burger" type="button" aria-label="Меню" aria-expanded="false" aria-controls="sheet"><i></i><i></i></button>
</header>
<div class="sheet" id="sheet" inert><nav aria-label="Меню">{nav}</nav><a class="btn btn-main" data-bot href="#">Открыть в Telegram {ARROW}</a></div>

<main id="main">
<section class="hero wrap">
  <div class="hero-copy">
    <h1>Рубли и&nbsp;криптовалюта на одном счёте в&nbsp;Telegram</h1>
    <p class="lead">Оплата по СБП, переводы и обмен Gram, USDT и других монет за несколько секунд. Вход через ваш аккаунт Telegram.</p>
    <div class="actions">
      <a class="btn btn-main" data-bot href="#">Открыть счёт {ARROW}</a>
      <a class="btn btn-ghost" href="#exchange">Рассчитать обмен</a>
    </div>
  </div>
  <div class="stage stage-card" data-scene="card" data-cursor="drag">
    <img class="poster" src="assets/card-front.webp" width="1280" height="807" alt="Банковская карта KRIVOE серебристого цвета с красным логотипом" draggable="false" fetchpriority="high">
    <p class="hint">{svg('<path d="M4 12a8 3.5 0 1 0 8-3.5M12 5v7M12 8.5 9.5 6M12 8.5 14.500 6"/>',18)}Потяните, чтобы повернуть</p>
  </div>
</section>

<div class="ticker" aria-label="Рыночные курсы"><div class="ticker-track"></div></div>

<section class="wrap block" id="card">
  <h2>Платежи, переводы и&nbsp;обмен</h2>
  <div class="ops">
    <article class="panel op-sbp">
      <div><h3>Оплата по СБП</h3><p>Пополняйте счёт из своего банка и платите по QR-коду в магазинах, где принимают СБП.</p></div>
      <div class="qr-box">{qr}<span class="scan"></span></div>
    </article>
    <article class="panel op-send">
      <h3>Переводы</h3><p>В банки по СБП с комиссией 4%, криптовалюту — на кошелёк.</p>
      <svg class="route" viewBox="0 0 320 120" aria-hidden="true"><defs><linearGradient id="rg" x1="0" x2="1"><stop stop-color="#E4233F"/><stop offset=".5" stop-color="#8157ff"/><stop offset="1" stop-color="#39b6ff"/></linearGradient></defs>
        <path id="rp" d="M26 92C90 92 80 22 160 30S224 100 294 30" fill="none" stroke="url(#rg)" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="26" cy="92" r="11" fill="#E4233F"/><circle cx="294" cy="30" r="11" fill="#39b6ff"/>
        <circle r="6" fill="#fff"><animateMotion dur="3.2s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".6 0 .3 1"><mpath href="#rp"/></animateMotion></circle></svg>
    </article>
    <article class="panel op-swap">
      <div><h3>Моментальный обмен</h3><p>Меняйте монеты между собой и на рубли внутри одного счёта.</p></div>
      <div class="coins" aria-hidden="true"><span class="coin" data-c="RUB">₽</span><span class="coin" data-c="USDT">₮</span><span class="coin" data-c="GRAM">G</span><span class="coin" data-c="BTC">₿</span><span class="coin" data-c="ETH">Ξ</span></div>
    </article>
  </div>
</section>

{banks_section}

<section class="wrap block split" id="app">
  <div class="split-copy">
    <h2>Попробуйте бота прямо здесь</h2>
    <p class="lead">Это рабочее демо: нажимайте кнопки, переводите и обменивайте. Деньги не списываются, данные никуда не отправляются.</p>
    <ul class="features">
      {feature('<path d="M12 5v14M5 12h14"/>', "Пополнение", "По СБП из любого банка-участника или переводом криптовалюты.")}
      {feature('<path d="M7 17 17 7M8 7h9v9"/>', "Перевод", "В банк по СБП с комиссией 4%. Сумму списания видно до подтверждения.")}
      {feature('<path d="M4 8h14l-4-4M20 16H6l4 4"/>', "Обмен", "Курс и итоговая сумма видны до подтверждения.")}
      {feature('<path d="M4 5h16v11H9l-5 4z"/>', "Поддержка", "Вопрос можно задать прямо из меню бота.")}
    </ul>
  </div>
  {phone}
</section>

<section class="wrap block split exchange" id="exchange">
  <div class="split-copy">
    <h2>Обмен валют</h2>
    <p class="lead">Рассчитайте сумму по текущему рыночному курсу.</p>
  </div>
  <form class="calc panel" novalidate autocomplete="off">
    {field("from","Отдаёте",False)}
    <button type="button" class="swap" aria-label="Поменять валюты местами">{svg('<path d="M8 4v14l-4-4M16 20V6l4 4"/>')}</button>
    {field("to","Получаете",True)}
    <p class="calc-error" id="calc-error" role="alert"></p>
    <p class="calc-rate" aria-live="polite">Загружаем курс…</p>
    <button class="btn btn-main" type="submit">Обменять в боте {ARROW}</button>
    <p class="fine">Рыночный курс CoinGecko без учёта комиссии. Итоговую сумму проверьте в боте.</p>
  </form>
</section>

<section class="wrap block split wallet" id="wallet">
  <div class="stage stage-mark" data-scene="mark" data-cursor="drag">
    <img class="poster" src="assets/logo-mark.svg" width="104" height="100" loading="lazy" alt="Логотип KRIVOE" draggable="false">
  </div>
  <div class="split-copy">
    <h2>Подключите Keeper</h2>
    <p class="lead">Свяжите кошелёк Keeper (бывший Tonkeeper) через TON Connect, чтобы пополнять счёт и выводить средства без копирования адресов.</p>
    <div class="actions" data-wallet="off">
      <button type="button" class="btn btn-main" data-connect="tonkeeper">Подключить Keeper</button>
      <button type="button" class="btn btn-ghost" data-connect="any">Другой кошелёк</button>
    </div>
    <div class="connected" hidden><span class="dot"></span><div><small>Кошелёк подключён</small><b></b></div><button type="button" class="btn btn-ghost" data-disconnect>Отключить</button></div>
    <p class="fine">{svg('<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',18)}Сид-фраза остаётся только у вас. KRIVOE её не спрашивает.</p>
  </div>
</section>

<section class="wrap block">
  <h2>Как открыть счёт</h2>
  <ol class="steps">
    <li><b>1</b><h3>Откройте бота</h3><p>Нажмите «Открыть в Telegram» и запустите KRIVOE.</p></li>
    <li><b>2</b><h3>Пополните счёт</h3><p>Переведите рубли по СБП или отправьте криптовалюту.</p></li>
    <li><b>3</b><h3>Пользуйтесь</h3><p>Платите, переводите и обменивайте в том же чате.</p></li>
  </ol>
</section>

<section class="wrap block faq" id="faq">
  <h2>Вопросы и&nbsp;ответы</h2>
  <div>{faq}</div>
</section>

<section class="wrap final panel">
  {mark("final-mark")}
  <h2>Откройте счёт в&nbsp;Telegram</h2>
  <a class="btn btn-main" data-bot href="#">Открыть KRIVOE {ARROW}</a>
</section>
</main>

<footer class="wrap">
  <div class="foot-row">{logo}<nav aria-label="Разделы внизу">{nav}</nav></div>
  <p class="fine">Операции с цифровой валютой связаны с риском потери средств. Информация на сайте не является офертой или инвестиционной рекомендацией.</p>
  <div class="giant" aria-hidden="true">KRIVOE</div>
  <p class="fine">© 2026 KRIVOE</p>
</footer>

<div class="demo-full" hidden><button type="button" aria-label="Закрыть демо">Закрыть демо</button></div>
<div class="toast" role="status" aria-live="polite"></div>
<div class="menu" role="menu" aria-label="Быстрые действия" hidden>
  <button type="button" role="menuitem" data-act="bot">Открыть в Telegram</button>
  <button type="button" role="menuitem" data-act="copy">Скопировать ссылку</button>
  <button type="button" role="menuitem" data-act="top">Наверх</button>
</div>
<div class="cursor" aria-hidden="true"><span class="cursor-ring"><em></em></span><span class="cursor-dot"></span></div>
<noscript><style>.qa-body{{grid-template-rows:1fr!important;visibility:visible!important}}</style></noscript>

<script src="config.js" defer></script>
<script src="assets/app.js" defer></script>
<script type="application/json" id="banks-data">{banks_json}</script>
<script src="assets/demo.js" defer></script>
<script src="assets/scene.js" defer></script>
</body>
</html>
'''
(SITE/"index.html").write_text(html)
(SITE/"robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {DOMAIN}/sitemap.xml\n")
(SITE/"sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>{DOMAIN}/</loc><lastmod>2026-12-08</lastmod></url>\n</urlset>\n')
(SITE/"site.webmanifest").write_text(json.dumps({"name":"KRIVOE","short_name":"KRIVOE","start_url":"/","display":"standalone","background_color":"#07070b","theme_color":"#07070b","lang":"ru",
  "icons":[{"src":"assets/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"assets/icon-512.png","sizes":"512x512","type":"image/png"}]}, ensure_ascii=False, indent=2))
(SITE/"tonconnect-manifest.json").write_text(json.dumps({"url":DOMAIN,"name":"KRIVOE","iconUrl":DOMAIN+"/assets/apple-touch-icon.png"}, indent=2))
