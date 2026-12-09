// Интерактивное демо бота. Всё происходит только в браузере: деньги не двигаются, данные не отправляются.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const fmt = (n, d = 2) => n.toLocaleString('ru-RU', { maximumFractionDigits: d });
const rub = n => `${fmt(n)} ₽`;
const cfg = window.KRIVOE || {};
const BANKS = JSON.parse($('#banks-data').textContent);
const FEE = 0.04;
const feeOf = a => Math.round(a * FEE * 100) / 100;

const root = $('.phone-stage');
const screen = $('.screen');
const MARK = `<svg viewBox="0 0 104 100" aria-hidden="true">${$('.logo .mark').innerHTML}</svg>`;

const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  back: I('<path d="M15 5l-7 7 7 7"/>'), clip: I('<path d="M20 11.500 12 19.500a5 5 0 0 1-7-7l9-9a3.300 3.300 0 0 1 4.700 4.700l-9 9a1.700 1.700 0 0 1-2.400-2.400l8-8"/>'),
  sticker: I('<path d="M21 12a9 9 0 1 1-9-9c0 6 3 9 9 9z"/><path d="M12 3a9 9 0 0 1 9 9"/>'), mic: I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  send: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4.500 19 12h-4.500v7.500h-5V12H5z"/></svg>', down: I('<path d="m6 9 6 6 6-6"/>'),
  reply: I('<path d="M9 7 4 12l5 5M4 12h9a7 7 0 0 1 7 7"/>'), copy: I('<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  trash: I('<path d="M4 7h16M10 3h4M6 7l1 13h10l1-13"/>'), x: I('<path d="M6 6l12 12M18 6 6 18"/>'), search: I('<circle cx="11" cy="11" r="6.500"/><path d="m20 20-4.200-4.200"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'), out: I('<path d="M7 17 17 7M8 7h9v9"/>'), swap: I('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'),
  user: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>'), clock: I('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'),
  help: I('<path d="M4 5h16v11H9l-5 4z"/>'), wallet: I('<path d="M3 7h18v13H3zM3 7l13-4v4M16 14h2"/>'), bell: I('<path d="M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>'),
  del: I('<path d="M9 5h11v14H9l-6-7zM12 9l6 6M18 9l-6 6"/>'), image: I('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m4 18 5-6 4 4 3-3 4 5"/>'),
  file: I('<path d="M7 3h7l5 5v13H7zM14 3v5h5"/>'), pin: I('<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/>'),
};
const ticks = '<svg class="ticks" viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m1 6 3 3 7-8M8 8.500l.600.500 7-8"/></svg>';

const bankIcon = (b, cls = '') => cfg.bankLogos?.[b.id]
  ? `<span class="bank-ic logo-file ${cls}"><img src="${cfg.bankLogos[b.id]}" alt=""></span>`
  : `<span class="bank-ic ${cls}">${b.short}</span>`;

/* ---------- состояние ---------- */
const START = () => ({ bal: { RUB: 24500, USDT: 120, GRAM: 35, BTC: 0, ETH: 0 }, history: [], wallet: false, started: false, muted: false });
let S = START();
let epoch = 0; // растёт при сбросе, чтобы отменять отложенные ответы
const now = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

/* ---------- каркас экрана ---------- */
screen.innerHTML = `
<div class="sb"><span class="sb-time"></span><span class="island"><i></i></span><span class="sb-right">
  <svg viewBox="0 0 18 12" fill="currentColor"><rect y="8" width="3" height="4" rx="1"/><rect x="5" y="5.500" width="3" height="6.500" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" width="3" height="12" rx="1"/></svg>
  <b>LTE</b><span class="battery"><i></i></span></span></div>

<section class="view v-chats" inert>
  <header class="list-head"><h4>Чаты</h4><label class="tg-search">${ICON.search}<input type="text" placeholder="Поиск" autocomplete="off" aria-label="Поиск по чатам"></label></header>
  <ul class="chat-list" data-lenis-prevent></ul>
</section>

<section class="view v-chat on">
  <div class="wall"></div>
  <div class="msgs" data-lenis-prevent aria-live="polite"></div>
  <header class="chat-head">
    <button type="button" class="glass round" data-go="chats" aria-label="Назад к списку чатов">${ICON.back}<em>2</em></button>
    <button type="button" class="glass title" data-go="profile"><b>KRIVOE</b><small>бот</small></button>
    <button type="button" class="avatar" data-go="profile" aria-label="Профиль бота">${MARK}</button>
  </header>
  <button type="button" class="glass round to-bottom" aria-label="К последним сообщениям">${ICON.down}</button>
  <footer class="composer">
    <div class="reply-bar" hidden>${ICON.reply}<div><b></b><span></span></div><button type="button" aria-label="Отменить ответ">${ICON.x}</button></div>
    <button type="button" class="start-btn">ЗАПУСТИТЬ</button>
    <form class="input-row" novalidate autocomplete="off" hidden>
      <button type="button" class="glass round" data-attach aria-label="Прикрепить">${ICON.clip}</button>
      <div class="glass field-pill"><button type="button" class="menu-chip">☰ Меню</button><input type="text" placeholder="Сообщение" maxlength="200" aria-label="Сообщение боту" enterkeyhint="send"><button type="button" data-emoji aria-label="Эмодзи">${ICON.sticker}</button></div>
      <button type="submit" class="glass round send-btn" aria-label="Отправить">${ICON.mic}</button>
    </form>
    <div class="commands" hidden></div>
    <div class="emoji" hidden></div>
  </footer>
</section>

<section class="view v-profile" inert>
  <button type="button" class="glass round prof-back" data-go="chat" aria-label="Назад">${ICON.back}</button>
  <div class="prof-body" data-lenis-prevent>
    <div class="prof-ava">${MARK}</div><h4>KRIVOE</h4><small>бот</small>
    <div class="prof-actions">
      <button type="button" data-go="chat">${ICON.help}<span>Чат</span></button>
      <button type="button" data-mute>${ICON.bell}<span>Звук</span></button>
      <button type="button" data-reset>${ICON.trash}<span>Сбросить</span></button>
    </div>
    <div class="group"><p><small>о боте</small>Счёт в Telegram: СБП, переводы в банки и обмен криптовалют.</p></div>
    <div class="group"><p class="row"><span>Комиссия за перевод в банк</span><b>4%</b></p><p class="row"><span>Режим</span><b>демо</b></p></div>
  </div>
</section>

<div class="shade" hidden></div>
<div class="mini" hidden role="dialog" aria-label="Мини-приложение KRIVOE">
  <header><button type="button" class="mini-back"></button><div><b>KRIVOE</b><small>демо — деньги не списываются</small></div><button type="button" class="mini-x" aria-label="Закрыть">${ICON.x}</button></header>
  <div class="mini-body" data-lenis-prevent></div>
  <p class="mini-error" role="alert"></p>
  <button type="button" class="main-btn"></button>
</div>
<div class="action-sheet" hidden></div>
<div class="ctx" hidden></div>
<div class="tg-toast" role="status"></div>
<span class="home" aria-hidden="true"></span>`;

