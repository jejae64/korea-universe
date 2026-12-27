'use strict';
// 여행 전체 안내. 자료는 data/travel.json. 외부로는 여행객이 누른 링크와 전화만 나간다
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const LANGS = ['en', 'ja', 'zh', 'tw', 'ko'], HTML_LANG = { en: 'en', ja: 'ja', zh: 'zh-Hans', tw: 'zh-Hant', ko: 'ko' };
const VISIT = { en: 'https://english.visitkorea.or.kr/', ja: 'https://japanese.visitkorea.or.kr/', zh: 'https://chinese.visitkorea.or.kr/', tw: 'https://big5chinese.visitkorea.or.kr/', ko: 'https://korean.visitkorea.or.kr/' };
// 검색용 안내 쪽(en/diet.html 등)도 이 파일을 그대로 불러 알레르기 카드만 쓴다. 카드의 문장과 경고는 여기 한 곳에만 있다
const ROOT = new URL('.', document.currentScript.src).href, BOX = $('tool');
const APP = 'korea-universe', UA = navigator.userAgent;
const ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
// 자료를 못 불러와도 쓸 수 있게 긴급 번호와 실패 안내는 여기에 따로 둔다. 문구는 travel.json의 ui와 같다
const SAFE = {
  n119: { en: 'Ambulance, fire', ko: '구급차, 소방', ja: '救急・消防', zh: '急救、消防', tw: '急救、消防' },
  n112: { en: 'Police', ko: '경찰', ja: '警察', zh: '警察', tw: '警察' },
  n1330: { en: 'Travel help', ko: '관광 안내', ja: '観光案内', zh: '旅游咨询', tw: '旅遊諮詢' },
  emer: { en: 'Emergency', ko: '긴급', ja: '緊急', zh: '紧急', tw: '緊急' },
  fail: { en: 'Could not load. For help call 1330, in an emergency 119.', ko: '불러오지 못했습니다. 도움은 1330, 긴급은 119입니다.', ja: '読み込めません。案内は1330、緊急は119へ。', zh: '无法加载。求助请拨1330,紧急请拨119。', tw: '無法載入。求助請撥1330,緊急請撥119。' }
};
let broken = false;
let D, lang = 'en', stay = { name: '', addr: '' }, kept = true;

