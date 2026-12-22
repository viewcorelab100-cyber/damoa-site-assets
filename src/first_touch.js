/* 다모아플라워 첫 유입 경로 → 주문 잇기 (v1.0.24, PM 12-10 "처음 들어온 경로를 주문까지 들고 가기")
 * 왜: 12-09 주문 1건이 광고 클릭 세션(네이버 앱 브라우저)과 결제 세션이 달라 어느 광고에서 왔는지 알 수 없었다.
 *     네이버 전환·당근 픽셀·클러리티 모두 '그 세션'만 보므로, 첫 방문 때 경로를 이 브라우저에 적어 두고 주문 완료 때 클러리티에 같이 남긴다.
 * 하는 일
 *  1) 모든 화면(관리자 /adm 제외): 주소·referrer 에서 유입 표시를 읽는다.
 *     - 네이버 검색광고 NaPm(ct·ci·hk·tr 만, ct 는 36진수 밀리초 = 클릭 시각) → src 'naver_sa'
 *     - 당근 kmckid·kmctc·dg → 'karrot' / 당근 채팅 결제 주소(kc, 관리자 칸 로더가 지우고 __dmfKc0 에 맡김) → 'karrot_chat'(토큰은 안 적음)
 *     - 블로그 파워컨텐츠 pc → 'npc' / src·utm_source·utm_medium·utm_campaign → 'utm'
 *     - 그 밖: 우리 사이트가 아닌 referrer 호스트(네이버 검색·블로그·당근·카카오·구글·다음 등). 결제사·로그인(카카오·네이버) 화면에서
 *       돌아온 것과 주문서·주문 완료·로그인·가입·플러그인 화면의 referrer 는 유입으로 안 본다.
 *     - 아무 표시 없는 내부 이동·직접 방문은 적지 않는다.
 *  2) localStorage 'dmf_ft' 하나에 저장: { v, first, last, touches(최근 3개), sent(보낸 주문번호 최근 30개) }.
 *     first = 처음 한 번(30일 지나면 다음 유입이 새로 씀), last = 유입이 새로 생길 때마다 덮어씀.
 *     같은 유입 되풀이(새로고침, 내부 링크가 dg 등을 달고 다님)는 새로 안 셈. 이름·전화·주소 등 입력값은 읽지 않고, 주소도 경로·상품코드·need 만 적는다.
 *  3) 주문서(/shop/orderform.php) 방문 시각을 sessionStorage 'dmf_ft_ck' 에 적어 둔다(주문 완료 판정용).
 *  4) 주문 완료(/shop/orderinquiryview.php?od_id=…): karrot_pixel.js 와 같은 판정(3시간 안 주문서 기록 / 이전 화면이 우리 주문서 /
 *     이전 화면이 외부 결제창)일 때만, 같은 주문번호는 한 번만 클러리티에 남긴다:
 *     set dmf_od·ft_src·ft_at·ft_id·ft_lp·ft_ct·ft_days·lt_src·lt_at·lt_id·lt_lp·ft_path·ft_ver, event 'dmf_purchase'
 *     + 구분 이벤트 'dmf_ft_<src>'·'dmf_lt_<src>'(세션 목록 API smartEvents 필터로 고를 수 있게 — 태그 값은 API 로 못 읽음).
 *     클러리티가 아직 안 실렸으면 공식 큐 방식(window.clarity.q)에 쌓는다.
 *     같은 판정에서 우리 서버(kakao-bot.viewcorelab.com/ft)에도 주문번호·first·last(허용 키만)를 한 번 보낸다(sendBeacon text/plain,
 *     안 되면 fetch keepalive no-cors). 클러리티 태그는 API 로 못 읽어 아침 보고가 이 서버 기록을 읽는다(PM 12-10).
 *  v1.0.26(PM 12-18): 전화 주문 주소(po, 관리자 칸 로더가 지우고 __dmfPo0 에 맡김) → 'phone_link'(토큰은 경로 기록에 안 적음).
 *     주문 완료 때 /ft 에 탭 기록(karrot_pay 의 sessionStorage 'dmf_po_v1', 24시간)의 전화 주문 토큰을 'po' 로 같이 보낸다 —
 *     서버가 그 토큰과 쇼핑몰 주문번호를 잇고 토큰을 '사용됨'으로 바꾼다(링크 1번만). 클러리티 태그에는 토큰을 넣지 않는다.
 * 화면·주문·결제 동작은 바꾸지 않는다. localStorage 가 없거나 오류면 아무것도 안 한다. 시험용 기록 window.__dmfFtLog.
 */