const msgs = $('.msgs', screen), input = $('.input-row input', screen), form = $('.input-row', screen);
const startBtn = $('.start-btn', screen), shade = $('.shade', screen);

function clock() { $('.sb-time', screen).textContent = now(); }
clock(); setInterval(clock, 15000);

let toastT;
function toast(text) {
  const t = $('.tg-toast', screen);
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------- экраны ---------- */
function go(name) {
  closeOverlays();
  const order = ['chats', 'chat', 'profile'];
  for (const n of order) {
    const v = $(`.v-${n}`, screen);
    v.classList.toggle('on', n === name);
    v.classList.toggle('left', order.indexOf(n) < order.indexOf(name));
    v.inert = n !== name;
  }
  if (name === 'chats') renderChats();
}

// текст сообщения одной строкой, с пробелами между блоками
const plain = m => { const out = []; const walk = n => n.nodeType === 3 ? out.push(n.textContent) : n.classList?.contains('stamp') || n.childNodes.forEach(walk); walk($('.text', m) || m); return out.join(' ').replace(/\s+/g, ' ').trim(); };

function renderChats(q = '') {
  const last = $$('.msg:not(.gone)', msgs).pop();
  const chats = [
    { name: 'KRIVOE', text: last ? plain(last).slice(0, 60) : 'Нажмите, чтобы открыть бота', time: last ? now() : '', bot: true },
    { name: 'Избранное', text: 'Список покупок', time: 'пн', letter: '★', c: '#2f8cd8' },
    { name: 'Пример: семья', text: 'Буду к восьми', time: 'вс', letter: 'С', c: '#7a62d3' },
    { name: 'Пример: работа', text: 'Созвон перенесли на завтра', time: 'пт', letter: 'Р', c: '#3a9d6e' },
  ].filter(c => c.name.toLowerCase().includes(q.toLowerCase()));
  $('.chat-list', screen).innerHTML = chats.map(c => `<li><button type="button" ${c.bot ? 'data-go="chat"' : 'data-other'}>
    <span class="ava" ${c.c ? `style="background:${c.c}"` : ''}>${c.bot ? MARK : c.letter}</span>
    <span class="meta"><b>${c.name}</b><span>${esc(c.text || '')}</span></span><time>${c.time}</time></button></li>`).join('')
    || '<li class="empty">Ничего не найдено</li>';
}
$('.tg-search input', screen).addEventListener('input', e => renderChats(e.target.value));

/* ---------- сообщения ---------- */
const nearBottom = () => msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80;
const bottom = (smooth = true) => msgs.scrollTo({ top: msgs.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
msgs.addEventListener('scroll', () => $('.to-bottom', screen).classList.toggle('show', !nearBottom() && msgs.scrollHeight > msgs.clientHeight), { passive: true });
$('.to-bottom', screen).addEventListener('click', () => bottom());

function keyboard(rows) {
  if (!rows) return '';
  return `<div class="kb">${rows.map(r => `<div>${r.map(b =>
    `<button type="button" data-a="${b.a}" class="${b.k || ''}">${b.i ? ICON[b.i] : ''}<span>${b.t}</span></button>`).join('')}</div>`).join('')}</div>`;
}
function addMsg({ from = 'bot', html, kb, banner, reply }) {
  const m = el(`<div class="msg ${from}"><div class="bubble">
    ${banner ? `<div class="banner">${MARK}<b>KRIVOE</b></div>` : ''}
    ${reply ? `<div class="quote">${esc(reply)}</div>` : ''}
    <div class="text">${html}</div><span class="time">${now()}${from === 'me' ? ticks : ''}</span></div>${keyboard(kb)}</div>`);
  msgs.append(m);
  requestAnimationFrame(() => bottom());
  return m;
}
function editMsg(m, html, kb) {
  const text = $('.text', m);
  text.innerHTML = html;
  $('.kb', m)?.remove();
  if (kb) m.append(el(keyboard(kb)));
  m.classList.remove('edited'); void m.offsetWidth; m.classList.add('edited');
  if (!$('.time i', m)) $('.time', m).prepend(el('<i>изменено </i>'));
  if (m === msgs.lastElementChild) requestAnimationFrame(() => bottom());
}
async function botSays(opts, delay = 650) {
  const e = epoch, sub = $('.chat-head small', screen);
  sub.innerHTML = '<span class="typing">печатает<i></i><i></i><i></i></span>';
  await wait(delay);
  if (e !== epoch) return;
  sub.textContent = 'бот';
  return addMsg(opts);
}

/* ---------- сценарии бота ---------- */
const balanceBlock = () => `<blockquote><small>Баланс</small><strong>${rub(S.bal.RUB)}</strong>
  <span>${fmt(S.bal.USDT)} USDT &nbsp; ${fmt(S.bal.GRAM, 4)} GRAM${S.bal.BTC ? ` &nbsp; ${fmt(S.bal.BTC, 8)} BTC` : ''}${S.bal.ETH ? ` &nbsp; ${fmt(S.bal.ETH, 6)} ETH` : ''}</span></blockquote>`;
const homeText = () => `<b>Ваш счёт открыт</b>${balanceBlock()}`;
const homeKb = () => [
  [{ t: 'Пополнить по СБП', a: 'topup', i: 'plus', k: 'red' }],
  [{ t: 'Перевести в банк', a: 'transfer', i: 'out' }],
  [{ t: 'Обменять', a: 'exchange', i: 'swap' }, { t: 'История', a: 'history', i: 'clock' }],
  [{ t: 'Профиль', a: 'me', i: 'user' }, { t: 'Поддержка', a: 'support', i: 'help' }],
  [{ t: S.wallet ? 'Keeper подключён' : 'Подключить Keeper', a: 'wallet', i: 'wallet', k: 'blue' }],
];
const BACK = [[{ t: '‹ Назад', a: 'home' }]];
const profileText = () => `<b>Профиль</b><br>ID: демо-0001<br>Кошелёк: ${S.wallet ? 'подключён (демо)' : 'не подключён'}${balanceBlock()}`;
const historyText = () => S.history.length
  ? `<b>Демо-операции</b>${S.history.slice(-5).reverse().map(h => `<blockquote><span>${h.time} · ${h.title}</span><strong>${h.sum}</strong></blockquote>`).join('')}`
  : '<b>История</b><br>Операций пока нет. Сделайте демо-перевод или обмен.';
const supportKb = [
  [{ t: 'Какая комиссия?', a: 'q-fee' }], [{ t: 'Как перевести в банк?', a: 'q-how' }], [{ t: 'Безопасность кошелька', a: 'q-safe' }], ...BACK,
];
const ANSWERS = {
  'q-fee': `Перевод в банк по СБП — комиссия <b>4%</b> от суммы. Пример: при переводе ${rub(1000)} спишется ${rub(1040)}.`,
  'q-how': 'Нажмите «Перевести в банк», выберите банк и получателя, введите сумму и подтвердите.',
  'q-safe': 'KRIVOE не спрашивает сид-фразу. Никому её не сообщайте.',
};

async function start() {
  if (S.started) return;
  S.started = true;
  $('.intro', msgs)?.remove();
  startBtn.hidden = true; form.hidden = false;
  addMsg({ from: 'me', html: '/start' });
  await botSays({ banner: true, html: homeText(), kb: homeKb() });
}
function intro() {
  msgs.innerHTML = `<div class="day">Сегодня</div><div class="intro"><div class="banner">${MARK}<b>KRIVOE</b></div><b>Что умеет этот бот?</b><p>Пополнение по СБП, переводы в банки и обмен криптовалют. Это демонстрация: деньги не списываются.</p></div>`;
  startBtn.hidden = false; form.hidden = true;
}
startBtn.addEventListener('click', start);

async function action(a, msg, button) {
  if (a === 'transfer') return openTransfer();
  if (a === 'topup') return openTopup();
  if (a === 'exchange') return openExchange();
  if (a === 'wallet') return openWallet();
  button.classList.add('loading');
  const e = epoch;
  await wait(320);
  if (e !== epoch) return;
  if (a === 'home') editMsg(msg, homeText(), homeKb());
  else if (a === 'me') editMsg(msg, profileText(), BACK);
  else if (a === 'history') editMsg(msg, historyText(), BACK);
  else if (a === 'support') editMsg(msg, '<b>Поддержка</b><br>Выберите вопрос.', supportKb);
  else if (ANSWERS[a]) editMsg(msg, `<b>Поддержка</b><br>${ANSWERS[a]}`, supportKb);
}

const COMMANDS = [['/start', 'главное меню'], ['/balance', 'баланс'], ['/transfer', 'перевод в банк'], ['/topup', 'пополнить по СБП'], ['/exchange', 'обмен'], ['/help', 'поддержка']];
async function command(text) {
  const t = text.toLowerCase().split(' ')[0];
  if (t === '/start') return botSays({ banner: true, html: homeText(), kb: homeKb() });
  if (t === '/balance') return botSays({ html: homeText(), kb: BACK });
  if (t === '/transfer') { await wait(300); return openTransfer(); }
  if (t === '/topup') { await wait(300); return openTopup(); }
  if (t === '/exchange') { await wait(300); return openExchange(); }
  if (t === '/help') return botSays({ html: '<b>Поддержка</b><br>Выберите вопрос.', kb: supportKb });
  return botSays({ html: 'В демо бот понимает команды из меню. Начните с /start.', kb: [[{ t: 'Главное меню', a: 'home' }]] });
}

/* ---------- ввод ---------- */
let replyTo = '';
function setReply(text) {
  replyTo = text;
  const bar = $('.reply-bar', screen);
  bar.hidden = !text;
  if (text) { $('b', bar).textContent = 'Ответ'; $('span', bar).textContent = text; input.focus({ preventScroll: true }); }
}
$('.reply-bar button', screen).addEventListener('click', () => setReply(''));
const syncSend = () => {
  const b = $('.send-btn', screen), has = !!input.value.trim();
  if (b.classList.contains('has') !== has) { b.classList.toggle('has', has); b.innerHTML = has ? ICON.send : ICON.mic; }
};
input.addEventListener('input', syncSend);
function send(text) {
  addMsg({ from: 'me', html: esc(text), reply: replyTo });
  setReply('');
  command(text);
}
form.addEventListener('submit', e => {
  e.preventDefault();
  const text = input.value.trim();
  closePanels();
  if (!text) return toast('Голосовые сообщения в демо отключены');
  input.value = ''; syncSend(); send(text);
});

const cmds = $('.commands', screen), emoji = $('.emoji', screen);
cmds.innerHTML = COMMANDS.map(([c, d]) => `<button type="button" data-cmd="${c}"><b>${c}</b><span>${d}</span></button>`).join('');
emoji.innerHTML = ['👍', '❤️', '🔥', '🎉', '😂', '😍', '🤝', '💸', '💳', '🚀', '👀', '🙏', '😎', '🤔', '✅', '👋'].map(e => `<button type="button" data-e="${e}">${e}</button>`).join('');
const closePanels = () => { cmds.hidden = true; emoji.hidden = true; };
$('.menu-chip', screen).addEventListener('click', () => { emoji.hidden = true; cmds.hidden = !cmds.hidden; });
$('[data-emoji]', screen).addEventListener('click', () => { cmds.hidden = true; emoji.hidden = !emoji.hidden; });

/* ---------- шторка вложений и меню сообщения ---------- */
const sheet = $('.action-sheet', screen), ctx = $('.ctx', screen);
function closeOverlays() {
  closePanels();
  sheet.hidden = ctx.hidden = true;
  closeMini();
  shade.hidden = true;
  $('.msg.held', msgs)?.classList.remove('held');
}
$('[data-attach]', screen).addEventListener('click', () => {
  closePanels();
  sheet.innerHTML = `<div class="att">${[['image', 'Галерея'], ['file', 'Файл'], ['pin', 'Геопозиция'], ['wallet', 'Кошелёк']].map(([i, t]) => `<button type="button" data-att="${i}">${ICON[i]}<span>${t}</span></button>`).join('')}</div><button type="button" class="cancel">Отмена</button>`;
  sheet.hidden = shade.hidden = false;
});
sheet.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  closeOverlays();
  if (b.dataset.att === 'wallet') openWallet();
  else if (b.dataset.att) toast('Вложения в демо отключены');
});
shade.addEventListener('click', closeOverlays);

function openCtx(m) {
  closePanels();
  m.classList.add('held');
  ctx.innerHTML = `<button type="button" data-c="reply">Ответить${ICON.reply}</button><button type="button" data-c="copy">Копировать${ICON.copy}</button><button type="button" data-c="del" class="danger">Удалить${ICON.trash}</button>`;
  ctx.hidden = shade.hidden = false;
  const s = screen.getBoundingClientRect(), r = $('.bubble', m).getBoundingClientRect(), k = s.width / screen.offsetWidth || 1;
  const below = (r.bottom - s.top) / k + 8;
  ctx.style.top = `${Math.max(110, Math.min(below, screen.offsetHeight - 190))}px`;
  ctx.style.left = m.classList.contains('me') ? 'auto' : '14px';
  ctx.style.right = m.classList.contains('me') ? '14px' : 'auto';
  ctx.msg = m;
}
ctx.addEventListener('click', e => {
  const b = e.target.closest('button'), m = ctx.msg;
  if (!b) return;
  const text = plain(m);
  closeOverlays();
  if (b.dataset.c === 'reply') setReply(text.slice(0, 60));
  if (b.dataset.c === 'copy') (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(() => toast('Текст скопирован'), () => toast('Не удалось скопировать'));
  if (b.dataset.c === 'del') { m.classList.add('gone'); setTimeout(() => m.remove(), 300); }
});
let hold;
msgs.addEventListener('pointerdown', e => {
  const m = e.target.closest('.msg');
  if (!m || e.target.closest('button')) return;
  const x = e.clientX, y = e.clientY;
  const cancel = ev => { if (ev.type === 'pointermove' && Math.hypot(ev.clientX - x, ev.clientY - y) < 8) return; clearTimeout(hold); off(); };
  const off = () => ['pointermove', 'pointerup', 'pointercancel'].forEach(t => removeEventListener(t, cancel));
  clearTimeout(hold);
  hold = setTimeout(() => { openCtx(m); off(); }, 450);
  ['pointermove', 'pointerup', 'pointercancel'].forEach(t => addEventListener(t, cancel));
});
screen.addEventListener('contextmenu', e => {
  if (e.target.closest('input')) return;
  e.preventDefault(); e.stopPropagation();
  clearTimeout(hold);
  const m = e.target.closest('.msg');
  if (m) openCtx(m);
});

/* ---------- общий обработчик нажатий ---------- */
screen.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.go) return go(b.dataset.go);
  if (b.hasAttribute('data-other')) return toast('В демо открывается только чат KRIVOE');
  if (b.hasAttribute('data-mute')) { S.muted = !S.muted; $('span', b).textContent = S.muted ? 'Без звука' : 'Звук'; return toast(S.muted ? 'Уведомления выключены' : 'Уведомления включены'); }
  if (b.hasAttribute('data-reset')) return reset();
  if (b.dataset.cmd) { closePanels(); return S.started ? send(b.dataset.cmd) : start(); }
  if (b.dataset.e) { input.value += b.dataset.e; return syncSend(); }
  if (b.dataset.a) return action(b.dataset.a, b.closest('.msg'), b);
});

