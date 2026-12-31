// ============================================================
// KLID: hra mluví, jen když od hráče něco potřebuje
// Co se stane samo při běhu času (notify volané z tick), neskočí na obrazovku. Napíše se do jednoho tichého řádku dole a důležité věci do Zpráv.
// Odpověď na to, co hráč právě udělal, se ukáže hned jako dřív. Telefonát z cesty a týdenní přehled mají svoje okno (road.js, week.js).
// Tlačítko Dál pustí čas, dokud hra hráče nepotřebuje. Vzhled v klid.css.
// ============================================================

const NEWS_ROUTINE = ['DORUČENO', 'PLÁNOVAČ TRAS', 'CHYTRÝ DISPEČINK', 'ŘIDIČ VYČERPÁN', 'ŘIDIČKA VYČERPÁNA', 'POČASÍ', 'SIMONA'];     // děje se pořád, do Zpráv nepatří
const NEWS_SILENT = ['PLÁNOVAČ TRAS', 'CHYTRÝ DISPEČINK', 'ŘIDIČ VYČERPÁN', 'ŘIDIČKA VYČERPÁNA'];                                      // nestojí ani za řádek
const NEWS_MINOR = ['PORUCHA STROJE', 'TRŽNÍ KRACH'];                                           // znějí hrozivě, ale vyřeší se samy
const NEWS_SHOW = 5000, TOAST_MAX = 2;
const JUMP_TICKS = 12, JUMP_MS = 40, JUMP_HOURS = 24;                                           // Dál: kolik minut najednou, jak často a kdy se zastaví, i když je klid
const JUMP_WATCH = { '🏠': 1, '🛡️': 1, '💰': 1, '🏦': 1, '📄': 1, '🧑‍✈️': 1, '🚛': 1, '🚚': 2, '📦': 2 };  // co z „Čeká na tebe“ čas zastaví. 2 = i když toho jen přibude
const klid = { deep: 0, queue: [], timer: 0, hide: 0, seen: null, jump: null };

// Vrací true, když se o hlášku postaral tichý řádek
function quietNotice(title, msg, type) {
    if (!klid.deep) return false;
    const name = String(title).trim().toUpperCase();
    if (type === 'danger' && !NEWS_MINOR.includes(name)) { if (klid.jump) klid.jump.alarm = plain(msg); return false; }
    klid.queue.push({ state, name, title: niceTitle(String(title).trim()), text: plain(msg), type, d: state.day, h: `${pad(state.hour)}:${pad(state.minute)}` });
    if (!klid.timer && !klid.jump) klid.timer = setTimeout(flushNews, 60);
    return true;
}
// Nejvýš dvě hlášky najednou, telefonát z cesty se nepočítá
function trimToasts(box) { const old = [...box.querySelectorAll('.toast:not(.rd-call)')]; old.slice(0, Math.max(0, old.length - TOAST_MAX)).forEach(e => e.remove()); }

const moneyText = n => Math.round(n) ? `o ${kc(Math.abs(Math.round(n)))} ${n < 0 ? 'míň' : 'víc'} v pokladně` : 'v pokladně stejně';
function getNewsCount() { return { state, n: getDeliveries(), pay: numOr(state.stats.totalEarned, 0), money: state.money }; }
const deliveredText = n => `doručeno ${n}×`;

function flushNews() {
    clearTimeout(klid.timer); klid.timer = 0;
    const list = klid.queue.filter(x => x.state === state); klid.queue = [];
    if (!list.length) return;
    // Do Zpráv jen to, co není běžný provoz a co tam ze stejné chvíle ještě není
    const keep = list.filter(x => !NEWS_ROUTINE.includes(x.name)); if (!Array.isArray(state.messages)) state.messages = [];
    keep.forEach(x => { if (!state.messages.some(m => m.d === x.d && m.h === x.h)) state.messages.unshift({ d: x.d, h: x.h, title: x.title, text: x.text, type: x.type || 'info' }); });
    state.messages.sort((a, b) => b.d - a.d || (a.h < b.h ? 1 : a.h > b.h ? -1 : 0)); if (state.messages.length > MESSAGES_MAX) state.messages.length = MESSAGES_MAX;
    const rides = list.filter(x => x.name === 'DORUČENO'), say = keep[keep.length - 1] || list.filter(x => !NEWS_SILENT.includes(x.name)).pop(); if (!say) return;
    if (rides.length > 1 && !keep.length) return showNews(`Doručeno ${rides.length}×`, rides[rides.length - 1].text, 'success');
    showNews(say.title, say.text, say.type);
}
function showNews(title, text, type = 'info') {
    if (window.__IS_SIMULATION__) return;
    let e = document.getElementById('news-line');
    if (!e) { e = document.createElement('button'); e.type = 'button'; e.id = 'news-line'; e.title = 'Otevřít Zprávy'; e.onclick = () => { hideNews(); showMessages(); }; document.body.append(e); }
    e.dataset.type = type; e.innerHTML = `<b>${txt(title)}</b><span>${txt(String(text).replace(/&lt;/g, '<'))}</span>`; e.classList.add('on');
    clearTimeout(klid.hide); klid.hide = setTimeout(hideNews, NEWS_SHOW);
}
function hideNews() { const e = document.getElementById('news-line'); if (e) e.classList.remove('on'); }

