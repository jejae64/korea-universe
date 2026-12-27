'use strict';
// 인터넷이 없어도 열리게 한다. 인터넷이 되면 늘 새것을 먼저 쓰고, 안 되거나 4초 넘게 걸리면 저장해 둔 것을 쓴다
// 파일을 더하거나 빼면 FILES와 NAME을 함께 고친다
const NAME = 'ku-3.7';
const FILES = ['index.html', 'travel.js', 'travel.css', 'open.html', 'app.js', 'engine.js', 'style.css', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'icon-apple.png', 'en/diet.html', 'ja/diet.html', 'zh/diet.html', 'tw/diet.html', 'ko/diet.html', 'data/travel.json', 'data/pass.json', 'data/places.json', 'data/food.json', 'data/stays.json'];
const HOME = new URL('./', self.location).href;
const key = url => { const u = new URL(url); return u.origin + (u.href.split(/[?#]/)[0] === HOME ? new URL('index.html', HOME).pathname : u.pathname); };
const KEEP = new Set(FILES.map(f => new URL(f, HOME).href));

self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ku-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const k = key(e.request.url);
  if (e.request.method !== 'GET' || !KEEP.has(k)) return; // 우리 파일만 다룬다
  const net = fetch(e.request).then(async r => { if (r.ok) { const copy = r.clone(); await caches.open(NAME).then(c => c.put(k, copy)).catch(() => {}); } return r; });
  const late = new Promise(ok => setTimeout(ok, 4000));
  e.respondWith((async () => {
    const old = () => caches.open(NAME).then(c => c.match(k));
    const r = await Promise.race([net.catch(() => null), late]);
    if (r && r.ok) return r;
    return (await old()) || r || net;
  })());
  e.waitUntil(net.catch(() => {}));
});