/* ---------- мини-приложение ---------- */
const mini = $('.mini', screen), body = $('.mini-body', mini), mainBtn = $('.main-btn', mini), backBtn = $('.mini-back', mini), errBox = $('.mini-error', mini);
let flow = null; // { steps, i, data, busy }
function openMini(steps, data = {}) {
  if (!S.started) { S.started = true; $('.intro', msgs)?.remove(); startBtn.hidden = true; form.hidden = false; }
  closeOverlays();
  go('chat');
  flow = { steps, i: 0, data, busy: false };
  mini.hidden = shade.hidden = false;
  step();
}
function closeMini() { mini.hidden = true; flow = null; }
function fail(text) {
  errBox.textContent = text;
  body.classList.remove('bad'); void body.offsetWidth; if (text) body.classList.add('bad');
}
function step() {
  const s = flow.steps[flow.i];
  fail('');
  body.className = 'mini-body';
  body.scrollTop = 0;
  backBtn.innerHTML = flow.i && !s.final ? `${ICON.back}Назад` : 'Закрыть';
  s.render(body, flow.data);
  mainBtn.hidden = !s.button;
  mainBtn.textContent = s.button || '';
  mainBtn.classList.remove('loading');
}
const next = () => { flow.i++; step(); };
backBtn.addEventListener('click', () => {
  if (flow?.busy) return;
  if (flow && flow.i && !flow.steps[flow.i].final) { flow.i--; step(); } else closeOverlays();
});
$('.mini-x', mini).addEventListener('click', closeOverlays);
mainBtn.addEventListener('click', async () => {
  if (!flow || flow.busy) return;
  const s = flow.steps[flow.i];
  const error = s.check?.(flow.data);
  if (error) return fail(error);
  if (s.run) {
    const current = flow;
    current.busy = true; mainBtn.classList.add('loading');
    await wait(1300);
    if (flow !== current) return; // окно закрыли раньше
    const problem = s.run(current.data);
    current.busy = false;
    if (problem) { mainBtn.classList.remove('loading'); return fail(problem); }
    return next();
  }
  if (s.final) { const d = flow.data; closeOverlays(); return s.done?.(d); }
  next();
});

