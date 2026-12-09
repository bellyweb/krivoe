import Lenis from 'lenis';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cfg = window.KRIVOE || {};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* уведомления вместо системных окон */
const toast = $('.toast');
let toastTimer;
function say(text) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3800);
}
window.krSay = say;

/* ссылки на бота */
function openBot(start) {
  if (!cfg.botUrl) return say('Ссылка на бота пока не указана (config.js)');
  const url = new URL(cfg.botUrl);
  if (start) url.searchParams.set('start', start);
  window.open(url, '_blank', 'noopener');
}
$$('[data-bot]').forEach(a => {
  if (cfg.botUrl) Object.assign(a, { href: cfg.botUrl, target: '_blank', rel: 'noopener' });
  else a.addEventListener('click', e => { e.preventDefault(); openBot(); });
});

/* плавная прокрутка */
let lenis;
if (fine && !calm) {
  lenis = window.krLenis = new Lenis({ autoRaf: true, lerp: .1, anchors: { offset: -20 } });
}
const toTop = () => lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });

const bar = $('.progress');
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* мобильное меню */
const burger = $('.burger'), sheet = $('.sheet');
function setSheet(open) {
  burger.setAttribute('aria-expanded', open);
  sheet.classList.toggle('open', open);
  sheet.inert = !open;
  document.documentElement.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => setSheet(!sheet.classList.contains('open')));
$$('a', sheet).forEach(a => a.addEventListener('click', () => setSheet(false)));
matchMedia('(min-width: 961px)').addEventListener('change', () => setSheet(false));

/* появление при прокрутке */
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px' });
$$('.block h2, .ops article, .calc, .banks, .final').forEach(el => { el.classList.add('reveal'); io.observe(el); });
$$('.steps').forEach(el => io.observe(el));

/* вопросы */
$$('.qa').forEach(qa => {
  const b = $('button', qa);
  b.addEventListener('click', () => {
    const open = qa.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
    setTimeout(() => lenis?.resize(), 520);
  });
});

/* свет на панелях и «магнитные» кнопки */
if (fine) {
  $$('.panel').forEach(p => p.addEventListener('pointermove', e => {
    const r = p.getBoundingClientRect();
    p.style.setProperty('--x', `${e.clientX - r.left}px`);
    p.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));
  if (!calm) $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', `${(e.clientX - r.left - r.width / 2) * .12}px`);
      b.style.setProperty('--my', `${(e.clientY - r.top - r.height / 2) * .2}px`);
    });
    b.addEventListener('pointerleave', () => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); });
  });
}

/* курсор */
if (fine && !calm) {
  const root = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring');
  document.documentElement.classList.add('has-cursor');
  let x = 0, y = 0, rx = 0, ry = 0, raf = 0;
  const loop = () => {
    rx += (x - rx) * .2; ry += (y - ry) * .2;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    raf = Math.abs(x - rx) + Math.abs(y - ry) > .1 ? requestAnimationFrame(loop) : 0;
  };
  addEventListener('pointermove', e => {
    x = e.clientX; y = e.clientY;
    if (!root.classList.contains('on')) { rx = x; ry = y; root.classList.add('on'); }
    dot.style.transform = `translate3d(${x}px,${y}px,0)`;
    if (!raf) raf = requestAnimationFrame(loop);
    const t = e.target;
    const drag = !!t.closest?.('[data-cursor=drag].ready, .phone-stage.ready [data-cursor=drag]') && !t.closest('.screen');
    const text = !!t.closest?.('input:not([readonly])');
    root.classList.toggle('drag', drag);
    root.classList.toggle('text', text);
    root.classList.toggle('link', !drag && !text && !!t.closest?.('a,button,[role=option],tc-root'));
    $('em', ring).textContent = drag ? 'крутить' : '';
  }, { passive: true });
  addEventListener('pointerdown', () => root.classList.add('down'));
  addEventListener('pointerup', () => root.classList.remove('down'));
  document.documentElement.addEventListener('mouseleave', () => root.classList.remove('on'));
}