// --- Zvoneček: kolik věcí čeká na hráče ---
const getBellList = () => [...getDotReasons().filter(x => !x.known), ...getWaiting().filter(x => !x.quiet)]; // i to, kvůli čemu svítí červená tečka
function renderBell() {
    const b = document.querySelector('#hud-bell b'); if (!b) return;
    const list = getBellList(), n = list.length ? String(list.length) : '';
    if (b.textContent !== n) b.textContent = n; b.hidden = !n; b.classList.toggle('hot', list.some(x => x.hot));
}

// --- Dál: čas běží, dokud hra hráče nepotřebuje ---
// Kolik čeho čeká: klíč → počet
function getJumpStops() {
    const s = {}, put = (k, n, x) => { s[k] = { n, x }; };
    if (state.roadEvent) put('road', 1, { own: true, t: 'Někdo volá z cesty' });
    if (state.ask) put('ask', 1, { t: 'Přišel za tebou řidič', s: ASK_SHORT[state.ask.kind] || '', tab: 'hr' });
    if (state.weekNew) put('week', 1, { own: true, t: 'Je hotový týdenní přehled' });
    const ships = (state.ships || []).filter(v => v.awaitingUnload); if (ships.length) put('ship', ships.length, { t: 'Loď čeká, kam s nákladem', s: ships[0].model, tab: 'overseas' });
    getWaiting().forEach(x => { const w = JUMP_WATCH[x.i]; if (w) put(x.i, w === 2 ? Number((x.t.match(/\d+/) || [1])[0]) : 1, x); });
    return s;
}
// Co přibylo proti začátku (nebo null). Vyřízené věci se ze začátku odečtou, takže příště zastaví znovu.
function getJumpReason(j) {
    const now = getJumpStops(), key = Object.keys(now).find(k => now[k].n > (j.base[k] || 0));
    if (key) return now[key].x;
    for (const k in j.base) j.base[k] = Math.min(j.base[k], now[k] ? now[k].n : 0);
    return null;
}
function isJumpBlocked() { return !!(document.body.matches('.menu-open, .chapter-open') || (typeof pwa !== 'undefined' && pwa.closing) || getComputedStyle(document.getElementById('modal-overlay')).display !== 'none'); }
function jumpAhead() {
    if (klid.jump) return endJump();
    if (isJumpBlocked()) return;
    flushNews(); hideNews(); document.querySelectorAll('#toast-box .toast:not(.rd-call)').forEach(e => e.remove());
    // Když už někdo čeká na telefonu, čas neskáče přes jeho hlavu
    if (state.roadEvent) return showNews('Někdo volá z cesty', 'Nejdřív mu poraď, potom pojedeme dál.');
    const j = klid.jump = { ...getNewsCount(), from: getGameMinute(), base: {}, alarm: '' }, stops = getJumpStops(); for (const k in stops) j.base[k] = stops[k].n;
    renderJump(); j.timer = setInterval(() => stepJump(j), JUMP_MS);
}
function stepJump(j) {
    if (klid.jump !== j) return clearInterval(j.timer);
    if (j.state !== state || isJumpBlocked()) return endJump();
    for (let i = 0; i < JUMP_TICKS; i++) {
        tick();
        const why = getJumpReason(j);
        if (why || j.alarm || document.body.classList.contains('chapter-open')) return endJump(why);
    }
    if (getGameMinute() - j.from >= JUMP_HOURS * 60) endJump({ calm: true });
}
const spentText = min => min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 && min < 600 ? ` ${min % 60} min` : ''}`;
function endJump(why) {
    const j = klid.jump; if (!j) return;
    clearInterval(j.timer); klid.jump = null; renderJump();
    if (j.state !== state) { klid.queue = []; return; }
    flushNews(); renderBell();
    const n = getDeliveries() - j.n, sum = `${n ? deliveredText(n) + ', ' : ''}${moneyText(state.money - j.money)}`, time = `Uběhlo ${spentText(getGameMinute() - j.from)}`;
    if (j.alarm) return hideNews(); // vážnou věc už říká hláška
    if (!why || why.own || why.calm) return showNews(why && why.calm ? `${time} v klidu` : time, sum, 'success');
    hideNews(); notify(txt(why.t), `${txt(why.s || '')}<small class="kl-sum">${time}, ${sum}.</small><button type="button" class="btn btn-sm btn-orange kl-go">Podívat se</button>`, 'info');
    const b = [...document.querySelectorAll('#toast-box .kl-go')].pop(); if (b) b.onclick = () => { b.closest('.toast').remove(); openWaiting(why.tab, why.view || '', why.car || ''); };
}
function renderJump() {
    const b = document.getElementById('hud-jump'); if (!b) return; const on = !!klid.jump;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.lastElementChild.textContent = on ? 'Stát' : 'Dál';
}
document.addEventListener('click', e => { if (klid.jump && !e.target.closest('#hud-jump')) endJump(); setTimeout(renderBell, 300); }, true);
setTimeout(renderBell, 800);