/* клавиатура суммы */
function keypad(box, d, onChange) {
  const pad = el(`<div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'].map(k => `<button type="button" data-k="${k}">${k === 'del' ? ICON.del : k}</button>`).join('')}</div>`);
  pad.addEventListener('click', e => {
    const k = e.target.closest('button')?.dataset.k;
    if (k) press(d, k, onChange);
  });
  box.append(pad);
  box.dataset.keys = '1';
}
function press(d, k, onChange) {
  let v = d.raw || '';
  const max = d.decimals ?? 2;
  if (k === 'del') v = v.slice(0, -1);
  else if (k === ',') { if (!v.includes(',') && max) v = (v || '0') + ','; }
  else if (v === '0') v = k;
  else if ((v.split(',')[1]?.length ?? 0) < (v.includes(',') ? max : 99) && v.replace(',', '').length < 10) v += k;
  d.raw = v; d.amount = Number(v.replace(',', '.')) || 0;
  fail(''); onChange();
}
addEventListener('keydown', e => {
  if (!flow || !body.dataset.keys || e.target.closest?.('input')) return;
  if (!screen.contains(document.activeElement)) return;
  const k = e.key === 'Backspace' ? 'del' : e.key === '.' ? ',' : e.key;
  if (/^(\d|,|del)$/.test(k)) { e.preventDefault(); $(`.keypad [data-k="${k}"]`, body)?.click(); }
});
screen.addEventListener('keydown', e => { if (e.key === 'Escape') closeOverlays(); });
const shown = d => d.raw ? d.raw.replace(/^\d+/, n => Number(n).toLocaleString('ru-RU')) : '0';
const clearKeys = () => delete body.dataset.keys;

