// 판정 엔진. 화면과 테스트가 같은 파일을 쓴다. 외부 접속이나 저장을 하지 않는다.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 86400000;
  const RANK = { operator: 2, public: 1, reference: 0 };
  const parse = d => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return null;
    const t = Date.parse(d + 'T00:00:00Z');
    return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === d ? t : null;
  };
  const add = (d, n) => new Date(parse(d) + n * DAY).toISOString().slice(0, 10);
  const dow = d => new Date(parse(d)).getUTCDay();
  const validTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');
  const within = (d, a, b) => (!a || d >= a) && (!b || d <= b);
  // 한국시간 기준 현재 날짜와 시각
  const nowKST = (ms = Date.now()) => {
    const s = new Date(ms + 9 * 3600000).toISOString();
    return { date: s.slice(0, 10), time: s.slice(11, 16) };
  };

  // 일출·일몰(한국시간, NOAA 근사식). 하루를 넘지 않는 한국 위도에서만 쓴다
  function sun(date, { lat, lon }) {
    const rad = Math.PI / 180, y = +date.slice(0, 4), g = 2 * Math.PI / 365 * ((parse(date) - Date.UTC(y, 0, 1)) / DAY);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const de = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(de)) - Math.tan(lat * rad) * Math.tan(de)) / rad;
    const f = m => { m = Math.round(m + 540); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
    return { open: f(720 - 4 * (lon + ha) - eq), close: f(720 - 4 * (lon - ha) - eq) };
  }

  // 휴무 규칙 하나가 이 날짜에 걸리는지 확인하고, 걸리면 이유를 돌려준다
  function closedBy(s, date) {
    if ((s.closedDates || []).includes(date.slice(5))) return { code: 'annual' };
    for (const r of s.holidayRuns || []) {
      let monday = false;
      for (let d = r.start; d <= r.end; d = add(d, 1)) if (dow(d) === 1) monday = true;
      if (!monday) continue;
      if (date === add(r.end, 1)) return { code: 'afterHoliday' };
      if (within(date, r.start, r.end) && dow(date) === 1) return null; // 연휴 월요일은 열고 다음 날 쉰다
    }
    if ((s.closedWeekdays || []).includes(dow(date))) return { code: 'weekly', day: dow(date) };
    if ((s.closedMonthDays || []).includes(+date.slice(8))) return { code: 'monthDays', days: s.closedMonthDays };
    if (s.monthlyClosed && dow(date) === s.monthlyClosed.weekday &&
        Math.ceil(+date.slice(8) / 7) === s.monthlyClosed.nth) return { code: 'monthly', ...s.monthlyClosed };
    if (s.season) {
      const m = date.slice(5), { from, to } = s.season;
      if (!(from <= to ? m >= from && m <= to : m >= from || m <= to)) return { code: 'season', from, to };
    }
    return null;
  }

  // 시간표 하나의 결과: enter가 true면 입장 가능, false면 불가, null이면 시간을 모름
  function readSchedule(s, date, time) {
    const c = closedBy(s, date);
    if (c) return s.closedUnclear ? { enter: null, reason: { code: 'closedUnclear' } } : { enter: false, status: 'CLOSED', reason: c };
    if (s.daylight) s = { ...s, ...sun(date, s.daylight) };
    if (s.sessions) {
      const next = s.sessions.find(x => x >= time);
      return next ? { enter: true, reason: { code: 'session', next } }
                  : { enter: false, status: 'TOO_LATE', reason: { code: 'noSession', last: s.sessions[s.sessions.length - 1] } };
    }
    if (!s.open || !s.close || s.close <= s.open) return { enter: null, reason: { code: 'noHours' } }; // 자정을 넘는 시간표는 지원하지 않는다
    const h = { open: s.open, close: s.close, lastEntry: s.lastEntry };
    if (time < s.open) return { enter: false, status: 'BEFORE_OPEN', reason: { code: 'before', ...h } };
    if (time >= s.close) return { enter: false, status: 'TOO_LATE', reason: { code: 'after', ...h } };
    if (s.lastEntry && time >= s.lastEntry) return { enter: false, status: 'TOO_LATE', reason: { code: 'lastEntry', ...h } };
    return { enter: true, reason: { code: 'hours', ...h } };
  }

  // 날짜가 정해진 조건은 그 기간에만 적용한다
  const conditionsOn = (f, date) => (f.conditions || []).filter(c => within(date, c.start, c.end));

  const GO = ['OPEN', 'CHECK', 'LISTED'];
  const uniq = a => [...new Set(a.filter(Boolean))];

  function core(f, src, date, time) {
    const level = id => RANK[(src[id] || {}).level] ?? -1;
    const beyond = !f.confirmedThrough || date > f.confirmedThrough;
    // 1. 적용 기간이 맞는 예외 공지. 종료일이 없는 공지는 확인 기간까지만 적용한다.
    //    끝 시각이 없으면 그날 끝까지, 자정을 넘기거나 시작 시각이 없으면 종일로 보아 놓치지 않는다
    const ex = (f.exceptions || []).filter(e => level(e.source) >= 1 && within(date, e.start, e.end || f.confirmedThrough));
    const from = e => (e.timeFrom && !(e.timeTo && e.timeTo <= e.timeFrom) ? e.timeFrom : '00:00');
    const to = e => (e.timeTo && e.timeTo > (e.timeFrom || '00:00') ? e.timeTo : '24:00');
    const at = ex.filter(e => time >= from(e) && time < to(e));
    const later = ex.filter(e => from(e) > time && e.effect !== 'special');
    const notes = ex.filter(e => !at.includes(e));
    const by = effect => at.filter(e => e.effect === effect);
    const closed = by('closed'), partial = by('partial'), special = by('special');
    const base = { exceptions: at, notes, sources: uniq(at.map(e => e.source)) };
    // 열거나 일부만 막는다는 공지와 전부 닫는다는 공지가 함께 있으면, 더 높은 등급의 휴무 공지일 때만 휴무로 정한다
    if (closed.length) {
      const top = Math.max(...closed.map(e => level(e.source)));
      return partial.concat(special).some(e => level(e.source) >= top)
        ? { status: 'CONFLICT', reason: { code: 'noticeConflict' }, ...base }
        : { status: 'CLOSED', reason: { code: 'notice' }, ...base };
    }
    // 2. 확인 기간 밖이면 평소 규칙으로 방문 가능 여부를 정하지 않는다
    if (beyond) return { status: 'UNKNOWN', reason: { code: 'beyond', through: f.confirmedThrough }, ...base };
    // 3. 이 날짜에 적용되는 시간표. 특별 운영 공지가 있으면 모두 읽어 비교한다
    const all = special.length ? special.map(e => ({ ...e.schedule, source: e.source }))
      : (f.schedules || []).filter(s => level(s.source) >= 1 && within(date, s.start, s.end));
    if (!all.length) return { status: 'UNKNOWN', reason: { code: 'noOfficial' }, ...base };
    const read = all.map(s => ({ s, r: readSchedule(s, date, time) }));
    const known = read.filter(x => x.r.enter !== null);
    base.sources = uniq(all.flatMap(s => [s.source, ...(s.also || [])]).concat(base.sources));
    if (uniq(known.map(x => String(x.r.enter))).length > 1) return { status: 'CONFLICT', reason: { code: 'scheduleConflict', read: known.map(x => ({ source: x.s.source, ...x.r })) }, ...base };
    if (!known.length) return { status: 'UNKNOWN', reason: read[0].r.reason, ...base };
    const pick = known.sort((a, b) => level(b.s.source) - level(a.s.source))[0];
    base.weakSource = level(pick.s.source) < 2;
    if (!pick.r.enter) return { status: pick.r.status, reason: pick.r.reason, ...base };
    if (partial.length) return { status: 'PARTIAL', reason: pick.r.reason, ...base };
    // 4. 운영자 근거가 없으면 LISTED. 당일 조건이나 그날 뒤에 시작되는 통제가 있으면 CHECK
    const soon = later.sort((a, b) => (from(a) < from(b) ? -1 : 1))[0];
    if (soon) base.later = { from: from(soon), effect: soon.effect };
    const status = base.weakSource ? 'LISTED' : soon || conditionsOn(f, date).length ? 'CHECK' : 'OPEN';
    return { status, reason: pick.r.reason, ...base };
  }

  function evaluate(f, src, date, time, now) {
    if (parse(date) === null || !validTime(time)) return { status: 'INVALID', reason: { code: 'input' }, sources: [] };
    if (!f) return { status: 'UNKNOWN', reason: { code: 'noPlace' }, sources: [] };
    if (date < now.date || (date === now.date && time < now.time)) return { status: 'INVALID', reason: { code: 'past' }, sources: [] };
    if (f.fetchFailed) return { status: 'UNKNOWN', reason: { code: 'fetchFailed' }, sources: [] };
    const r = core(f, src, date, time);
    // 재확인 기한이 지나면 마지막 결과를 참고로만 보여 준다
    if (!f.recheckBy || now.date > f.recheckBy) return { ...r, status: 'STALE', last: r.status, lastReason: r.reason, reason: { code: 'stale', by: f.recheckBy } };
    // 방문일이 재확인 기한 뒤면 그 사이 바뀔 수 있으므로 "운영 예정"으로 끝내지 않는다
    if (date > f.recheckBy) return { ...r, status: r.status === 'OPEN' ? 'CHECK' : r.status, recheck: f.recheckBy };
    return r;
  }

  // 같은 시각에 막히지 않는 가장 가까운 날. 확인 기간 안에서만 찾는다
  function nextDate(f, src, date, time, now) {
    if (!f || !f.confirmedThrough || parse(date) === null) return null;
    for (let d = add(date, 1), i = 0; d <= f.confirmedThrough && i < 60; d = add(d, 1), i++) {
      const r = evaluate(f, src, d, time, now);
      if (GO.includes(r.status)) return { date: d, status: r.status };
    }
    return null;
  }

  // 같은 도착 시각으로 7일을 비교한다. 지난 날짜는 빼고 오늘 이후만 보여 준다
  function week(f, src, date, time, now) {
    if (parse(date) === null || date < now.date) return [];
    return Array.from({ length: 7 }, (_, i) => add(date, i)).map(d => ({ date: d, status: evaluate(f, src, d, time, now).status }));
  }

  // 대안. 연결된 시설은 같은 날짜로 다시 판정하고, 막혀 있으면 "같은 목적 유지"로 보여 주지 않는다
  function alternatives(f, data, date, time, now) {
    const out = [];
    const res = evaluate(f, data.sources, date, time, now);
    if (!f || res.status === 'INVALID') return out;
    if (['CLOSED', 'BEFORE_OPEN', 'TOO_LATE', 'PARTIAL'].includes(res.status)) {
      const n = nextDate(f, data.sources, date, time, now);
      if (n) out.push({ kind: 'change', auto: 'nextDate', ...n });
    }
    // 시각만 바꾸면 되는 경우: 같은 날 입장할 수 있는 시각을 실제로 판정해 보고 보여 준다
    if (['BEFORE_OPEN', 'TOO_LATE'].includes(res.status)) {
      const c = res.reason, sch = f.schedules.find(s => s.sessions && closedBy(s, date) === null);
      const first = c.open && date === now.date && now.time > c.open ? now.time : c.open;
      // 시간표가 여러 개면 가장 이른 마감까지만 안내한다. 그 뒤에는 출처끼리 답이 다르다
      const latest = x => [x.lastEntry || x.close, ...(f.schedules.some(s => s.open === x.open && s.close === x.close) ? f.schedules.filter(s => s.open && within(date, s.start, s.end) && !closedBy(s, date)).map(s => s.lastEntry || s.close) : [])].filter(Boolean).sort()[0];
      const times = c.open ? [first] : sch ? sch.sessions : [];
      const ok = times.filter(t => GO.includes(evaluate(f, data.sources, date, t, now).status));
      if (ok.length) out.push({ kind: 'change', auto: 'sameDay', time: ok[ok.length - 1], from: first, before: latest(c), sessions: c.open ? null : ok });
    }
    for (const a of f.alternatives || []) {
      if (a.when && !a.when.includes(res.status)) continue;
      const o = { ...a };
      if (a.facility) {
        const g = data.facilities.find(x => x.id === a.facility);
        const r = evaluate(g, data.sources, date, time, now);
        o.linked = r.status;
        if (a.kind === 'same' && !GO.includes(r.status)) {
          const n = nextDate(g, data.sources, date, time, now);
          o.kind = n ? 'change' : 'unverified'; o.next = n;
        }
      }
      out.push(o);
    }
    const order = { same: 0, change: 1, unverified: 2 };
    return out.sort((a, b) => order[a.kind] - order[b.kind]);
  }

  return { evaluate, alternatives, nextDate, week, conditionsOn, nowKST, add, dow, parse, closedBy, sun };
});