/* своё контекстное меню */
const menu = $('.menu');
const hideMenu = () => { menu.hidden = true; };
addEventListener('contextmenu', e => {
  if (e.shiftKey || e.target.closest('input,a')) return;
  e.preventDefault();
  if (!fine) return;
  menu.hidden = false;
  menu.style.left = `${Math.min(e.clientX, innerWidth - menu.offsetWidth - 8)}px`;
  menu.style.top = `${Math.min(e.clientY, innerHeight - menu.offsetHeight - 8)}px`;
});
addEventListener('pointerdown', e => { if (!menu.contains(e.target)) hideMenu(); });
addEventListener('scroll', hideMenu, { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape') { hideMenu(); setSheet(false); } });
menu.addEventListener('click', e => {
  const act = e.target.dataset.act;
  hideMenu();
  if (act === 'bot') openBot();
  if (act === 'top') toTop();
  if (act === 'copy') navigator.clipboard?.writeText(location.href).then(() => say('Ссылка скопирована'), () => say('Не получилось скопировать ссылку'))
    ?? say('Не получилось скопировать ссылку');
});

/* курсы и калькулятор */
const COINS = {
  RUB: { name: 'Рубль', sign: '₽', digits: 2 },
  USDT: { name: 'Tether', sign: '₮', digits: 2, id: 'tether' },
  GRAM: { name: 'бывший TON', sign: 'G', digits: 4, id: 'the-open-network' },
  BTC: { name: 'Bitcoin', sign: '₿', digits: 8, id: 'bitcoin' },
  ETH: { name: 'Ethereum', sign: 'Ξ', digits: 6, id: 'ethereum' },
};
const rates = window.krRates = { RUB: 1 };
const changes = {};
const state = { from: 'RUB', to: 'USDT', ready: false, failed: false };
const money = (n, d = 2) => n.toLocaleString('ru-RU', { maximumFractionDigits: d });

const form = $('.calc'), input = $('#amt-from'), output = $('#amt-to');
const errorBox = $('.calc-error'), rateBox = $('.calc-rate');
const parse = v => Number(v.replace(/\s/g, '').replace(',', '.'));

function setError(text) {
  errorBox.textContent = text;
  const f = input.closest('.field');
  f.classList.remove('bad');
  input.setAttribute('aria-invalid', !!text);
  if (text) { void f.offsetWidth; f.classList.add('bad'); }
}

function calc() {
  const { from, to } = state;
  if (!rates[from] || !rates[to]) {
    output.value = '';
    output.placeholder = '—';
    rateBox.textContent = state.failed ? 'Курс сейчас недоступен. Точную сумму покажет бот.' : 'Загружаем курс…';
    return;
  }
  const k = rates[from] / rates[to];
  const n = parse(input.value);
  output.placeholder = '0';
  output.value = n > 0 ? money(n * k, COINS[to].digits) : '';
  const base = k < 1 ? [to, 1 / k, from] : [from, k, to];
  rateBox.textContent = `1 ${base[0]} ≈ ${money(base[1], COINS[base[2]].digits)} ${base[2]}`;
}

const selects = {};
$$('[data-select]').forEach(root => {
  const side = root.dataset.select, button = $('button', root), list = $('ul', root);
  let active = 0;
  const keys = Object.keys(COINS);
  list.innerHTML = keys.map(k => `<li role="option" id="${side}-${k}" data-v="${k}"><span class="coin" data-c="${k}">${COINS[k].sign}</span><b>${k}</b><small>${COINS[k].name}</small></li>`).join('');
  const items = $$('li', list);
  const render = () => {
    const v = state[side], c = $('.coin', button);
    c.dataset.c = v; c.textContent = COINS[v].sign;
    $('b', button).textContent = v;
    items.forEach(li => li.setAttribute('aria-selected', li.dataset.v === v));
  };
  const mark = i => {
    active = (i + items.length) % items.length;
    items.forEach((li, j) => li.classList.toggle('active', j === active));
    list.setAttribute('aria-activedescendant', items[active].id);
  };
  const open = on => {
    root.classList.toggle('open', on);
    button.setAttribute('aria-expanded', on);
    if (on) { mark(keys.indexOf(state[side])); list.focus({ preventScroll: true }); }
  };
  const pick = v => {
    const other = side === 'from' ? 'to' : 'from';
    if (state[other] === v) state[other] = state[side];
    state[side] = v;
    selects.from(); selects.to();
    open(false); button.focus({ preventScroll: true }); calc();
  };
  button.addEventListener('click', () => open(!root.classList.contains('open')));
  button.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); open(true); } });
  items.forEach((li, i) => {
    li.addEventListener('click', () => pick(li.dataset.v));
    li.addEventListener('pointermove', () => mark(i));
  });
  list.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(active + (e.key === 'ArrowDown' ? 1 : -1)); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(keys[active]); }
    if (e.key === 'Escape') { open(false); button.focus(); }
    if (e.key === 'Tab') open(false);
  });
  addEventListener('pointerdown', e => { if (!root.contains(e.target)) open(false); });
  selects[side] = render;
});
selects.from(); selects.to();