const done = (title, note) => ({
  final: true, button: 'Готово',
  render: box => { clearKeys(); box.innerHTML = `<div class="ok"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="36"/><path d="m24 41 11 11 22-23"/></svg><h5>${title}</h5><p>${note}</p><span class="stamp">ДЕМО · деньги не отправлялись</span></div>`; },
});
const record = (title, sum) => S.history.push({ title, sum, time: now() });
const report = text => () => botSays({ html: `<span class="stamp">ДЕМО · это не чек</span><br>${text}${balanceBlock()}`, kb: [[{ t: 'Главное меню', a: 'home' }]] }, 450);

/* перевод в банк */
const PEOPLE = [['Алексей П.', '+7 900 000-00-01'], ['Мария К.', '+7 900 000-00-02'], ['Игорь С.', '+7 900 000-00-03']];
const bankStep = (title) => ({
  render(box, d) {
    clearKeys();
    box.innerHTML = `<h5>${title}</h5><label class="tg-search">${ICON.search}<input type="text" placeholder="Название банка" autocomplete="off" aria-label="Поиск банка"></label><ul class="rows"></ul>`;
    const list = $('.rows', box);
    const draw = q => {
      list.innerHTML = BANKS.filter(b => b.name.toLowerCase().includes(q.toLowerCase().trim()))
        .map(b => `<li><button type="button" data-bank="${b.id}">${bankIcon(b)}<span><b>${b.name}</b><small>по СБП</small></span><i>›</i></button></li>`).join('') || '<li class="empty">Банк не найден</li>';
    };
    draw('');
    $('input', box).addEventListener('input', e => draw(e.target.value));
    list.addEventListener('click', e => {
      const id = e.target.closest('[data-bank]')?.dataset.bank;
      if (id) { d.bank = BANKS.find(b => b.id === id); next(); }
    });
  },
});
function openTransfer(bankId) {
  const preset = BANKS.find(b => b.id === bankId);
  const steps = [
    bankStep('Банк получателя'),
    {
      render(box, d) {
        clearKeys();
        box.innerHTML = `<h5>Получатель</h5><div class="chosen">${bankIcon(d.bank)}<b>${d.bank.name}</b></div><ul class="rows">${PEOPLE.map(([n, p], i) => `<li><button type="button" data-p="${i}"><span class="bank-ic round">${n[0]}</span><span><b>${n}</b><small>${p}</small></span><i>›</i></button></li>`).join('')}</ul><p class="note">Получатели вымышленные. Настоящие номера в демо вводить не нужно.</p>`;
        $('.rows', box).addEventListener('click', e => {
          const i = e.target.closest('[data-p]')?.dataset.p;
          if (i !== undefined) { d.person = PEOPLE[i]; next(); }
        });
      },
    },
    {
      button: 'Продолжить',
      render(box, d) {
        box.innerHTML = `<div class="chosen">${bankIcon(d.bank)}<b>${d.person[0]}</b><small>${d.bank.name}</small></div><div class="amount"><output></output><span>₽</span></div><dl class="calc-mini"><div><dt>Комиссия 4%</dt><dd class="d-fee"></dd></div><div><dt>Спишется</dt><dd class="d-total"></dd></div><div><dt>Доступно</dt><dd>${rub(S.bal.RUB)}</dd></div></dl><div class="chips">${[500, 1000, 5000].map(n => `<button type="button" data-n="${n}">${fmt(n)} ₽</button>`).join('')}</div>`;
        const draw = () => {
          const a = d.amount || 0;
          $('output', box).textContent = shown(d);
          $('.d-fee', box).textContent = rub(feeOf(a));
          $('.d-total', box).textContent = rub(a + feeOf(a));
          $('.d-total', box).classList.toggle('over', a + feeOf(a) > S.bal.RUB);
        };
        $('.chips', box).addEventListener('click', e => {
          const n = e.target.closest('[data-n]')?.dataset.n;
          if (n) { d.raw = n; d.amount = Number(n); fail(''); draw(); }
        });
        keypad(box, d, draw); draw();
      },
      check: d => !d.amount ? 'Введите сумму' : d.amount < 1 ? 'Минимальная сумма в демо — 1 ₽' : d.amount + feeOf(d.amount) > S.bal.RUB ? 'Не хватает средств с учётом комиссии' : '',
    },
    {
      button: 'Подтвердить демо-перевод',
      render(box, d) {
        clearKeys();
        box.innerHTML = `<h5>Проверьте перевод</h5><dl class="summary"><div><dt>Банк</dt><dd>${d.bank.name}</dd></div><div><dt>Получатель</dt><dd>${d.person[0]}</dd></div><div><dt>Телефон</dt><dd>${d.person[1]}</dd></div><div><dt>Получит</dt><dd>${rub(d.amount)}</dd></div><div><dt>Комиссия 4%</dt><dd>${rub(feeOf(d.amount))}</dd></div><div class="sum"><dt>Спишется</dt><dd>${rub(d.amount + feeOf(d.amount))}</dd></div></dl><p class="note">Это демонстрация. Настоящий перевод не выполняется.</p>`;
      },
      run(d) {
        const total = d.amount + feeOf(d.amount);
        if (total > S.bal.RUB) return 'Не хватает средств';
        S.bal.RUB = Math.round((S.bal.RUB - total) * 100) / 100;
        record(`Перевод в ${d.bank.name}`, `−${rub(total)}`);
      },
    },
    { ...done('Демо-перевод выполнен', 'Так выглядит завершение операции.'), done: d => report(`Перевод в ${d.bank.name}: ${rub(d.amount)}, комиссия ${rub(feeOf(d.amount))}.`)() },
  ];
  openMini(steps, preset ? { bank: preset } : {});
  if (preset) next();
}

