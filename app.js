'use strict';
const $ = id => document.getElementById(id);
const T = {
  en: {
    title: 'Is it open when I get there?', place: 'Place', part: 'What do you want to visit?', date: 'Visit date', time: 'Arrival time (Korea)',
    choose: 'Choose a place', ask: 'Choose a place, date and arrival time to see the result.', askPart: 'One more step: choose what you want to visit above.',
    status: { OPEN: 'Scheduled to be open', CHECK: 'Scheduled, but confirm on the day', LISTED: 'Hours listed, not confirmed by the operator', CLOSED: 'Closed', PARTIAL: 'Partly closed', BEFORE_OPEN: 'Not open yet at that time', TOO_LATE: 'Too late to enter', CONFLICT: 'Official sources disagree', UNKNOWN: 'Not confirmed', STALE: 'Information is out of date', INVALID: 'Check the date and time' },
    advice: { OPEN: 'This is the published schedule, not a live check.', CHECK: 'Check the official page before you leave.', LISTED: 'This comes from a tourism site only. Ask the operator before you go.', PARTIAL: 'See which part is closed below.', CONFLICT: 'Do not rely on either one. Ask the operator before you go.', UNKNOWN: 'We cannot say it is open. Check with the operator before you go.', STALE: 'Open the official page and check again before you go.' },
    why: 'Exceptions and conditions', alt: 'Alternatives', src: 'Sources', hints: 'Other information we found', hintNote: 'Not enough to say it is open.',
    kind: { same: 'Same purpose', change: 'Change time or place', unverified: 'Not verified' }, noAlt: 'No verified alternative was found.',
    cost: 'Extra time and cost are not verified.', next: d => `Next date not ruled out at the same time: ${d}`, use: 'Check this date', useTime: x => `Check ${x}`, same: a => a.sessions ? `Same day, sessions at ${a.sessions.join(', ')}` : `Same day, arrive from ${a.from} and before ${a.before}`, see: 'Check this option', linked: s => `On your date: ${s}`, linkedNext: d => `Next possible date: ${d}`,
    level: { operator: 'Operator', public: 'Public tourism site', reference: 'Reference only' }, checked: 'Checked', recheckBy: 'Check again by', orig: 'Original text', olang: { ko: 'Korean', en: 'English', es: 'Spanish', zh: 'Chinese' },
    week: tm => `Same time (${tm}), 7 days`, daily: 'Every day',
    map: 'Open in Google Maps', through: 'Confirmed through', loadFail: 'The data could not be loaded. Do not assume the place is open. Check the operator’s official page.',
    foot: 'Schedules were checked by hand on 26 December 2026 and are not live. No account, ads or location tracking.', virtual: 'VIRTUAL TEST DATA. Not real places.', days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], last: s => `Last known result: ${s}.`, weakNo: 'This comes from a tourism site, not the operator.', later: l => `${l.effect === 'closed' ? 'It closes' : 'Part of it closes'} at ${l.from} that day.`, recheck: d => `Your visit is after our next check date (${d}). Check again before you go.`, period: 'Published / applies', can: 'You can enter', cannot: 'You cannot enter'
  },
  ko: {
    title: '도착할 때 열려 있을까요?', place: '장소', part: '무엇을 보러 가나요?', date: '방문일', time: '도착 시각(한국시간)',
    choose: '장소를 고르세요', ask: '장소, 날짜, 도착 시각을 고르면 결과가 나옵니다.', askPart: '하나 남았습니다. 위에서 볼 곳을 고르세요.',
    status: { OPEN: '운영 예정', CHECK: '예정돼 있으나 당일 확인 필요', LISTED: '관광 안내에만 있는 시간, 운영자 미확인', CLOSED: '운영하지 않음', PARTIAL: '일부 통제', BEFORE_OPEN: '그 시각에는 아직 열지 않음', TOO_LATE: '입장하기에 늦음', CONFLICT: '공식 안내가 서로 다름', UNKNOWN: '확인되지 않음', STALE: '정보가 오래됨', INVALID: '날짜와 시각을 확인하세요' },
    advice: { OPEN: '공개된 일정이며 실시간 확인 결과가 아닙니다.', CHECK: '출발하기 전에 공식 화면을 확인하세요.', LISTED: '공공 관광 안내에서만 찾은 시간입니다. 출발하기 전에 운영자에게 확인하세요.', PARTIAL: '통제되는 구역을 아래에서 확인하세요.', CONFLICT: '어느 쪽도 믿고 출발하지 마세요. 운영자에게 먼저 확인하세요.', UNKNOWN: '열려 있다고 말할 수 없습니다. 운영자에게 먼저 확인하세요.', STALE: '공식 화면을 열어 다시 확인하세요.' },
    why: '예외와 조건', alt: '대안', src: '출처', hints: '그 밖에 찾은 정보', hintNote: '열려 있다고 판단하기에는 부족합니다.',
    kind: { same: '같은 목적 유지', change: '시간·장소 변경', unverified: '확인 불가' }, noAlt: '확인된 대안을 찾지 못했습니다.',
    cost: '추가 시간과 비용은 확인되지 않았습니다.', next: d => `같은 시각에 막히지 않는 다음 날짜: ${d}`, use: '이 날짜로 확인', useTime: x => `${x}로 확인`, same: a => a.sessions ? `같은 날 회차: ${a.sessions.join(', ')}` : `같은 날 ${a.from}부터 ${a.before} 전까지 도착`, see: '이 대안 확인', linked: s => `선택한 날짜의 상태: ${s}`, linkedNext: d => `가능성이 있는 다음 날짜: ${d}`,
    level: { operator: '운영자', public: '공공 관광 안내', reference: '참고용' }, checked: '확인', recheckBy: '재확인 기한', orig: '원문', olang: { ko: '한국어', en: '영어', es: '스페인어', zh: '중국어' },
    week: tm => `같은 시각(${tm})으로 7일 비교`, daily: '매일',
    map: '구글 지도에서 열기', through: '확인된 기간', loadFail: '자료를 불러오지 못했습니다. 열려 있다고 생각하지 말고 운영자의 공식 화면을 확인하세요.',
    foot: '2026년 12월 26일에 사람이 확인한 일정이며 실시간 정보가 아닙니다. 계정, 광고, 위치 추적이 없습니다.', virtual: '가상 시험 자료입니다. 실제 장소가 아닙니다.', days: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'], last: s => `마지막으로 확인한 결과: ${s}.`, weakNo: '운영자가 아닌 관광 안내에서 찾은 내용입니다.', later: l => `이날 ${l.from}부터 ${l.effect === 'closed' ? '문을 닫습니다' : '일부를 통제합니다'}.`, recheck: d => `방문일이 재확인 기한(${d})보다 뒤입니다. 가기 전에 다시 확인하세요.`, period: '게시·적용', can: '입장 가능', cannot: '입장 불가'
  },
  ja: {
    title: '着いた時に開いていますか?', place: '場所', part: '何を見に行きますか?', date: '行く日', time: '到着時刻(韓国時間)',
    choose: '場所を選んでください', ask: '場所、日付、到着時刻を選ぶと結果が出ます。', askPart: 'あと一つです。上で見たい所を選んでください。',
    status: { OPEN: '開いている予定です', CHECK: '予定はありますが、当日に確認してください', LISTED: '観光案内だけにある時間です。運営者には未確認', CLOSED: '休みです', PARTIAL: '一部が閉まっています', BEFORE_OPEN: 'その時刻はまだ開いていません', TOO_LATE: '入場に間に合いません', CONFLICT: '公式の案内が食い違っています', UNKNOWN: '確認できていません', STALE: '情報が古くなっています', INVALID: '日付と時刻を確認してください' },
    advice: { OPEN: '公表された予定です。今の状況を確かめたものではありません。', CHECK: '出発前に公式ページを確認してください。', LISTED: '観光サイトだけで見つけた時間です。行く前に運営者に確認してください。', PARTIAL: '閉まっている場所を下で確認してください。', CONFLICT: 'どちらも当てにせず、先に運営者に確認してください。', UNKNOWN: '開いているとは言えません。先に運営者に確認してください。', STALE: '行く前に公式ページを開いて、もう一度確認してください。' },
    why: '例外と条件', alt: '代わりの案', src: '出典', hints: 'そのほかに見つけた情報', hintNote: '開いていると判断するには足りません。',
    kind: { same: '目的は同じ', change: '時間や場所を変える', unverified: '未確認' }, noAlt: '確認できた代わりの案はありません。',
    cost: '追加の時間と費用は確認できていません。', next: d => `同じ時刻で行ける可能性がある次の日: ${d}`, use: 'この日で確認', useTime: x => `${x}で確認`, same: a => a.sessions ? `同じ日の回: ${a.sessions.join('、')}` : `同じ日の${a.from}から${a.before}より前に到着`, see: 'この案を確認', linked: s => `選んだ日の状態: ${s}`, linkedNext: d => `可能性がある次の日: ${d}`,
    level: { operator: '運営者', public: '公共の観光サイト', reference: '参考' }, checked: '確認', recheckBy: '再確認の期限', orig: '原文', olang: { ko: '韓国語', en: '英語', es: 'スペイン語', zh: '中国語' },
    week: tm => `同じ時刻(${tm})で7日間を比べる`, daily: '毎日',
    map: 'Googleマップで開く', through: '確認済みの期間', loadFail: '情報を読み込めませんでした。開いているとは考えず、運営者の公式ページを確認してください。',
    foot: '2026年12月26日に人が確認した予定で、リアルタイムの情報ではありません。登録、広告、位置の追跡はありません。', virtual: '仮のテスト用データです。実在の場所ではありません。', days: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'], last: s => `最後に確認した結果: ${s}。`, weakNo: '運営者ではなく、観光サイトの情報です。', later: l => `この日は${l.from}から${l.effect === 'closed' ? '閉まります' : '一部が閉まります'}。`, recheck: d => `行く日が再確認の期限(${d})より後です。行く前にもう一度確認してください。`, period: '掲載・適用', can: '入れる', cannot: '入れない'
  },
  zh: {
    title: '到达时开放吗?', place: '地点', part: '想参观什么?', date: '前往日期', time: '到达时间(韩国时间)',
    choose: '请选择地点', ask: '选择地点、日期和到达时间后显示结果。', askPart: '还差一步:请在上方选择想参观的部分。',
    status: { OPEN: '预计开放', CHECK: '有安排,但请当天确认', LISTED: '仅旅游网站列出时间,运营方未确认', CLOSED: '不开放', PARTIAL: '部分关闭', BEFORE_OPEN: '那时还没开门', TOO_LATE: '已来不及入场', CONFLICT: '官方信息不一致', UNKNOWN: '未能确认', STALE: '信息已过期', INVALID: '请检查日期和时间' },
    advice: { OPEN: '这是公布的安排,不是实时确认的结果。', CHECK: '出发前请查看官方页面。', LISTED: '这个时间只来自旅游网站。出发前请向运营方确认。', PARTIAL: '请在下方查看哪些区域关闭。', CONFLICT: '两种说法都不要轻信。请先向运营方确认。', UNKNOWN: '不能说它开放。请先向运营方确认。', STALE: '出发前请打开官方页面再次确认。' },
    why: '例外与条件', alt: '其他选择', src: '来源', hints: '找到的其他信息', hintNote: '不足以判断是否开放。',
    kind: { same: '目的相同', change: '更改时间或地点', unverified: '未确认' }, noAlt: '没有找到已确认的其他选择。',
    cost: '额外的时间和费用未经确认。', next: d => `同一时间下一个可能的日期:${d}`, use: '查看这一天', useTime: x => `查看${x}`, same: a => a.sessions ? `当天的场次:${a.sessions.join('、')}` : `当天${a.from}起、${a.before}之前到达`, see: '查看这个选择', linked: s => `所选日期的状态:${s}`, linkedNext: d => `下一个可能的日期:${d}`,
    level: { operator: '运营方', public: '公共旅游网站', reference: '仅供参考' }, checked: '确认于', recheckBy: '再次确认期限', orig: '原文', olang: { ko: '韩语', en: '英语', es: '西班牙语', zh: '中文' },
    week: tm => `同一时间(${tm})的7天对比`, daily: '每天',
    map: '在谷歌地图中打开', through: '已确认至', loadFail: '无法加载信息。请不要认为它开放,请查看运营方的官方页面。',
    foot: '安排由人工于2026年12月26日确认,不是实时信息。无需账号,没有广告,不追踪位置。', virtual: '虚拟测试数据,并非真实地点。', days: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'], last: s => `上次确认的结果:${s}。`, weakNo: '这来自旅游网站,不是运营方。', later: l => `当天${l.from}起${l.effect === 'closed' ? '关闭' : '部分关闭'}。`, recheck: d => `前往日期晚于再次确认期限(${d})。出发前请再次确认。`, period: '发布 / 适用', can: '可以入场', cannot: '不能入场'
  },
  tw: {
    title: '到達時開放嗎?', place: '地點', part: '想參觀什麼?', date: '前往日期', time: '到達時間(韓國時間)',
    choose: '請選擇地點', ask: '選擇地點、日期和到達時間後會顯示結果。', askPart: '還差一步:請在上方選擇想參觀的部分。',
    status: { OPEN: '預計開放', CHECK: '有安排,但請當天確認', LISTED: '僅旅遊網站列出時間,營運單位未確認', CLOSED: '不開放', PARTIAL: '部分關閉', BEFORE_OPEN: '那時還沒開門', TOO_LATE: '已來不及入場', CONFLICT: '官方資訊不一致', UNKNOWN: '未能確認', STALE: '資訊已過期', INVALID: '請檢查日期和時間' },
    advice: { OPEN: '這是公布的安排,不是即時確認的結果。', CHECK: '出發前請查看官方頁面。', LISTED: '這個時間只來自旅遊網站。出發前請向營運單位確認。', PARTIAL: '請在下方查看哪些區域關閉。', CONFLICT: '兩種說法都不要輕信。請先向營運單位確認。', UNKNOWN: '不能說它開放。請先向營運單位確認。', STALE: '出發前請打開官方頁面再次確認。' },
    why: '例外與條件', alt: '其他選擇', src: '來源', hints: '找到的其他資訊', hintNote: '不足以判斷是否開放。',
    kind: { same: '目的相同', change: '更改時間或地點', unverified: '未確認' }, noAlt: '沒有找到已確認的其他選擇。',
    cost: '額外的時間和費用未經確認。', next: d => `同一時間下一個可能的日期:${d}`, use: '查看這一天', useTime: x => `查看${x}`, same: a => a.sessions ? `當天的場次:${a.sessions.join('、')}` : `當天${a.from}起、${a.before}之前到達`, see: '查看這個選擇', linked: s => `所選日期的狀態:${s}`, linkedNext: d => `下一個可能的日期:${d}`,
    level: { operator: '營運單位', public: '公共旅遊網站', reference: '僅供參考' }, checked: '確認於', recheckBy: '再次確認期限', orig: '原文', olang: { ko: '韓語', en: '英語', es: '西班牙語', zh: '中文' },
    week: tm => `同一時間(${tm})的7天比較`, daily: '每天',
    map: '在Google地圖中開啟', through: '已確認至', loadFail: '無法載入資訊。請不要認為它開放,請查看營運單位的官方頁面。',
    foot: '安排由人工於2026年12月26日確認,不是即時資訊。無需帳號,沒有廣告,不追蹤位置。', virtual: '虛擬測試資料,並非真實地點。', days: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'], last: s => `上次確認的結果:${s}。`, weakNo: '這來自旅遊網站,不是營運單位。', later: l => `當天${l.from}起${l.effect === 'closed' ? '關閉' : '部分關閉'}。`, recheck: d => `前往日期晚於再次確認期限(${d})。出發前請再次確認。`, period: '發布 / 適用', can: '可以入場', cannot: '不能入場'
  }
};
// 결과의 이유 문장. 판정은 engine.js가 하고 여기서는 말만 바꾼다. h는 시간 이유, notice는 공지 문장이 없을 때
const WHY = {
  en: {
    h: c => `Hours ${c.open}–${c.close}${c.lastEntry ? `, last entry ${c.lastEntry}` : ''}.`,
    annual: () => 'Closed on this date every year.', weekly: (c, d) => `Closed every ${d[c.day]}.`,
    monthly: (c, d) => `Closed on the ${['', 'first', 'second', 'third', 'fourth', 'fifth'][c.nth]} ${d[c.weekday]} of every month.`, monthDays: c => `Closed on day ${c.days.join(' and ')} of every month.`,
    closedUnclear: () => 'The halls are closed that day. The operator does not say if the outdoor area opens.', afterHoliday: () => 'Closed the day after a holiday period that includes a Monday.',
    season: c => `Out of season. It runs from ${c.from} to ${c.to} (month-day).`, session: c => `The next session after you arrive is ${c.next}.`, noSession: c => `The last session is at ${c.last}.`,
    notice: () => 'A notice applies to this date.', conflict: () => 'One source says you can enter and another says you cannot.', noHours: () => 'It is not a regular closing day, but hours for this date were not found.', noOfficial: () => 'No hours from the operator were found.',
    beyond: c => `Checked only through ${c.through || '-'}. Later dates may change.`, fetchFailed: () => 'The official page could not be loaded.', stale: c => `It should have been checked again by ${c.by || '-'}.`, past: () => 'That date or time has already passed.', input: () => 'Enter the date and time again.'
  },
  ko: {
    h: c => `운영시간 ${c.open}~${c.close}${c.lastEntry ? `, 입장 마감 ${c.lastEntry}` : ''}.`,
    annual: () => '해마다 쉬는 날입니다.', weekly: (c, d) => `매주 ${d[c.day]}에 쉽니다.`,
    monthly: (c, d) => `매월 ${['', '첫째', '둘째', '셋째', '넷째', '다섯째'][c.nth]} ${d[c.weekday]}에 쉽니다.`, monthDays: c => `매월 ${c.days.join('일, ')}일에 쉽니다.`,
    closedUnclear: () => '실내 휴관일입니다. 이날 야외를 여는지는 운영자 안내에 없습니다.', afterHoliday: () => '월요일이 낀 연휴의 다음 날이라 쉽니다.',
    season: c => `운영 기간(${c.from}~${c.to})이 아닙니다.`, session: c => `도착 뒤 첫 회차는 ${c.next}입니다.`, noSession: c => `마지막 회차는 ${c.last}입니다.`,
    notice: () => '이 날짜에 적용되는 공지가 있습니다.', conflict: () => '한쪽은 입장할 수 있다고 하고 다른 쪽은 들어갈 수 없다고 합니다.', noHours: () => '정기휴무일은 아니지만 이 날짜의 운영시간을 찾지 못했습니다.', noOfficial: () => '운영자가 안내한 시간을 찾지 못했습니다.',
    beyond: c => `${c.through || '-'}까지만 확인했습니다. 그 뒤 일정은 바뀔 수 있습니다.`, fetchFailed: () => '공식 화면을 불러오지 못했습니다.', stale: c => `재확인 기한(${c.by || '-'})이 지났습니다.`, past: () => '이미 지난 날짜나 시각입니다.', input: () => '날짜와 시각을 다시 입력하세요.'
  },
  ja: {
    h: c => `営業・開館時間 ${c.open}〜${c.close}${c.lastEntry ? `、入場は${c.lastEntry}まで` : ''}。`,
    annual: () => '毎年この日は休みです。', weekly: (c, d) => `毎週${d[c.day]}は休みです。`,
    monthly: (c, d) => `毎月第${c.nth}${d[c.weekday]}は休みです。`, monthDays: c => `毎月${c.days.join('日と')}日は休みです。`,
    closedUnclear: () => '屋内の休館日です。この日に屋外が開くかは、運営者の案内にありません。', afterHoliday: () => '月曜日を含む連休の翌日なので休みです。',
    season: c => `運営期間(${c.from}〜${c.to})ではありません。`, session: c => `到着後の最初の回は${c.next}です。`, noSession: c => `最後の回は${c.last}です。`,
    notice: () => 'この日に当てはまるお知らせがあります。', conflict: () => '一方は入れると案内し、もう一方は入れないと案内しています。', noHours: () => '定休日ではありませんが、この日の時間は見つかりませんでした。', noOfficial: () => '運営者が案内した時間は見つかりませんでした。',
    beyond: c => `${c.through || '-'}までしか確認していません。その後の予定は変わることがあります。`, fetchFailed: () => '公式ページを読み込めませんでした。', stale: c => `再確認の期限(${c.by || '-'})が過ぎています。`, past: () => 'もう過ぎた日付か時刻です。', input: () => '日付と時刻をもう一度入力してください。'
  },
  zh: {
    h: c => `开放时间${c.open}–${c.close}${c.lastEntry ? `,最晚入场${c.lastEntry}` : ''}。`,
    annual: () => '每年这一天都休息。', weekly: (c, d) => `每周${d[c.day]}休息。`.replace('每周星期', '每周'),
    monthly: (c, d) => `每月第${c.nth}个${d[c.weekday]}休息。`, monthDays: c => `每月${c.days.join('日和')}日休息。`,
    closedUnclear: () => '当天室内闭馆。运营方没有说明室外是否开放。', afterHoliday: () => '包含星期一的连休结束后的第二天休息。',
    season: c => `不在开放期间(${c.from}至${c.to})。`, session: c => `到达后的第一场是${c.next}。`, noSession: c => `最后一场是${c.last}。`,
    notice: () => '有适用于这一天的公告。', conflict: () => '一方说可以入场,另一方说不能入场。', noHours: () => '不是固定休息日,但没有找到这一天的开放时间。', noOfficial: () => '没有找到运营方公布的时间。',
    beyond: c => `只确认到${c.through || '-'}。之后的安排可能变动。`, fetchFailed: () => '无法打开官方页面。', stale: c => `已过再次确认期限(${c.by || '-'})。`, past: () => '该日期或时间已经过去。', input: () => '请重新输入日期和时间。'
  },
  tw: {
    h: c => `開放時間${c.open}–${c.close}${c.lastEntry ? `,最晚入場${c.lastEntry}` : ''}。`,
    annual: () => '每年這一天都休息。', weekly: (c, d) => `每週${d[c.day]}休息。`.replace('每週星期', '每週'),
    monthly: (c, d) => `每月第${c.nth}個${d[c.weekday]}休息。`, monthDays: c => `每月${c.days.join('日和')}日休息。`,
    closedUnclear: () => '當天室內閉館。營運單位沒有說明戶外是否開放。', afterHoliday: () => '包含星期一的連假結束後的隔天休息。',
    season: c => `不在開放期間(${c.from}至${c.to})。`, session: c => `到達後的第一場是${c.next}。`, noSession: c => `最後一場是${c.last}。`,
    notice: () => '有適用於這一天的公告。', conflict: () => '一方說可以入場,另一方說不能入場。', noHours: () => '不是固定休息日,但沒有找到這一天的開放時間。', noOfficial: () => '沒有找到營運單位公布的時間。',
    beyond: c => `只確認到${c.through || '-'}。之後的安排可能變動。`, fetchFailed: () => '無法打開官方頁面。', stale: c => `已過再次確認期限(${c.by || '-'})。`, past: () => '該日期或時間已經過去。', input: () => '請重新輸入日期和時間。'
  }
};
const WHY_KEY = { hours: 'h', before: 'h', after: 'h', lastEntry: 'h', noticeConflict: 'conflict', scheduleConflict: 'conflict' };
const COLOR = { OPEN: 'good', CHECK: 'warn', LISTED: 'none', PARTIAL: 'warn', CLOSED: 'bad', BEFORE_OPEN: 'bad', TOO_LATE: 'bad', CONFLICT: 'warn', UNKNOWN: 'none', STALE: 'none', INVALID: 'none' };
const MARK = { OPEN: '✓', CHECK: '!', LISTED: '?', PARTIAL: '!', CLOSED: '✕', BEFORE_OPEN: '✕', TOO_LATE: '✕', CONFLICT: '≠', UNKNOWN: '?', STALE: '?', INVALID: '?' };
const params = new URLSearchParams(location.search);
const virtual = params.get('test') === '1', review = params.get('view') === 'review';
// 언어는 여행 안내와 같은 자리(ku-lang)에 남겨 오가도 이어지게 한다
const LANGS = ['en', 'ja', 'zh', 'tw', 'ko'], HTML_LANG = { en: 'en', ja: 'ja', zh: 'zh-Hans', tw: 'zh-Hant', ko: 'ko' };
const saved = () => { try { return localStorage.getItem('ku-lang'); } catch { return null; } };
let lang = review ? 'ko' : [params.get('lang'), saved(), 'en'].find(x => LANGS.includes(x)), data = null, cases = null, part = null;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const X = o => o[lang] || o.en; // 가상 시험 자료처럼 번역이 없으면 영어로 보인다
const day = d => `${d} (${T[lang].days[Engine.dow(d)]})`;
const REVIEW_NOW = { date: '2026-12-26', time: '22:30' }; // 검토 화면은 자료를 확인한 시점으로 고정한다
const now = () => virtual && data ? data.virtualNow : review ? REVIEW_NOW : Engine.nowKST();
// 단추를 누르면 결과로 옮겨 가 키보드 초점을 잃지 않게 한다
const show = () => { $('result').scrollIntoView({ block: 'start' }); $('result').focus({ preventScroll: true }); };
const fac = id => data.facilities.find(f => f.id === id);
const link = (href, text) => { const a = el('a', null, text); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };

function why(r, notice) {
  const c = r || {}, w = WHY[lang];
  if (c.code === 'notice' && notice) return X(notice.text);
  return (w[WHY_KEY[c.code] || c.code] || w.input)(c, T[lang].days);
}

function fillPlaces() {
  const t = T[lang], s = $('place'), keep = s.value;
  s.replaceChildren(new Option(t.choose, ''));
  const seen = new Map();
  data.facilities.forEach(f => seen.set(f.place.id, f.place));
  [...seen.values()].forEach(p => s.add(new Option(X(p), p.id)));
  s.value = keep;
}
function fillParts() {
  const box = $('part-list'), list = data.facilities.filter(f => f.place.id === $('place').value);
  if (!list.some(f => f.id === part)) part = list.length === 1 ? list[0].id : null;
  box.replaceChildren(...list.map(f => {
    const l = el('label', 'part'), i = el('input');
    i.type = 'radio'; i.name = 'part'; i.value = f.id; i.checked = f.id === part;
    i.onchange = () => { part = f.id; render(); };
    l.append(i, el('span', null, X(f.name))); return l;
  }));
  $('parts').hidden = !list.length;
}
function sourceItem(id) {
  const t = T[lang], s = data.sources[id], li = el('li', 'src');
  li.append(link(s.url, X(s.title)));
  li.append(el('p', 'meta', `${t.level[s.level]} · ${X(s.operator)} · ${t.checked} ${s.checkedAt.replace('T', ' ')} KST`));
  li.append(el('p', 'meta', `${t.period}: ${X(s.period)}`));
  if (s.quote) { const p = el('p', 'meta', `${t.orig} (${t.olang[s.lang]}): `), q = el('q', null, s.quote); q.lang = s.lang; p.append(q); li.append(p); }
  return li;
}
function section(title, items, note) {
  if (!items.length) return [];
  const u = el('ul', 'list'); u.append(...items);
  return [el('h2', null, title), ...(note ? [el('p', 'meta', note)] : []), u];
}
function altItem(a) {
  const t = T[lang], li = el('li');
  li.append(el('span', 'tag ' + { same: 'good', change: 'warn', unverified: 'none' }[a.kind], t.kind[a.kind]));
  li.append(el('p', null, a.auto === 'sameDay' ? t.same(a) : a.auto ? t.next(day(a.date)) : X(a.text)));
  if (a.linked) li.append(el('p', 'meta', t.linked(t.status[a.linked])));
  if (a.next) li.append(el('p', 'meta', t.linkedNext(day(a.next.date))));
  if (!a.auto) li.append(el('p', 'meta', t.cost));
  if (a.auto || a.facility) {
    const b = el('button', 'pick', a.auto === 'sameDay' ? t.useTime(a.time) : a.auto ? t.use : t.see); b.type = 'button';
    b.onclick = () => { if (a.auto === 'sameDay') $('time').value = a.time; else if (a.auto) $('date').value = a.date; else { part = a.facility; if (a.next) $('date').value = a.next.date; fillParts(); } render(); show(); };
    li.append(b);
  }
  return li;
}
function render() {
  const t = T[lang], out = $('result'), f = part && fac(part), d = $('date').value, tm = $('time').value;
  if (!f || !d || !tm) return out.replaceChildren(el('p', 'prompt', $('place').value && !f && d && tm ? t.askPart : t.ask));
  const r = Engine.evaluate(f, data.sources, d, tm, now());
  const box = el('div', 'status ' + COLOR[r.status]);
  box.dataset.status = r.status;
  box.append(el('b', null, `${MARK[r.status]} ${t.status[r.status]}`), el('p', null, `${X(f.name)} · ${day(d)} ${tm}`), el('p', null, why(r.reason, r.exceptions?.[0])));
  if (r.status === 'STALE') box.append(el('p', null, t.last(t.status[r.last]) + ' ' + why(r.lastReason, r.exceptions?.[0])));
  if (r.later) box.append(el('p', null, t.later(r.later)));
  if (r.weakSource && r.status !== 'LISTED') box.append(el('p', null, t.weakNo));
  (r.reason.read || []).forEach(x => box.append(el('p', null, `${X(data.sources[x.source].operator)}: ${x.enter ? t.can : t.cannot}. ${why(x.reason)}`)));
  if (r.reason.code === 'noticeConflict') r.exceptions.forEach(e => box.append(el('p', null, `${X(data.sources[e.source].operator)}: ${X(e.text)}`)));
  if (r.recheck) box.append(el('p', null, t.recheck(r.recheck)));
  if (t.advice[r.status]) box.append(el('p', null, t.advice[r.status]));
  const parts = [box];
  if (r.status !== 'INVALID') {
    const ex = [...(r.exceptions || []), ...(r.notes || [])].map(e => { const li = el('li'); li.append(el('p', null, X(e.text)), el('p', 'meta', `${e.daily ? t.daily : `${e.start} ~ ${e.end || '?'}`}${e.timeFrom ? ` ${e.timeFrom}–${e.timeTo}` : ''} · ${X(data.sources[e.source].operator)}`)); return li; });
    const co = Engine.conditionsOn(f, d).map(c => { const li = el('li'); li.append(el('p', null, X(c.text)), el('p', 'meta', X(data.sources[c.source].operator))); return li; });
    parts.push(...section(t.why, [...ex, ...co]));
    const alts = Engine.alternatives(f, data, d, tm, now());
    if (alts.length) parts.push(...section(t.alt, alts.map(altItem)));
    else if (!['OPEN', 'CHECK', 'LISTED'].includes(r.status)) parts.push(el('h2', null, t.alt), el('p', null, t.noAlt));
    const wk = Engine.week(f, data.sources, d, tm, now()).map(w => {
      const li = el('li'), b = el('button', 'day'); b.type = 'button'; if (w.date === d) b.setAttribute('aria-current', 'date');
      b.append(el('span', 'dot ' + COLOR[w.status], MARK[w.status]), el('span', null, day(w.date)), el('span', 'meta', t.status[w.status]));
      b.firstChild.setAttribute('aria-hidden', 'true');
      b.onclick = () => { $('date').value = w.date; render(); show(); };
      li.append(b); return li;
    });
    parts.push(...section(t.week(tm), wk));
    parts.push(...section(t.hints, f.hints.map(h => { const li = el('li'); li.append(el('p', null, X(h.text))); return li; }), t.hintNote));
    const ids = [...new Set([...(r.sources || []), ...f.schedules.flatMap(s => [s.source, ...(s.also || [])]), ...f.exceptions.map(e => e.source), ...f.conditions.map(c => c.source), ...f.hints.map(h => h.source)])];
    parts.push(...section(t.src, ids.map(sourceItem)));
    const act = el('p', 'act');
    act.append(el('span', 'meta', `${t.through} ${f.confirmedThrough} · ${t.recheckBy} ${f.recheckBy}`), el('br'));
    if (f.mapQuery) act.append(link('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(f.mapQuery), t.map));
    parts.push(act);
  }
  out.replaceChildren(...parts);
}
function renderReview() {
  if (!review || !cases) return;
  const box = $('review'); box.hidden = false;
  const items = cases.cases.map(c => {
    const li = el('li');
    li.append(el('span', 'tag none', '과거 후기'), el('p', null, `${c.id} ${c.place}`), el('p', 'meta', c.past), el('p', 'meta', `당시 사전 안내: ${c.priorNotice}`));
    if (!c.facilities.length) li.append(el('p', null, '장소를 특정할 수 없어 등록하지 않았습니다.'));
    c.facilities.forEach(id => {
      const f = fac(id), b = el('button', 'pick', `${f.name.ko} ${c.date} ${c.time} 판정 보기`); b.type = 'button';
      b.onclick = () => { $('place').value = f.place.id; part = id; $('date').value = c.date; $('time').value = c.time; fillParts(); render(); show(); };
      li.append(b, ' ');
    });
    return li;
  });
  box.replaceChildren(...section('조사 사례 14개', items, '과거 후기의 상황이며 현재 운영 정보로 쓰지 않습니다. 버튼을 누르면 현재 자료로 판정합니다.'));
}
const SOS = [['119', 'red', { en: 'Ambulance, fire', ko: '구급차, 소방', ja: '救急・消防', zh: '急救、消防', tw: '急救、消防' }], ['112', 'red', { en: 'Police', ko: '경찰', ja: '警察', zh: '警察', tw: '警察' }], ['1330', '', { en: 'Travel help', ko: '관광 안내', ja: '観光案内', zh: '旅游咨询', tw: '旅遊諮詢' }]], SOS_NAME = { en: 'Emergency', ko: '긴급', ja: '緊急', zh: '紧急', tw: '緊急' };
// 크롬 같은 브라우저의 자동 번역이 우리 글을 다시 번역해 망가뜨리지 않게 한다. 영어 화면만 다른 언어로 번역할 수 있게 둔다
function guard() {
  const r = document.documentElement, no = lang !== 'en'; r.lang = HTML_LANG[lang]; r.translate = !no; r.classList.toggle('notranslate', no);
  let m = document.querySelector('meta[name="google"]'); if (no && !m) { m = document.createElement('meta'); m.name = 'google'; m.content = 'notranslate'; document.head.append(m); } if (!no) m?.remove();
}
function applyLang() {
  const t = T[lang];
  guard();
  document.querySelector('.home').href = `index.html?lang=${lang}#see/open`;
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  $('sos').setAttribute('aria-label', SOS_NAME[lang]);
  $('sos').replaceChildren(...SOS.map(([n, c, w]) => { const x = el('a', c); x.href = 'tel:' + n; x.append(el('b', null, n), el('span', null, w[lang])); return x; }));
  $('title').textContent = t.title; $('l-place').textContent = t.place; $('l-part').textContent = t.part; $('l-date').textContent = t.date; $('l-time').textContent = t.time; $('foot').textContent = t.foot;
  $('banner').hidden = !virtual && !review; $('banner').textContent = virtual ? t.virtual : '검토 화면: 판정 기준 시각만 2026-12-26 22:30으로 고정했습니다. 시설 자료는 최신 파일을 씁니다. 오늘 기준 결과는 일반 화면에서 확인하세요.';
  if (data) { fillPlaces(); fillParts(); render(); renderReview(); }
  else if (applyLang.failed) $('result').replaceChildren(Object.assign(el('div', 'status none'), { textContent: t.loadFail }));
}
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { lang = b.dataset.lang; try { if (!review) localStorage.setItem('ku-lang', lang); } catch { /* 저장이 막혀도 이 화면에서는 바뀐다 */ } applyLang(); });
$('form').onsubmit = e => e.preventDefault();
$('place').onchange = () => { part = null; fillParts(); render(); };
$('date').onchange = $('time').onchange = $('date').oninput = $('time').oninput = () => data && render();
const load = u => fetch(u, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
applyLang();
Promise.all([load(params.get('data') === 'missing' ? 'data/missing.json' : virtual ? 'data/test_places.json' : 'data/places.json'), review && !virtual ? load('data/cases.json') : null])
  .then(([d, c]) => { data = d; cases = c; $('date').min = now().date; applyLang(); })
  .catch(() => { applyLang.failed = true; $('form').hidden = true; applyLang(); });