// 숙소와 언어는 이 기기에만 남긴다. 저장이 막힌 기기에서는 화면을 닫을 때까지만 쓴다
const store = {
  get(k) { try { return localStorage.getItem('ku-' + k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('ku-' + k) : localStorage.setItem('ku-' + k, v); return true; } catch { return false; } }
};
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜. 기간이 있는 안내는 끝나면 숨긴다
const T = o => o[lang] || o.en, U = k => T(D.ui[k]);

function naverURL(q) {
  const s = `query=${encodeURIComponent(q)}&appname=${APP}`;
  if (ANDROID) return `intent://search?${s}#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap;end`;
  if (IOS) return `nmap://search?${s}`;
  return `https://map.naver.com/p/search/${encodeURIComponent(q)}`;
}
function a(cls, href, text, out) { const e = el('a', cls, text); e.href = href; if (out) { e.target = '_blank'; e.rel = 'noopener noreferrer'; } return e; }
const naver = (cls, q, text) => a(cls, naverURL(q), text, !ANDROID && !IOS);
const button = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
const getApp = () => { const p = el('p', 'small'); if (IOS) p.append(a('', 'https://apps.apple.com/app/id311867728', U('getapp'), true)); return p; }; // 안드로이드는 앱이 없으면 스토어로 저절로 간다
function field(label, value = '', attrs = {}) { const l = el('label'), i = el('input'); i.value = value; Object.assign(i, attrs); l.append(el('span', null, label), i); return [l, i]; }
function tick(label) { const l = el('label', 'check'), i = el('input'); i.type = 'checkbox'; l.append(i, el('span', null, label)); return [l, i]; }

// 못 먹는 음식 카드의 첫 문장. 알레르기가 채식보다 늘 먼저다
const whoSays = (allergy, child, vegan) => allergy ? (child ? '제 아이의 알레르기입니다. 먹으면 위험합니다.' : '알레르기가 있어요. 먹으면 위험합니다.') : child ? '제 아이는 이것을 먹지 못합니다.' : vegan ? '저는 채식을 합니다. 이것을 먹지 못합니다.' : '저는 이것을 먹지 못합니다.';

// 방문 수와 카드를 띄운 횟수만 센다(GoatCounter). 고른 음식, 숙소, 검색어, 카드 문장은 보내지 않는다.
// 공개 주소에서만 세고, 브라우저가 거부 신호(DNT, GPC)를 보내면 세지 않는다. 실패해도 앱에는 영향이 없다
const COUNT = 'https://korea-universe.goatcounter.com/count', INSTALLED = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function tally(path, event) {
  if (location.hostname !== 'jejae64.github.io' || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  const q = new URLSearchParams({ p: path, rnd: Math.random().toString(36).slice(2, 8) }); if (event) q.set('e', 'true');
  try { const from = document.referrer && new URL(document.referrer); if (!event && from && from.host !== location.host) q.set('r', from.origin); } catch { /* 주소가 이상하면 보내지 않는다 */ }
  fetch(`${COUNT}?${q}`, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true, cache: 'no-store' }).catch(() => {});
}

// 긴 문장은 글자를 줄이고, 넘치면 위아래로 밀어 끝까지 읽게 한다
function show(ko, mine, kind) { $('card-ko').textContent = ko; $('card').classList.toggle('long', ko.length > 60); $('card-my').textContent = lang === 'ko' ? '' : mine; $('card-close').textContent = U('close'); $('card').showModal(); $('card').scrollTop = 0; const g = location.hash.slice(1).split('/')[0]; tally('card-' + (kind || (D.groups.some(x => x.id === g) ? g : 'home')), true); }
const sayBtn = (ko, t) => button('btn', lang === 'ko' ? ko : T(t), () => show(ko, T(t)));

// 정부 목록에서 고르는 도구. 목록은 도구를 펼칠 때만 불러온다
const cache = {}, load = n => cache[n] ||= fetch(`${ROOT}data/${n}.json`, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete cache[n]; throw e; });
// 외국어 이름으로도 찾게 널리 쓰는 말만 한국어로 바꾼다
const ALIAS = [['シーラ', '신라'], ['ステイ', '스테이'], ['東横inn', '토요코인'], ['東橫inn', '토요코인'], ['东横inn', '토요코인'], ['skypark', '스카이파크'], ['four seasons', '포시즌스'], ['西面', '서면'], ['釜山', '부산'], ['首尔', '서울'], ['首爾', '서울'], ['ソウル', '서울'], ['济州', '제주'], ['濟州', '제주'], ['済州', '제주'], ['four points', '포포인츠'], ['nine tree', '나인트리'], ['best western', '베스트웨스턴'], ['holiday inn', '홀리데이'], ['toyoko inn', '토요코'], ['shilla stay', '신라스테이'], ['新罗舒泰', '신라스테이'], ['新羅舒泰', '신라스테이'], ['lotte', '롯데'], ['ロッテ', '롯데'], ['乐天', '롯데'], ['樂天', '롯데'], ['shilla', '신라'], ['新罗', '신라'], ['新羅', '신라'], ['hilton', '힐튼'], ['novotel', '노보텔'], ['ibis', '이비스'], ['mercure', '머큐어'], ['courtyard', '코트야드'], ['marriott', '메리어트'], ['hyatt', '하얏트'], ['intercontinental', '인터컨티넨탈'], ['ramada', '라마다'], ['westin', '웨스틴'], ['sheraton', '쉐라톤'], ['fairfield', '페어필드'], ['aloft', '알로프트'], ['moxy', '목시'], ['stanford', '스탠포드'], ['koreana', '코리아나'], ['president', '프레지던트'], ['plaza', '플라자'], ['grand', '그랜드'], ['ambassador', '앰배서더'], ['paradise', '파라다이스'], ['myeongdong', '명동'], ['明洞', '명동'], ['hongdae', '홍대'], ['弘大', '홍대'], ['gangnam', '강남'], ['江南', '강남'], ['mapo', '마포'], ['麻浦', '마포'], ['dongdaemun', '동대문'], ['東大門', '동대문'], ['东大门', '동대문'], ['haeundae', '해운대'], ['海云台', '해운대'], ['海雲台', '해운대'], ['seoul', '서울'], ['busan', '부산'], ['jeju', '제주'], ['stay', '스테이'], ['hotel', '호텔'], ['ホテル', '호텔'], ['酒店', '호텔'], ['飯店', '호텔']];
const toKo = q => { const w = ALIAS.reduce((s, [x, y]) => s.split(x).join(' ' + y + ' '), q.trim().toLowerCase()).split(/\s+/).filter(x => /[가-힣]/.test(x)), own = w.filter(x => !['서울', '부산', '제주', '호텔'].includes(x)); return own.length ? own : w; };
// 바꾸지 못한 낱말이 남거나 여러 곳이 나오면 꼭 맞는 숙소가 아닐 수 있다
const fuzzy = (q, n) => /[^\d\s+()가-힣-]/.test(q) && (n > 1 || ALIAS.reduce((s, [x]) => s.split(x).join(' '), q.toLowerCase()).split(/[^a-z\u3040-\u9fff]+/).some(w => w.length > 1 && !['by', 'the', 'of', 'and'].includes(w)));
function findStays(rows, r, d, q) { const k = q.trim().toLowerCase(), n = k.replace(/\D/g, ''); return rows.filter(x => x[0] === r && (!d || x[1] === d || !x[1]) && (!k || x[2].toLowerCase().includes(k) || (w => w.length && w.every(y => x[2].includes(y)))(toKo(q)) || (n.length > 3 && /^[\d\s+()-]+$/.test(k) && x[5].replace(/\D/g, '').includes(n.replace(/^82/, ''))))); }
function findShops(rows, r, d, re) { const e = new RegExp(re); return rows.filter(x => x[0] === r && (!d || x[1] === d)).map(x => ({ x, m: x[4].filter(y => e.test(y[0])) })).filter(o => o.m.length); }
let area = { r: '', d: '' }; // 숙소를 고르면 식당도 같은 동네에서 시작한다
let pre = ''; // 가격 목록에서 고른 음식 이름. 주문 화면이 한 번 이어받는다
const RID = [['seoul', /^서울/], ['busan', /^부산/], ['jeju', /^제주/], ['incheon', /^인천/], ['gyeonggi', /^경기/], ['gangwon', /^강원/], ['gyeongbuk', /^(경상북|경북)/], ['gyeongnam', /^(경상남|경남)/], ['jeonbuk', /^(전라북|전북)/], ['jeonnam', /^(전라남|전남|광주)/], ['chungbuk', /^(충청북|충북)/], ['chungnam', /^(충청남|충남)/], ['daegu', /^대구/], ['daejeon', /^대전/], ['ulsan', /^울산/], ['sejong', /^세종/]];
// 숙소가 바뀌면 식당 지역도 바로 바꾼다. 모르면 비워 이전 지역이 남지 않게 한다
function setStay(s) { stay = s; if (s.addr && !s.r) { stay.r = RID.find(([, e]) => e.test(s.addr.trim()))?.[0] || ''; stay.d = ''; } area = { r: stay.r || '', d: stay.d || '' }; const v = stay.name || stay.addr; kept = store.set('stay', v ? JSON.stringify(stay) : null); return v; }
function picker(regions, done) {
  const sel = (label, cls) => { const l = el('label'), s = el('select', cls); l.append(el('span', null, label), s); return [l, s]; };
  const [l1, a1] = sel(U('area'), 'wide'), [l2, a2] = sel(U('district'), 'wide');
  a1.append(...regions.map(x => new Option(T(D.regions[x.id]), x.id))); a1.value = area.r || 'seoul';
  const fill = keep => { a2.replaceChildren(new Option(U('all'), ''), ...regions.find(x => x.id === a1.value).districts.map(([k, e]) => new Option(lang === 'ko' ? k : `${e} ${k}`, k))); a2.value = keep || ''; };
  if (area.r && !area.d && area.r === stay.r && stay.addr) area.d = (regions.find(x => x.id === area.r).districts.find(([k]) => stay.addr.split(/\s+/).includes(k)) || [''])[0];
  fill(area.r ? area.d : ''); area = { r: a1.value, d: a2.value };
  a1.onchange = () => { fill(); area = { r: a1.value, d: '' }; done(); }; a2.onchange = () => { area.d = a2.value; done(); };
  return [l1, l2];
}
function listing(out, items, draw, max = 10) {
  if (!items.length) return out.replaceChildren(el('p', null, U('none')));
  const ul = el('ul', 'found'); ul.append(...items.slice(0, max).map(draw));
  out.replaceChildren(el('p', 'small', `${U('found')}: ${items.length}`), ul, ...(items.length > max ? [button('btn', U('more'), () => { listing(out, items, draw, max + 20); out.querySelectorAll('li')[max]?.querySelector('a,button')?.focus(); })] : []));
}
const lazy = (names, build) => { const box = el('div'); Promise.all(names.map(load)).then(x => build(box, ...x)).catch(() => box.replaceChildren(el('p', 'un', U('fail')))); return box; };
const taxi = (name, addr) => button('chip', U('driver'), () => show(`이곳으로 가 주세요.\n\n${name}\n${addr}`, name));