/* пополнение */
function openTopup() {
  openMini([
    {
      button: 'Выбрать банк',
      render(box, d) {
        box.innerHTML = `<h5>${cfg.bankLogos?.sbp ? `<img class="sbp-logo" src="${cfg.bankLogos.sbp}" alt="">` : ''}Пополнение по СБП</h5><div class="amount"><output></output><span>₽</span></div><div class="chips">${[1000, 5000, 10000].map(n => `<button type="button" data-n="${n}">${fmt(n)} ₽</button>`).join('')}</div>`;
        const draw = () => { $('output', box).textContent = shown(d); };
        $('.chips', box).addEventListener('click', e => {
          const n = e.target.closest('[data-n]')?.dataset.n;
          if (n) { d.raw = n; d.amount = Number(n); fail(''); draw(); }
        });
        keypad(box, d, draw); draw();
      },
      check: d => !d.amount ? 'Введите сумму' : d.amount > 600000 ? 'В демо — не больше 600 000 ₽' : '',
    },
    bankStep('Из какого банка'),
    {
      button: 'Подтвердить демо-пополнение',
      render(box, d) { clearKeys(); box.innerHTML = `<h5>Пополнение</h5><div class="chosen">${bankIcon(d.bank)}<b>${d.bank.name}</b></div><dl class="summary"><div class="sum"><dt>Сумма</dt><dd>${rub(d.amount)}</dd></div></dl><p class="note">В настоящем сервисе здесь откроется приложение банка. В демо деньги не списываются.</p>`; },
      run(d) { S.bal.RUB += d.amount; record(`Пополнение из ${d.bank.name}`, `+${rub(d.amount)}`); },
    },
    { ...done('Демо-баланс пополнен', 'Сумма добавлена только в этом примере.'), done: d => report(`Пополнение из ${d.bank.name}: ${rub(d.amount)}.`)() },
  ]);
}