input.addEventListener('input', () => {
  const clean = input.value.replace(/[^\d.,\s]/g, '').replace(/\./g, ',').replace(/(,.*?),+/g, '$1');
  const bad = clean !== input.value.replace(/\./g, ',');
  input.value = clean;
  setError(bad ? 'Можно вводить только цифры и запятую' : '');
  calc();
});
$('.swap').addEventListener('click', e => {
  [state.from, state.to] = [state.to, state.from];
  const b = e.currentTarget;
  b.style.rotate = `${(b.turn = (b.turn || 0) + 180)}deg`;
  selects.from(); selects.to(); calc();
});
form.addEventListener('submit', e => {
  e.preventDefault();
  const n = parse(input.value);
  if (!input.value.trim()) { setError('Введите сумму'); input.focus(); return; }
  if (!(n > 0)) { setError('Сумма должна быть больше нуля'); input.focus(); return; }
  setError('');
  openBot(`ex_${state.from}_${state.to}_${String(n).replace('.', '-')}`);
});

function ticker() {
  const html = Object.entries(COINS).filter(([k]) => k !== 'RUB').map(([k, c]) => {
    const colors = { USDT: '#26c79a', GRAM: '#39b6ff', BTC: '#f09a2a', ETH: '#8b6cff' };
    const ch = changes[k];
    const price = rates[k] ? `<b>${money(rates[k], 2)} ₽</b>` : `<b>${c.name}</b>`;
    const delta = Number.isFinite(ch) ? `<span style="padding:0;color:${ch >= 0 ? '#26c79a' : '#ff6b80'}">${ch >= 0 ? '+' : '−'}${money(Math.abs(ch), 1)}%</span>` : '';
    return `<span style="--c:${colors[k]}"><i></i>${k} ${price}${delta}</span>`;
  }).join('') + '<span style="--c:#e4233f"><i></i>Оплата и пополнение по СБП</span>';
  $('.ticker-track').innerHTML = html.repeat(6);
}
ticker();

async function loadRates() {
  try {
    const ids = Object.values(COINS).map(c => c.id).filter(Boolean).join();
    const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=rub&include_24hr_change=true`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    for (const [k, c] of Object.entries(COINS)) {
      if (data[c.id]?.rub) { rates[k] = data[c.id].rub; changes[k] = data[c.id].rub_24h_change; }
    }
    state.failed = Object.keys(rates).length < 2;
  } catch {
    // старый курс не показываем как свежий
    for (const k of Object.keys(rates)) if (k !== 'RUB') { delete rates[k]; delete changes[k]; }
    state.failed = true;
  }
  ticker(); calc();
}
calc();
loadRates();
setInterval(() => { if (!document.hidden) loadRates(); }, 90_000);

/* комиссия за перевод и логотипы банков */
const feeInput = $('#fee-amount');
const feeCalc = () => {
  const n = parse(feeInput.value) || 0, fee = Math.round(n * 4) / 100;
  $('#fee-value').textContent = `${money(fee)} ₽`;
  $('#fee-total').textContent = `${money(n + fee)} ₽`;
};
feeInput.addEventListener('input', () => { feeInput.value = feeInput.value.replace(/[^\d,.\s]/g, '').replace(/\./g, ','); feeCalc(); });
$('.fee').addEventListener('submit', e => e.preventDefault());
feeCalc();
$$('[data-logo]').forEach(el => {
  const src = cfg.bankLogos?.[el.dataset.logo];
  if (!src) return;
  const img = Object.assign(new Image(), { src, alt: '' });
  el.classList.add('logo-file'); el.replaceChildren(img);
});

/* TON Connect: библиотека загружается только по нажатию */
let tonPromise;
function loadTon() {
  return tonPromise ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'assets/tonconnect.js';
    s.onload = () => ok(window.krTon);
    s.onerror = () => { tonPromise = null; s.remove(); fail(); };
    document.head.append(s);
  });
}
const walletOff = $('[data-wallet]'), walletOn = $('.connected');
window.krWallet = address => {
  walletOff.hidden = !!address;
  walletOn.hidden = !address;
  if (address) $('b', walletOn).textContent = `${address.slice(0, 5)}…${address.slice(-5)}`;
};
$$('[data-connect]').forEach(b => b.addEventListener('click', async () => {
  if (location.protocol !== 'https:') return say('Подключение кошелька заработает после размещения сайта на домене с HTTPS');
  b.disabled = true;
  try { await (await loadTon()).connect(b.dataset.connect); }
  catch { say('Не удалось открыть подключение. Проверьте интернет и попробуйте ещё раз.'); }
  b.disabled = false;
}));
$('[data-disconnect]').addEventListener('click', async () => {
  try { await (await loadTon()).disconnect(); } catch { say('Не удалось отключить кошелёк. Попробуйте ещё раз.'); }
});
// восстановить ранее подключённый кошелёк
try { if (location.protocol === 'https:' && localStorage.getItem('ton-connect-storage_bridge-connection')) loadTon().catch(() => {}); } catch {}