(function () {
  'use strict';
  try {
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/adm') === 0) return;
    if (window.__dmfFtDone) return;
    window.__dmfFtDone = true;
    var LS = null, SS = null;
    try { LS = window.localStorage; LS.getItem('dmf_ft'); } catch (e) { LS = null; }
    if (!LS) return;
    try { SS = window.sessionStorage; } catch (e) { SS = null; }
    var KEY = 'dmf_ft', DAY = 86400000, FIRST_TTL = 30 * DAY, MAX_T = 3, MAX_SENT = 30;
    var now = Date.now();
    var log = window.__dmfFtLog = window.__dmfFtLog || [];

    function cut(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>"'\\]/g, '').slice(0, n); }
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      var v = m[1].replace(/\+/g, ' ');
      try { return decodeURIComponent(v); } catch (e) { return v; }
    }
    function bare(h) { return String(h || '').toLowerCase().replace(/^www\./, '').replace(/:\d+$/, ''); }
    function kst(ms) {
      if (!ms || isNaN(ms)) return '';
      try { return new Date(ms + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' '); } catch (e) { return ''; }
    }
    function load() {
      try {
        var o = JSON.parse(LS.getItem(KEY) || 'null');
        if (!o || typeof o !== 'object') o = {};
        if (!(o.touches instanceof Array)) o.touches = [];
        if (!(o.sent instanceof Array)) o.sent = [];
        return o;
      } catch (e) { return { touches: [], sent: [] }; }
    }
    function save(o) { try { o.v = 1; LS.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }

    /* ---- 1) 이 화면의 유입 표시 ---- */
    var myHost = bare(location.host);
    var refHost = '';
    try { if (document.referrer) refHost = bare(new URL(document.referrer).host); } catch (e) { refHost = ''; }
    var refOwn = !!refHost && refHost === myHost;
    var lp = { p: cut(path, 60) };
    var itId = getParam('it_id'), need = getParam('need'), evId = getParam('ev_id');
    if (itId) lp.it = cut(itId, 20);
    if (need) lp.need = cut(need, 20);
    if (evId) lp.ev = cut(evId, 20);

    var t = null; // { src, id, sig, ... }
    var napm = getParam('NaPm');
    if (napm) {
      var np = {}, parts = napm.split('|');
      for (var i = 0; i < parts.length; i++) {
        var eq = parts[i].indexOf('=');
        if (eq > 0) np[parts[i].slice(0, eq)] = parts[i].slice(eq + 1);
      }
      t = { src: 'naver_sa', ci: cut(np.ci, 60), hk: cut(np.hk, 60), tr: cut(np.tr, 10), ct: cut(np.ct, 16) };
      var ctMs = np.ct ? parseInt(np.ct, 36) : NaN;
      if (!isNaN(ctMs) && ctMs > 1.5e12 && ctMs < 4e12) t.ct_ms = ctMs;
      t.id = t.ci || t.ct;
      t.sig = 'naver_sa|' + (t.ci || '') + '|' + (t.ct || '');
    }
    if (!t) {
      var kmckid = getParam('kmckid'), kmctc = getParam('kmctc'), dg = getParam('dg');
      if (kmckid || kmctc || /^[A-Za-z0-9_]{1,30}$/.test(dg)) {
        t = { src: 'karrot' };
        if (kmckid) t.kmckid = cut(kmckid, 60);
        if (kmctc) t.kmctc = cut(kmctc, 60);
        if (dg) t.dg = cut(dg, 30);
        t.id = t.kmckid || t.kmctc || ('dg:' + (t.dg || ''));
        t.sig = 'karrot|' + (t.kmckid || '') + '|' + (t.kmctc || '') + '|' + (t.dg || '');
      } else if (typeof window.__dmfKc0 === 'string' && window.__dmfKc0) {
        t = { src: 'karrot_chat', id: 'kc', sig: 'karrot_chat|' + cut(itId, 20) };
      } else if ((typeof window.__dmfPo0 === 'string' && window.__dmfPo0) || /^[A-Za-z0-9_-]{22,64}$/.test(getParam('po'))) {
        t = { src: 'phone_link', id: 'po', sig: 'phone_link|' + cut(itId, 20) }; // v1.0.26 전화 주문 링크(토큰은 안 적음)
      }
    }
    if (!t) {
      var pc = getParam('pc');
      if (pc) t = { src: 'npc', pc: cut(pc, 40), id: cut(pc, 40), sig: 'npc|' + cut(pc, 40) };
    }
    if (!t) {
      var us = getParam('utm_source'), um = getParam('utm_medium'), uc = getParam('utm_campaign'), sp = getParam('src');
      if (us || um || uc || sp) {
        t = { src: 'utm' };
        if (sp) t.s = cut(sp, 40);
        if (us) t.us = cut(us, 40);
        if (um) t.um = cut(um, 40);
        if (uc) t.uc = cut(uc, 60);
        t.id = [t.s, t.us, t.um, t.uc].filter(Boolean).join('/').slice(0, 80);
        t.sig = 'utm|' + t.id;
      }
    }
    var noRefPath = /\/shop\/order(inquiryview|form|formupdate|formresult)|\/plugin\/|\/bbs\/(login|register|member_confirm|password)/.test(path);
    var payHost = /(pay|card|inicis|kcp|kicc|danal|ksnet|allat|smartro|uplus|ansim|bank)|(^|[.-])(mpi|isp|vp|auth|kauth|cert|nid|login|logins|accounts)([.-]|$)/i; // 결제사·카드사·로그인 화면
    if (!t && refHost && !refOwn && !noRefPath && !payHost.test(refHost)) {
      var rs = 'ref';
      if (/(^|\.)search\.naver\.com$/.test(refHost)) rs = 'naver_search';
      else if (/(^|\.)blog\.naver\.com$/.test(refHost)) rs = 'naver_blog';
      else if (/naver\.com$/.test(refHost)) rs = 'naver';
      else if (/(daangn|karrot)/.test(refHost)) rs = 'karrot_ref';
      else if (/(kakao\.com|kakao\.co\.kr|kakaocdn)/.test(refHost)) rs = 'kakao';
      else if (/(^|\.)google\./.test(refHost)) rs = 'google';
      else if (/daum\.net$/.test(refHost)) rs = 'daum';
      t = { src: rs, ref: cut(refHost, 60), id: cut(refHost, 60), sig: rs + '|' + refHost + '|' + lp.p + '|' + (lp.it || '') };
    }

    var st = load();
    if (t) {
      t.at = now;
      t.lp = lp;
      if (refHost && !refOwn) t.ref = cut(refHost, 60);
      var last = st.last, dup = false;
      if (refOwn) {
        // 내부 이동인데 표시가 붙어 있음(dg 등이 링크를 따라다님, 당근 K 상품으로 옮김) → 이미 적힌 유입이면 새로 안 셈
        // 당근 dg 만 달린 내부 링크(kmckid 없음)는 같은 dg 의 당근 기록이 있으면 같은 유입으로 본다
        for (var k = 0; k < st.touches.length; k++) {
          var x = st.touches[k];
          if (!x) continue;
          if (x.sig === t.sig) dup = true;
          if (t.src === 'karrot' && !t.kmckid && !t.kmctc && x.src === 'karrot' && x.dg === t.dg) dup = true;
        }
      } else if (last && last.sig === t.sig && now - (last.at || 0) < 30 * 60000 && now >= (last.at || 0)) {
        dup = true; // 새로고침·뒤로가기
      }
      if (!dup) {
        if (!st.first || typeof st.first.at !== 'number' || now - st.first.at > FIRST_TTL || now < st.first.at) st.first = t;
        st.last = t;
        st.touches.push(t);
        if (st.touches.length > MAX_T) st.touches = st.touches.slice(-MAX_T);
        if (save(st)) log.push(['touch', t.src, t.id]);
      } else {
        log.push(['dup', t.src, t.id]);
      }
    }

    /* ---- 3) 주문서 방문 기록 ---- */
    if (path.indexOf('/shop/orderform.php') !== -1) {
      try { if (SS) SS.setItem('dmf_ft_ck', String(now)); } catch (e) { /* 무시 */ }
    }

    /* ---- 4) 주문 완료 → 클러리티 ---- */
    if (path.indexOf('/orderinquiryview.php') !== -1) {
      var odId = cut(getParam('od_id'), 40);
      if (odId && /^[0-9A-Za-z_-]+$/.test(odId)) {
        var ssSent = [];
        try { ssSent = JSON.parse((SS && SS.getItem('dmf_ft_sent_s')) || '[]') || []; } catch (e) { ssSent = []; }
        if (st.sent.indexOf(odId) === -1 && ssSent.indexOf(odId) === -1) {
          var ck = 0;
          try { ck = parseInt((SS && SS.getItem('dmf_ft_ck')) || '0', 10) || 0; } catch (e) { ck = 0; }
          var recentCk = ck && now - ck >= 0 && now - ck < 3 * 3600000;
          var fromOrder = refOwn && /orderform/i.test(document.referrer || '');
          var fromOutside = !!refHost && !refOwn;
          if (recentCk || fromOrder || fromOutside) {
            var c = window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
            var tags = [];
            var add = function (k, v) { if (v !== '' && v != null) tags.push([k, cut(v, 200)]); };
            var desc = function (x) {
              if (!x) return '';
              if (x.src === 'naver_sa') return x.ci || x.ct || '';
              if (x.src === 'karrot') return (x.dg ? 'dg=' + x.dg + ' ' : '') + (x.kmckid || x.kmctc || '');
              if (x.src === 'npc') return x.pc || '';
              return x.id || x.ref || '';
            };
            var lps = function (x) {
              var l = x && x.lp;
              if (!l) return '';
              return (l.p || '') + (l.it ? ' ' + l.it : '') + (l.need ? ' need=' + l.need : '') + (l.ev ? ' ev=' + l.ev : '');
            };
            var f = st.first, l2 = st.last;
            add('dmf_od', odId);
            add('ft_src', f ? f.src : 'none');
            if (f) {
              add('ft_at', kst(f.at));
              add('ft_id', desc(f));
              add('ft_lp', lps(f));
              if (f.ct_ms) add('ft_ct', kst(f.ct_ms));
              add('ft_days', String(Math.max(0, Math.floor((now - f.at) / DAY))));
            }
            if (l2 && l2 !== f && !(f && l2.sig === f.sig && l2.at === f.at)) {
              add('lt_src', l2.src);
              add('lt_at', kst(l2.at));
              add('lt_id', desc(l2));
              add('lt_lp', lps(l2));
            } else if (l2) {
              add('lt_src', 'same');
            }
            var chain = [];
            for (var q = 0; q < st.touches.length; q++) if (st.touches[q]) chain.push(st.touches[q].src);
            add('ft_path', chain.join(','));
            add('ft_ver', window.__DMF_SITE_VER || '');
            for (var w = 0; w < tags.length; w++) { try { c('set', tags[w][0], tags[w][1]); } catch (e) { /* 무시 */ } }
            try { c('event', 'dmf_purchase'); } catch (e) { /* 무시 */ }
            // 태그 값은 클러리티 API 로 못 읽는다(화면 필터·세션 상세만). 이벤트 이름은 세션 목록 API 의 smartEvents 필터로 고를 수 있어
            // 가짓수가 적은 '구분'만 이벤트 이름으로도 남긴다(클릭 ID 등 긴 값은 이름에 안 넣음 — 이벤트 목록이 지저분해짐)
            var evName = function (pre, x) { return x && x.src ? pre + String(x.src).replace(/[^a-z_]/g, '').slice(0, 20) : ''; };
            try { c('event', evName('dmf_ft_', f) || 'dmf_ft_none'); } catch (e) { /* 무시 */ }
            try { if (l2 && l2 !== f) c('event', evName('dmf_lt_', l2)); } catch (e) { /* 무시 */ }
            // 우리 서버에도 같은 판정에서 한 번 남긴다(클러리티 태그는 API 로 못 읽음 → 아침 보고가 이 기록을 읽음).
            // 허용 키만 골라 보냄(이름·전화·주소 등 입력값은 원래 저장하지 않음). text/plain 이라 사전 요청 없음. 오류는 삼킴, 화면 영향 없음.
            try {
              var pick = function (x) {
                if (!x) return null;
                var o2 = {}, ks = ['src', 'id', 'at', 'ct', 'ct_ms', 'ci', 'hk', 'tr', 'dg', 'kmckid', 'kmctc', 'pc', 's', 'us', 'um', 'uc', 'ref'];
                for (var a = 0; a < ks.length; a++) if (x[ks[a]] !== undefined && x[ks[a]] !== '') o2[ks[a]] = x[ks[a]];
                if (x.lp) o2.lp = { p: x.lp.p, it: x.lp.it, need: x.lp.need, ev: x.lp.ev };
                return o2;
              };
              var same = !!(l2 && (l2 === f || (f && l2.sig === f.sig && l2.at === f.at)));
              var bo = { od_id: odId, first: pick(f), last: same ? null : pick(l2), last_same: same, path: chain, ver: window.__DMF_SITE_VER || '' };
              // v1.0.26: 이 탭에서 연 전화 주문 링크 토큰(주문서를 채운 것만) — 서버가 주문번호와 잇는다
              try {
                var po = SS ? JSON.parse(SS.getItem('dmf_po_v1') || 'null') : null;
                if (po && /^[A-Za-z0-9_-]{22,64}$/.test(po.t || '') && (po.filled || po.went) && typeof po.ts === 'number' && now - po.ts >= 0 && now - po.ts < 86400000) bo.po = po.t;
              } catch (e) { /* 무시 */ }
              var body = JSON.stringify(bo);
              var FT_URL = 'https://kakao-bot.viewcorelab.com/ft', beaconed = false;
              try { if (navigator.sendBeacon) beaconed = navigator.sendBeacon(FT_URL, new Blob([body], { type: 'text/plain' })); } catch (e) { beaconed = false; }
              if (!beaconed && window.fetch) window.fetch(FT_URL, { method: 'POST', body: body, keepalive: true, mode: 'no-cors', credentials: 'omit', headers: { 'Content-Type': 'text/plain' } })['catch'](function () { /* 무시 */ });
              log.push(['ft_post', odId, beaconed ? 'beacon' : 'fetch', bo.po ? 'po' : '']);
            } catch (e) { /* 무시 */ }
            log.push(['purchase', odId, tags]);
            st.sent.push(odId);
            if (st.sent.length > MAX_SENT) st.sent = st.sent.slice(-MAX_SENT);
            save(st);
            ssSent.push(odId);
            try { if (SS) { SS.setItem('dmf_ft_sent_s', JSON.stringify(ssSent.slice(-MAX_SENT))); SS.removeItem('dmf_ft_ck'); } } catch (e) { /* 무시 */ }
          }
        }
      }
    }
  } catch (e) { /* 무시 — 화면·주문 영향 없음 */ }
})();