/* обмен */
const FALLBACK = { RUB: 1, USDT: 80, GRAM: 150, BTC: 7000000, ETH: 240000 };
const DIGITS = { RUB: 2, USDT: 2, GRAM: 4, BTC: 8, ETH: 6 };
function rates(d) {
  const live = window.krRates;
  const ok = live?.[d.from] && live?.[d.to];
  return { k: ok ? live[d.from] / live[d.to] : FALLBACK[d.from] / FALLBACK[d.to], ok };
}
const floor = (n, c) => Math.floor(n * 10 ** DIGITS[c] + 1e-6) / 10 ** DIGITS[c];
function openExchange() {
  openMini([
    {
      button: 'Продолжить',
      render(box, d) {
        const chips = side => `<div class="coins-row" data-side="${side}">${Object.keys(DIGITS).map(c => `<button type="button" data-v="${c}"><span class="coin" data-c="${c}"></span>${c}</button>`).join('')}</div>`;
        box.innerHTML = `<small class="lbl">Отдаёте</small>${chips('from')}<small class="lbl">Получаете</small>${chips('to')}<div class="amount"><output></output><span class="cur"></span></div><p class="result"></p>`;
        const draw = () => {
          d.decimals = DIGITS[d.from];
          $$('.coins-row', box).forEach(r => $$('button', r).forEach(b => b.classList.toggle('on', b.dataset.v === d[r.dataset.side])));
          const { k, ok } = rates(d);
          $('output', box).textContent = shown(d);
          $('.cur', box).textContent = d.from;
          $('.result', box).innerHTML = `Получите <b>${fmt(floor((d.amount || 0) * k, d.to), DIGITS[d.to])} ${d.to}</b><small>${ok ? 'рыночный курс без комиссии' : 'условный демо-курс, не рыночный'}</small>`;
        };
        $$('.coins-row', box).forEach(r => r.addEventListener('click', e => {
          const v = e.target.closest('[data-v]')?.dataset.v;
          if (!v) return;
          const side = r.dataset.side, other = side === 'from' ? 'to' : 'from';
          if (d[other] === v) d[other] = d[side];
          d[side] = v;
          if (side === 'from') { d.raw = ''; d.amount = 0; }
          fail(''); draw();
        }));
        keypad(box, d, draw); draw();
      },
      check: d => !d.amount ? 'Введите сумму' : d.amount > S.bal[d.from] ? `Недостаточно ${d.from}. Доступно ${fmt(S.bal[d.from], DIGITS[d.from])}` : !floor(d.amount * rates(d).k, d.to) ? 'Слишком маленькая сумма' : '',
    },
    {
      button: 'Подтвердить демо-обмен',
      render(box, d) {
        clearKeys();
        d.out = floor(d.amount * rates(d).k, d.to);
        box.innerHTML = `<h5>Проверьте обмен</h5><dl class="summary"><div><dt>Отдаёте</dt><dd>${fmt(d.amount, DIGITS[d.from])} ${d.from}</dd></div><div class="sum"><dt>Получаете</dt><dd>${fmt(d.out, DIGITS[d.to])} ${d.to}</dd></div></dl><p class="note">Это демонстрация. Настоящий обмен не выполняется.</p>`;
      },
      run(d) {
        if (d.amount > S.bal[d.from]) return 'Недостаточно средств';
        S.bal[d.from] = floor(S.bal[d.from] - d.amount, d.from);
        S.bal[d.to] = floor(S.bal[d.to] + d.out, d.to);
        record(`Обмен ${d.from} → ${d.to}`, `+${fmt(d.out, DIGITS[d.to])} ${d.to}`);
      },
    },
    { ...done('Демо-обмен выполнен', 'Балансы в этом примере обновлены.'), done: d => report(`Обмен: ${fmt(d.amount, DIGITS[d.from])} ${d.from} → ${fmt(d.out, DIGITS[d.to])} ${d.to}.`)() },
  ], { from: 'USDT', to: 'RUB' });
}