// 이름에 적힌 양을 여행객의 말로 풀어 준다. 적혀 있지 않으면 지어내지 않는다
function unit(n) { const g = n.match(/(\d+)\s*(g|그램|그람)/i), q = n.match(/(\d+)\s*인분?/), v = g ? g[1] + ' g' : q ? (lang === 'ko' ? q[1] + '인분' : `${q[1]} ${U('portion')}`) : ''; return !v ? '' : lang === 'ko' ? v + ' ' + U('per') : lang === 'ja' ? v + U('per') : `${U('per')} ${v}`; }

const TOOL = {
  hotels() { return lazy(['food', 'stays'], (box, f, s) => {
    const out = el('div'), [l, q] = field(U('hname'), '', { autocomplete: 'off' });
    const warn = el('p', 'un'), own = a('btn', '#stay/mine', U('ownhotel')); warn.setAttribute('role', 'status');
    const draw = () => { const got = findStays(s.stays, area.r, area.d, q.value); warn.textContent = got.length && fuzzy(q.value, got.length) ? U('near2') : ''; warn.hidden = !warn.textContent; own.hidden = !!got.length; listing(out, got, x => {
      const li = el('li'), acts = el('div', 'chips'), use = button('chip', U('usehotel'), () => { setStay({ name: x[2], addr: x[4], r: x[0], d: x[1] }); use.textContent = U('usedhotel'); use.setAttribute('aria-pressed', true); });
      acts.append(use, naver('chip', x[4], U('onmap')), taxi(x[2], x[4]));
      if (x[6]) acts.append(a('chip', x[6], 'Web', true));
      li.append(el('b', null, x[2] + (x[3] ? ' ' + '★'.repeat(x[3]) : '')), el('p', 'small', x[4])); if (x[5]) { const p = el('p', 'small'); p.append(a('', 'tel:' + x[5], x[5])); li.append(p); }
      li.append(acts); return li;
    }); };
    q.oninput = draw; box.append(...picker(f.regions, draw), l, warn, out, own); draw();
  }); },
  prices() { return lazy(['food'], (box, f) => {
    const out = el('div'), chips = el('div', 'chips'); let dish = null;
    const draw = () => { if (!dish) return; const got = findShops(f.shops, area.r, area.d, dish.re); if (!got.length) return void out.replaceChildren(el('p', null, U('noshop')), naver('btn main', `${D.regions[area.r].ko} ${area.d} ${dish.ko}`.replace(/\s+/g, ' '), U('openmap'))); listing(out, got, ({ x, m }) => {
      const li = el('li'), acts = el('div', 'chips'); acts.append(naver('chip', `${x[2]} ${x[1]}`, U('onmap')), taxi(x[2], x[3]));
      li.append(el('b', null, x[2]), ...m.map(y => { const p = el('p', null, `${lang === 'ko' ? '' : T(dish.t) + ' · '}${y[0]} ₩${y[1].toLocaleString('en-US')}`), u = unit(y[0]); if (u) p.append(el('span', 'unit', u)); p.append(' ', button('chip', U('orderthis'), () => { pre = y[0]; location.hash = 'eat/order'; })); return p; }), el('p', 'small', x[3]), acts); return li;
    }); };
    chips.append(...D.dishes.map(k => { const b = button('chip', lang === 'ko' ? k.ko : T(k.t), () => { dish = k; chips.querySelectorAll('button').forEach(z => z.setAttribute('aria-pressed', z === b)); draw(); }); b.setAttribute('aria-pressed', false); return b; }));
    out.setAttribute('role', 'status'); box.append(...picker(f.regions, draw), chips, out);
  }); },
  dest() {
    const box = el('div'), chips = el('div', 'chips'), form = el('form'), [l, i] = field(U('typeplace'), '', { autocomplete: 'off' }), hint = el('p', 'small'), go = el('button', 'btn', U('driver'));
    chips.append(...D.places.map(p => button('chip', T(p.t), () => show(`이곳으로 가 주세요.\n\n${p.ko}`, T(p.t)))));
    hint.setAttribute('role', 'status'); i.oninput = () => { hint.textContent = i.value.trim() && !/[가-힣]/.test(i.value) ? U('typehint') : ''; };
    form.onsubmit = e => { e.preventDefault(); const q = i.value.trim(); if (q) show(`이곳으로 가 주세요.\n\n${q}`, q); else i.focus(); };
    form.append(l, hint, go); box.append(el('p', 'small', U('goto')), chips, form); return box;
  },
  place() {
    const box = el('form'), [l, i] = field(U('where'), '', { placeholder: U('ph'), autocomplete: 'off', enterKeyHint: 'search' });
    const go = el('a', 'btn main', U('openmap'));
    const sync = () => { const q = i.value.trim(); go.setAttribute('aria-disabled', !q); if (q) { go.href = naverURL(q); if (!ANDROID && !IOS) { go.target = '_blank'; go.rel = 'noopener noreferrer'; } } else go.removeAttribute('href'); };
    i.oninput = sync; sync(); box.onsubmit = e => { e.preventDefault(); if (go.hasAttribute('href')) go.click(); };
    const chips = el('div', 'chips'); chips.append(...D.places.map(p => naver('chip', p.ko, T(p.t))));
    const web = el('p', 'small');
    if (ANDROID || IOS) { const w = a('', 'https://map.naver.com/', U('webmap'), true); w.onclick = () => { const q = i.value.trim(); w.href = q ? 'https://map.naver.com/p/search/' + encodeURIComponent(q) : 'https://map.naver.com/'; }; web.append(w); }
    box.append(l, go, getApp(), web, el('p', 'small', U('popular')), chips);
    if (stay.addr || stay.name) box.append(naver('btn', stay.addr || stay.name, U('gostay')));
    return box;
  },
  food() {
    const box = el('div'), chips = el('div', 'chips');
    let near = null;
    const draw = () => chips.replaceChildren(...D.foods.map(f => naver('chip', (near?.checked ? (stay.name || stay.addr) + ' ' : '') + f.ko, lang === 'ko' ? f.ko : T(f.t))));
    if (stay.addr || stay.name) { const [l, i] = tick(U('near')); near = i; i.onchange = draw; box.append(l); }
    draw(); box.append(chips, getApp()); return box;
  },
  stay() {
    const box = el('form'), [l1, n] = field(U('stayname'), stay.name), [l2, ad] = field(U('stayaddr'), stay.addr), msg = el('p', 'small', U('stayhint'));
    msg.setAttribute('role', 'status');
    const save = el('button', 'btn main', U('save'));
    const put = s => { const v = setStay(s); msg.textContent = !v ? U('stayhint') : kept ? U('saved') : U('nosave'); };
    box.onsubmit = e => { e.preventDefault(); put({ name: n.value.trim(), addr: ad.value.trim() }); };
    box.append(l1, l2, save, msg, button('btn', U('clear'), () => { n.value = ad.value = ''; put({ name: '', addr: '' }); }));
    return box;
  },
  order() {
    const box = el('div'), ko = '혼자 왔습니다. 가장 적게 주문하면 무엇이고, 모두 얼마인가요?';
    box.append(el('p', 'step', U('step1')), sayBtn(ko, D.ui.askmin), el('p', 'step', U('step2')));
    const [l1, d] = field(U('pickdish'), pre), dishes = el('div', 'chips'), hint = el('p', 'small'); pre = '';
    const HAN = /[가-힣]/, name = v => HAN.test(v.d) ? v.d : '메뉴판에서 가리키는 이 음식';
    dishes.append(...D.dishes.map(k => button('chip', lang === 'ko' ? k.ko : T(k.t), () => { d.value = k.ko; d.oninput(); })));
    const [l2, q] = field(U('qty'), '1', { type: 'number', min: 1, max: 20, inputMode: 'numeric' }), [l3, w] = field(U('total'), '', { inputMode: 'numeric', autocomplete: 'off' });
    const [l4, ok] = tick(U('agree')), msg = el('p', 'small'); msg.setAttribute('role', 'status');
    const val = () => { const n = Number(q.value), won = Number(w.value.replace(/[,\s₩원]/g, '')); return d.value.trim() && Number.isInteger(n) && n > 0 && Number.isInteger(won) && won > 0 ? { d: d.value.trim(), n, won: won.toLocaleString('en-US') } : null; };
    const mine = v => `${(k => k && lang !== 'ko' ? T(k.t) : v.d)(D.dishes.find(k => k.ko === v.d))} × ${v.n} = ₩${v.won}`;
    const ask = button('btn', U('confirm'), () => { const v = val(); if (!v) return void (msg.textContent = U('fill')); msg.textContent = ''; show(`${name(v)}\n${v.n}인분에 모두 ${v.won}원이 맞나요?`, mine(v)); });
    // 총액을 알고 동의해야만 주문 문장을 보여 준다
    const order = button('btn main', U('ordernow'), () => { const v = val(); if (v && ok.checked) show(`${name(v)}\n${v.n}인분 주문할게요.\n모두 ${v.won}원이지요?`, mine(v)); });
    const sync = e => { if (e && e.target !== ok) ok.checked = false; order.disabled = !(val() && ok.checked); order.setAttribute('aria-disabled', order.disabled); hint.textContent = d.value.trim() && !HAN.test(d.value) ? U('point') : ''; };
    [d, q, w].forEach(x => x.oninput = sync); ok.onchange = sync; sync();
    box.append(l1, hint, dishes, l2, l3, ask, msg, el('p', 'step', U('step3')), l4, order);
    return box;
  },
  avoid() {
    const box = el('div'), chips = el('div', 'chips'), on = new Set(), msg = el('p', 'small'); msg.setAttribute('role', 'status');
    const at = ko => D.avoid.findIndex(x => x.ko === ko), VEGAN = ['돼지고기', '소고기', '닭고기', '생선', '새우와 게', '조개류', '오징어', '달걀', '우유'].map(at);
    const all = button('chip', U('vegan'), () => { const full = VEGAN.every(k => on.has(k)); VEGAN.forEach(k => full ? on.delete(k) : on.add(k)); sync(); });
    const bs = D.avoid.map((f, k) => button('chip', lang === 'ko' ? f.ko : T(f.t), () => { on.has(k) ? on.delete(k) : on.add(k); sync(); }));
    const sync = () => { bs.forEach((b, k) => b.setAttribute('aria-pressed', on.has(k))); all.setAttribute('aria-pressed', VEGAN.every(k => on.has(k))); msg.textContent = ''; };
    sync(); chips.append(...bs);
    const [l, al] = tick(U('allergy')), [l2, kid] = tick(U('child')), pre2 = el('div', 'chips'); pre2.append(all);
    al.checked = !!BOX || location.hash.split('/')[2] === 'allergy'; // 알레르기 카드로 들어왔으면 미리 표시한다. 여행객이 직접 끌 때만 꺼진다. 다른 단추가 끄면 위험하다
    box.append(l, pre2, chips, l2, button('btn main stick', U('show'), () => {
      if (!on.size) return void (msg.textContent = U('pick'));
      const has = ko => on.has(at(ko)), p = [...on].sort((x, y) => x - y).map(k => D.avoid[k]);
      const who = whoSays(al.checked, kid.checked, VEGAN.every(k => on.has(k)));
      // 겉으로 보이지 않는 재료는 고른 것에 맞춰 따로 묻는다
      const ask = ['이 음식에 들어 있나요? 국물과 양념에도 들어 있나요?'];
      if (has('밀')) ask.push('간장, 고추장, 튀김가루에 밀이 들어 있나요?');
      if (has('생선')) ask.push('멸치 국물이나 액젓을 쓰나요?');
      if (al.checked) ask.push('같은 도구로 조리하나요?');
      show(`${who}\n\n${p.map(x => x.ko).join(', ')}\n\n${ask.join('\n')}`, [kid.checked && U('child'), al.checked && U('allergy')].filter(Boolean).map(x => x + '. ').join('') + '✕ ' + p.map(x => T(x.t)).join(', ') + '\n\n' + U('unclear'), 'food');
    }), msg);
    return box;
  },
  leave() {
    const box = el('div'), [l1, f] = field(U('flight'), '', { type: 'time' }), [l2, m] = field(U('travel'), '', { placeholder: '90',  type: 'number', min: 1, max: 600, inputMode: 'numeric' }), [l3, r] = tick(U('refundq')), out = el('div', 'box');
    out.setAttribute('role', 'status'); out.hidden = true;
    const calc = () => { const t = leaveBy(f.value, Number(m.value), r.checked); out.hidden = !t; if (t) out.replaceChildren(el('p', null, U('leaveby')), el('p', 'big', t.time + (t.prev ? ` (${U('prev')})` : '')), ...(t.time >= '23:00' || t.time < '05:30' ? [el('p', 'un', U('night')), a('btn', D.src.icnbus[1], U('nightbus'), true)] : []), el('p', 'small', U('leavenote'))); };
    [f, m].forEach(x => x.oninput = calc); r.onchange = calc;
    box.append(l1, l2, l3, out); return box;
  }
};
function leaveBy(flight, travel, refund) {
  if (!/^\d\d:\d\d$/.test(flight) || !(travel > 0 && travel <= 600)) return null;
  const [h, m] = flight.split(':').map(Number), t = h * 60 + m - 180 - (refund ? 60 : 0) - Math.ceil(travel), w = ((t % 1440) + 1440) % 1440;
  return { time: `${String(Math.floor(w / 60)).padStart(2, '0')}:${String(w % 60).padStart(2, '0')}`, prev: t < 0 };
}