/* кошелёк */
function openWallet() {
  const on = S.wallet;
  openMini([
    {
      button: on ? 'Отключить' : 'Подключить (демо)',
      render(box) { clearKeys(); box.innerHTML = `<div class="ok"><div class="pair"><span>${MARK}</span><i></i><span>${ICON.wallet}</span></div><h5>${on ? 'Keeper подключён' : 'Подключить Keeper?'}</h5><p>${on ? 'Это демо-подключение, настоящий кошелёк не используется.' : 'KRIVOE увидит адрес кошелька. Каждую операцию подтверждаете вы.'}</p></div>`; },
      run() { S.wallet = !on; },
    },
    { ...done(on ? 'Кошелёк отключён' : 'Кошелёк подключён', 'Это пример: настоящий кошелёк не затронут.'),
      done: () => $$('[data-a=wallet] span', msgs).forEach(s => { s.textContent = S.wallet ? 'Keeper подключён' : 'Подключить Keeper'; }) },
  ]);
}

function reset() {
  epoch++;
  S = START();
  closeOverlays(); setReply('');
  input.value = ''; syncSend();
  $('.chat-head small', screen).textContent = 'бот';
  $('[data-mute] span', screen).textContent = 'Звук';
  intro(); go('chat');
}
intro();

/* ---------- корпус: масштаб, вращение, полный экран ---------- */
const view = $('.phone-view', root), device = $('.device', root);
const DEPTH = 40;
$('.layers', device).innerHTML = Array.from({ length: 17 }, (_, i) => `<i style="transform:translateZ(${(i - 8) * (DEPTH / 17)}px)" class="${i === 3 || i === 13 ? 'seam' : ''}"></i>`).join('');

const fit = () => root.style.setProperty('--k', Math.min(1, view.clientWidth / 440, view.clientHeight / 900));
new ResizeObserver(fit).observe(view);
fit();

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rest = { x: 0, y: 0 };
let rx = 4, ry = -22, tx = 0, ty = 0, drag = null, raf = 0;
function paint() {
  const flat = !drag && Math.abs(rx) < .01 && Math.abs(ry % 360) < .01;
  device.classList.toggle('flat', flat);
  device.style.transform = flat ? '' : `rotateX(${rx}deg) rotateY(${ry}deg)`;
  device.style.setProperty('--glare', `${50 + Math.sin(ry * Math.PI / 180) * 90}%`);
}
let last = 0;
function animate(time) {
  const ease = 1 - Math.exp(-Math.min((time - last) / 1000 || .016, .25) * 7);
  last = time;
  if (!drag) { rx += (tx - rx) * ease; ry += (ty - ry) * ease; }
  if (!drag && Math.abs(tx - rx) + Math.abs(ty - ry) < .1) { rx = tx; ry = ty; paint(); raf = 0; return; }
  paint();
  raf = requestAnimationFrame(animate);
}
const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(animate); } };
paint();
// телефон разворачивается лицом, когда доезжает до экрана
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { tx = rest.x; ty = rest.y; calm ? (rx = tx, ry = ty, paint()) : setTimeout(kick, 150); o.disconnect(); } }, { threshold: .45 }).observe(view);

view.addEventListener('pointerdown', e => {
  if (e.target.closest('.screen') || e.button) return;
  drag = { x: e.clientX, y: e.clientY };
  view.setPointerCapture(e.pointerId);
  kick();
});
view.addEventListener('pointermove', e => {
  if (!drag) return;
  ry += (e.clientX - drag.x) * .55;
  rx = Math.max(-35, Math.min(35, rx - (e.clientY - drag.y) * .25));
  drag = { x: e.clientX, y: e.clientY };
});
for (const type of ['pointerup', 'pointercancel']) view.addEventListener(type, () => {
  if (!drag) return;
  drag = null;
  // остановиться лицом или спиной — смотря что ближе
  ty = Math.round(ry / 180) * 180; tx = 0;
  kick();
});
$('[data-flip]', root).addEventListener('click', () => { ty = Math.round(ty / 180) * 180 + 180; tx = 0; kick(); });
$('[data-restart]', root).addEventListener('click', () => { ty = Math.round(ty / 360) * 360; kick(); reset(); });

const full = $('.demo-full'), slot = screen.parentElement;
function setFull(on) {
  full.hidden = !on;
  if (on) full.prepend(screen); else slot.prepend(screen);
  document.documentElement.style.overflow = on ? 'hidden' : '';
  window.krLenis?.[on ? 'stop' : 'start']();
  requestAnimationFrame(() => bottom(false));
}
$('[data-full]', root).addEventListener('click', () => setFull(true));
$('button', full).addEventListener('click', () => setFull(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && !full.hidden) setFull(false); });
root.classList.add('ready');

/* открыть перевод из списка банков на странице */
$$('[data-open-bank]').forEach(b => b.addEventListener('click', () => {
  ty = Math.round(ty / 360) * 360; tx = 0; kick();
  const small = matchMedia('(max-width: 700px)').matches;
  if (small) setFull(true);
  else if (window.krLenis) window.krLenis.scrollTo(view, { offset: -90 });
  else view.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  openTransfer(b.dataset.openBank || undefined);
}));