function action(x) {
  switch (x.type) {
    case 'web': return a('btn main', x.url, T(x.t), true);
    case 'tel': return a('btn ' + (x.n === '1330' ? 'main' : 'sos'), 'tel:' + x.n, T(x.t));
    case 'sms': return a('btn', 'sms:' + x.n, T(x.t));
    case 'say': return sayBtn(x.ko, x.t);
    case 'naver': return naver('btn main', x.q, T(x.t));
    case 'go': return a('btn', '#' + x.to, T(x.t));
    case 'tool': return TOOL[x.n]();
    case 'visit': return a('btn main', VISIT[lang], U('visit'), true);
    case 'stay': return stay.addr || stay.name ? naver('btn', stay.addr || stay.name, U('gostay')) : a('btn', '#stay/mine', U('addstay'));
    case 'staysay': return stay.addr || stay.name ? button('btn main', U('taxistay'), () => show(`이곳으로 가 주세요.\n\n${[stay.name, stay.addr].filter(Boolean).join('\n')}`, U('mystay'))) : a('btn', '#stay/mine', U('addstay'));
    case 'here': { // 숙소에 있을 때 주소를 바로 읽거나 보여 준다. 지금 위치를 알아내지는 않는다
      if (!stay.addr && !stay.name) return a('btn', '#stay/mine', U('addstay'));
      const d = el('div', 'box'), v = [stay.name, stay.addr].filter(Boolean).join('\n'); d.append(el('p', 'small', U('mystay')), el('p', 'addr', v), button('btn sos', U('here119'), () => show(`도와주세요. 119에 신고해 주세요.\n제가 있는 곳은 이 숙소입니다.\n\n${v}`, U('here119')))); return d;
    }
    case 'check': return a('btn main', `open.html?from=travel&lang=${lang}`, U('check'));
  }
}
function task(g, t, open) {
  const d = el('details'), b = el('div', 'body'), ol = el('ol'); d.id = `${g.id}-${t.id}`; d.open = open;
  ol.append(...t.s.filter(s => (!s.until || today() <= s.until) && (!s.from || today() >= s.from)).map(s => el('li', null, T(s))));
  const tools = t.a.map(x => x.type === 'tool' && ['hotels', 'prices'].includes(x.n) ? [x, el('div')] : [x, action(x)]); const first = tools.filter((_, i) => t.lead?.includes(i)), rest = tools.filter((_, i) => !t.lead?.includes(i)); b.append(...first.map(x => x[1]), ol, ...rest.map(x => x[1]));
  const wake = () => tools.forEach(([x, e]) => { if (d.open && x.type === 'tool' && e.isConnected && !e.firstChild) e.append(action(x)); });
  d.ontoggle = wake;
  if (t.un) b.append(el('p', 'un', `${U('unk')}: ${T(t.un)}`));
  if (t.src.length && today() > D.recheckBy) b.append(el('p', 'un', U('stale')));
  if (t.src.length) { const p = el('p', 'small', `${U('checked')} · ${U('sources')}: `); t.src.forEach((k, i) => { const [n, u] = D.src[k]; if (i) p.append(', '); p.append(u ? a('', u, n, true) : n); }); b.append(p); }
  d.append(el('summary', null, T(t.t)), b); return d;
}
// 첫 화면의 찾기. 할 일과 30가지 답을 함께 찾는다. 여행객이 흔히 쓰는 다른 말은 KW에 둔다
const KW = {
  'move/taxi': 'uber grab cab kakao k.ride ウーバー 打车 叫车 的士 우버 카카오', 'pass/taxi': 'uber grab cab kakao ウーバー 打车 叫车 的士 우버 카카오', 'move/map': 'google maps navigation directions lost way グーグル 谷歌 구글', 'move/last': 'metro midnight 終電 末班车 末班車 막차', 'move/train': 'ktx srt korail busan 新幹線 高铁 高鐵', 'move/bus': 'coach intercity 長距離',
  'arrive/net': 'wifi wi-fi sim esim data roaming ネット 上网 上網 流量 와이파이 유심', 'arrive/pay': 'credit card visa mastercard money currency exchange atm cash tmoney metro 両替 换钱 換錢 환전', 'arrive/city': 'arex airport train 空港 机场 機場 공항철도', 'arrive/keta': 'immigration entry 비자', 'pass/cash': 'withdraw withdrawal money 引き出し 取钱 提款 取款 출금',
  'eat/avoid': 'allergy allergic vegan vegetarian halal gluten peanut nuts pork アレルギー ベジタリアン ハラル 过敏 過敏 素食 清真 알레르기 채식 할랄', 'eat/near': 'restaurant food hungry dinner lunch breakfast レストラン 餐厅 餐廳 맛집', 'eat/price': 'cheap budget 安い 便宜 싼', 'eat/order': 'alone solo single 一人 ひとり 혼밥',
  'help/sick': 'ambulance hospital emergency injured fire 救急車 救护车 救護車 병원', 'help/doctor': 'hospital pharmacy medicine clinic fever 病院 薬 医院 醫院 药 藥 약국 병원', 'help/police': 'stolen theft crime 盗難 被偷 도둑', 'help/lost': 'phone wallet bag left behind lost 忘れ物 落とし物 丢 遺失 분실', 'help/passport': 'embassy 大使館 大使馆 대사관', 'help/silent': 'text deaf mute 聴覚 听障 聽障', 'help/talk': 'translate translation interpreter english papago 翻訳 翻译 翻譯 번역 통역',
  'see/tax': 'vat duty free refund 免税 退税 退稅', 'see/open': 'closed hours holiday gyeongbokgung palace 休館 休馆 休館 휴관', 'see/links': 'luggage locker storage weather prayer wheelchair rental car ロッカー 荷物 行李 寄存 날씨 짐', 'leave/when': 'flight airport 空港 机场 機場 공항', 'leave/refund': 'vat tax 免税 退税 退稅', 'leave/left': 't-money tmoney balance refund 残高 余额 餘額 잔액'
};
const STOP = new Set('a an the i my me is it in on of to do does can for and or how what where when with use using work works need get have no not korea korean seoul'.split(' '));
const grams = q => q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).flatMap(w => /[\u3040-\u9fff가-힣]/.test(w) ? (w.length < 3 ? [w] : [...w].slice(1).map((c, i) => w[i] + c)) : STOP.has(w) ? [] : [w.length > 3 ? w.replace(/(es|s)$/, '') : w]);
function search(q, rows) {
  const ws = [...new Set(grams(q))]; if (!ws.length) return [];
  const hit = (h, w) => /[\u3040-\u9fff가-힣]/.test(w) ? h.includes(w) : new RegExp('(^|[^a-z0-9])' + w.replace(/[^a-z0-9]/g, '')).test(h);
  return rows.map(r => { let n = 0, p = 0; for (const w of ws) { const v = hit(r.head, w) ? 4 : hit(r.body, w) ? 1 : 0; if (v) n++; p += v; } return { r, p, ok: n >= Math.ceil(ws.length / 2) }; }).filter(x => x.ok && x.p > 1).sort((x, y) => y.p - x.p).slice(0, 6).map(x => x.r);
}
const plain = s => s.toLowerCase().replace(/t-money/g, 't-money tmoney').replace(/wi-fi/g, 'wifi');
const rowsOf = (tasks, items, l) => {
  const two = o => [o[l], o.en].filter(Boolean).join(' ');
  return [...items.map(x => ({ to: 'pass/' + x.id, t: x.q, head: plain([two(x.t), two(x.q), KW['pass/' + x.id] || ''].join(' ')), body: plain(two(x.s)) })), ...tasks.map(({ g, t }) => ({ to: g + '/' + t.id, t: t.t, head: plain([two(t.t), KW[g + '/' + t.id] || ''].join(' ')), body: plain(t.s.map(two).join(' ')) }))];
};
function finder() {
  const box = el('form', 'finder'), [l, i] = field(U('findl'), '', { type: 'search', placeholder: U('find'), autocomplete: 'off', enterKeyHint: 'search' }), out = el('div'); out.setAttribute('role', 'status');
  let rows = null;
  const draw = async () => {
    const q = i.value.trim(); if (!q) return out.replaceChildren();
    if (!rows) { const P = await load('pass').catch(() => ({ items: [] })); rows = rowsOf(D.groups.flatMap(g => g.tasks.map(t => ({ g: g.id, t }))), P.items, lang); if (q !== i.value.trim()) return draw(); }
    const got = search(q, rows); if (!got.length && !grams(q).length) return out.replaceChildren();
    const ul = el('ul', 'hits'); ul.append(...got.map(r => { const li = el('li'); li.append(a('', '#' + r.to, T(r.t))); return li; }));
    out.replaceChildren(got.length ? ul : el('p', 'small', U('nofind')));
  };
  i.oninput = draw; box.onsubmit = e => { e.preventDefault(); out.querySelector('a')?.focus(); }; box.append(l, out); return box;
}
// 첫 화면의 얼굴. 직원이 보게 될 한국어를 그대로 보여 주고, 누르면 카드를 만드는 곳으로 간다
const FACE = [['eat/avoid/allergy', '알레르기가 있어요', 'c1'], ['move/taxi', '이곳으로 가 주세요', 'c2'], ['eat/order', '혼자 왔습니다', 'c3'], ['help/silent', '도와주세요', 'c4']];
function cards() {
  const ul = el('ul', 'face');
  ul.append(...FACE.map(([to, ko, k]) => { const li = el('li'), x = a(to === 'help/silent' ? 'urgent' : '', '#' + to), b = el('b', 'notranslate', ko); b.lang = 'ko'; b.translate = false; x.append(b); if (lang !== 'ko') x.append(el('span', null, U(k))); li.append(x); return li; }));
  return ul;
}
// 설치 안내. 브라우저가 허락하면 단추로 바로 설치하고, 아니면 그 기기의 방법을 적는다. 이미 설치한 창에서는 보이지 않는다
let asker = null;
const MAC = /Macintosh/.test(UA) && !IOS, SAFARI = /Safari\//.test(UA) && !/Chrome|Chromium|Edg|OPR/.test(UA);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const howto = () => IOS ? ['inst_ios'] : ANDROID ? ['inst_android'] : MAC ? (SAFARI ? ['inst_mac'] : ['inst_pc', 'inst_mac']) : ['inst_pc'];
function installer() {
  if (installed()) return '';
  const d = el('details', 'install'), b = el('div', 'body'); d.id = 'install'; b.append(el('p', 'small', U('instwhy')));
  if (asker) b.append(button('btn main', U('instgo'), async () => { const x = asker; asker = null; await x.prompt(); await x.userChoice.catch(() => {}); drawInstaller(); }));
  else b.append(...howto().map(k => el('p', null, U(k))));
  d.append(el('summary', null, U('inst')), b); return d;
}
function drawInstaller() { const old = $('install'); if (!old) return; const open = old.open, next = installer(); if (next) next.open = open; old.replaceWith(next); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); asker = e; drawInstaller(); });
addEventListener('appinstalled', () => { tally('installed', true); asker = null; $('install')?.remove(); });
function home() {
  const line = el('ol', 'line');
  line.append(...D.groups.map(g => { const li = el('li'), s = a('stop' + (g.id === 'help' ? ' help' : ''), '#' + g.id), w = el('span'); w.append(el('b', null, T(g.name)), el('span', null, T(g.sub))); s.append(w); li.append(s); return li; }));
  const mine = el('div', 'box');
  if (stay.name || stay.addr) mine.append(el('p', 'small', U('mystay')), el('p', null, stay.name || stay.addr), naver('btn', stay.addr || stay.name, U('gostay')), action({ type: 'staysay' }));
  else mine.append(a('btn', '#stay/mine', U('addstay')));
  const pass = a('passlink', '#pass', ''); pass.append(el('b', null, U('passt')), el('span', null, U('passs')));
  return [el('h1', 'hero', U('hero')), el('p', 'lead', U('herosub')), cards(), pass, finder(), el('h2', 'part', U('trip')), line, TOOL.place(), mine, installer()];
}
// 막히는 순간 30가지. 근거의 종류(공식, 언론, 민간)를 숨기지 않는다. id를 주면 그 답을 펼친다
const passView = id => lazy(['pass'], (box, P) => {
  const W = k => T(P.ui[k]);
  box.append(el('h1', null, W('title')), el('p', 'small', W('note')));
  if (today() > P.recheckBy) box.append(el('p', 'un', U('stale')));
  for (const c of ['move', 'pay', 'eat', 'more']) box.append(el('h2', null, W('c_' + c)), ...P.items.filter(x => x.c === c).map(x => {
    const d = el('details', 'pass'), h = el('summary'), t = el('span'), b = el('div', 'body'), src = el('p', 'small', U('sources') + ': ');
    d.id = 'pass-' + x.id; t.append(el('span', null, T(x.t)), el('span', 'grade ' + x.g, W(x.g))); h.append(t);
    const facts = [x.ph && `${W('ph')}: ${W('ph_' + x.ph)}`, x.card && `${W('card')}: ${W('card_' + x.card)}`].filter(Boolean).join(' · ');
    if (facts) b.append(el('p', 'facts', facts));
    b.append(el('p', null, T(x.s)));
    if (x.go) b.append(a('btn main', '#' + x.go, W('go')));
    if (x.url) b.append(a('btn', x.url, `${W('open')}: ${new URL(x.url).hostname.replace('www.', '')}`, true));
    x.src.forEach(([k, n, u], i) => src.append(i ? ', ' : '', a('', u, n, true), ` (${W(k)})`));
    b.append(src); d.append(h, b); return d;
  }));
  box.append(el('p', 'small', U('checked')), a('btn', P.feedback, W('fb'), true), el('p', 'small', W('fbnote')));
  const one = id && $('pass-' + id); if (one) { one.open = true; one.scrollIntoView({ block: 'start' }); }
});
// 크롬 같은 브라우저의 자동 번역이 우리 글을 다시 번역해 망가뜨리지 않게 한다. 영어 화면만 다른 언어로 번역할 수 있게 둔다
function guard() {
  const r = document.documentElement, no = lang !== 'en'; r.lang = HTML_LANG[lang]; r.translate = !no; r.classList.toggle('notranslate', no);
  let m = document.querySelector('meta[name="google"]'); if (no && !m) { m = document.createElement('meta'); m.name = 'google'; m.content = 'notranslate'; document.head.append(m); } if (!no) m?.remove();
}
function sosBar() {
  $('sos').setAttribute('aria-label', T(SAFE.emer));
  $('sos').replaceChildren(...[['119', 'n119', 'red'], ['112', 'n112', 'red'], ['1330', 'n1330', '']].map(([n, k, c]) => { const x = a(c, 'tel:' + n); x.append(el('b', null, n), el('span', null, T(SAFE[k]))); return x; }));
}
function failed() {
  if (BOX) return sosBar(); // 안내 쪽에는 앱으로 가는 단추가 남아 있다
  guard(); $('lang').value = lang; sosBar();
  $('main').replaceChildren(el('h1', null, 'Korea Universe'), el('p', null, T(SAFE.fail)));
}
// 인터넷이 없으면 저장해 둔 내용이라고 알린다. 저장이 끝난 기기에서는 그 사실을 맨 아래에 적는다
let ready = false;
function netNote() {
  if (!D) return;
  if (BOX) { $('foot').textContent = U('foot'); return; } // 만든 사람 안내는 안내 쪽에 이미 있다
  let n = $('net'); if (!n) { n = el('p', 'un'); n.id = 'net'; n.setAttribute('role', 'status'); $('main').before(n); }
  n.hidden = navigator.onLine; n.textContent = navigator.onLine ? '' : U('offline');
  $('foot').textContent = U('foot') + (ready ? ' ' + U('kept') : '') + ' ' + U('about');
}
addEventListener('online', netNote); addEventListener('offline', netNote);
if ('serviceWorker' in navigator) { navigator.serviceWorker.register(ROOT + 'sw.js').catch(() => {}); navigator.serviceWorker.ready.then(() => { ready = true; netNote(); }).catch(() => {}); }
function render(focus) {
  if (!D) { if (broken) failed(); return; }
  if (BOX) { guard(); netNote(); sosBar(); BOX.replaceChildren(TOOL.avoid()); return; }
  const [gid, tid] = location.hash.slice(1).split('/'), g = D.groups.find(x => x.id === gid), m = $('main');
  guard(); $('lang').value = lang; netNote();
  sosBar();
  document.title = (g ? T(g.name) + ' · ' : '') + 'Korea Universe';
  if (gid === 'pass') m.replaceChildren(a('back', '#', '← ' + U('back')), passView(tid));
  else if (g) { m.replaceChildren(a('back', '#', '← ' + U('back')), el('h1', null, T(g.name)), ...g.tasks.map(t => task(g, t, t.id === tid))); } else m.replaceChildren(...home());
  if (focus) { const d = g && tid && $(`${gid}-${tid}`); if (d) { d.scrollIntoView({ block: 'start' }); d.firstChild.focus({ preventScroll: true }); } else { scrollTo(0, 0); m.focus({ preventScroll: true }); } }
}
$('card-close').onclick = () => $('card').close();
if (!BOX) $('lang').onchange = e => { lang = e.target.value; store.set('lang', lang); const open = [...document.querySelectorAll('details[open]')].map(d => d.id); render(); open.forEach(id => { const d = $(id); if (d) d.open = true; }); };
if (!BOX) addEventListener('hashchange', () => { if ($('card').open) $('card').close(); render(true); }); // 뒤로 가면 띄워 둔 카드도 닫는다
// 뒤로 가기로 돌아오면 다른 화면에서 바꾼 언어를 따른다
addEventListener('pageshow', e => { const l = store.get('lang'); if (e.persisted && D && !BOX && LANGS.includes(l) && l !== lang) { lang = l; render(); } });

const asked = new URLSearchParams(location.search).get('lang'), want = LANGS.includes(asked) ? asked : store.get('lang'), nl = navigator.language || 'en';
const auto = /^zh/i.test(nl) ? (/hant|tw|hk|mo/i.test(nl) ? 'tw' : 'zh') : nl.slice(0, 2);
lang = BOX ? BOX.dataset.lang : LANGS.includes(want) ? want : LANGS.includes(auto) ? auto : 'en';
guard();
fetch(ROOT + 'data/travel.json', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
  D = d;
  if (LANGS.includes(asked) && store.set('lang', asked)) history.replaceState(null, '', location.pathname + location.hash); // 주소에 남은 옛 언어가 다음 선택을 덮지 않게 한다
  try { const s = JSON.parse(store.get('stay')); if (s) { stay = { name: String(s.name || ''), addr: String(s.addr || '') }; if (D.regions[s.r]) { stay.r = s.r; stay.d = String(s.d || ''); area = { r: s.r, d: stay.d }; } } } catch { /* 깨진 값은 버린다 */ }
  render(!!location.hash.slice(1));
  tally(`/${BOX ? 'diet' : INSTALLED ? 'installed' : 'web'}/${lang}`);
}).catch(() => { broken = true; failed(); });
