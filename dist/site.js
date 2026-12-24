/* 다모아플라워 사이트 보정 묶음 v1.0.31 — 빌드 파일(직접 고치지 말 것). 원본: src/*.js, 만들기: scripts/build.sh */
(function () {
  var cs = document.currentScript;
  if (cs && cs.src && !window.__DMF_ASSET_BASE) window.__DMF_ASSET_BASE = cs.src.replace(/dist\/site\.js(\?.*)?$/, '');
  window.__DMF_SITE_VER = 'v1.0.31';
  var blocks = [];
  function add(name, fn) { blocks.push([name, fn]); }

  /* ===== src/first_touch.js ===== */
  add('first_touch', function () {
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

  });

  /* ===== src/karrot_ref.js ===== */
  add('karrot_ref', function () {
/* 다모아플라워 '당근 손님' 기억 + 당근 손님 화면 정리 (v1.0.18, PM 12-09)
 * 하는 일 (모든 화면, 다른 블록보다 먼저 실행)
 *  1) 주소에 dg=(당근 광고) 가 있거나 당근 채팅 결제 주소 kc=<토큰>(관리자 칸 맨 위 한 줄이 지워 window.__dmfKc0 에 맡김,
 *     또는 karrot_pay 의 탭 기록 dmf_kc_v1) 이 있으면 탭 sessionStorage 'dmf_karrot_ref' 에 {src, ts} 를 적는다(2시간, 볼 때마다 새로 셈).
 *     need_ref.js 의 'dmf_need_ref' 기억과 같은 방식(탭 하나·2시간).
 *  2) window.__dmfKarrot = { is(), src } 를 만들고, 당근 손님이면 <html> 에 'dmf-karrot' 표시(관리자 칸 로더 인라인이 화면 그리기 전에 먼저 붙임).
 *     karrot_ref.css 가 이 표시로 '카카오 가입 5,000원 쿠폰' 안내(상품 띠·버튼 꼬리표·상세 블록 쿠폰 칸·로그인 화면 카카오 가입 블록·테마 쿠폰 말풍선)를 숨긴다.
 *     coupon_notice·ux_round2(바 꼬리표)·sns_kakao_first·checkout_choice 는 이 값을 보고 처음부터 만들지 않는다.
 *  3) (PM 12-09 추가) 당근 손님에게 사이트 안 카톡 채널 링크(pf.kakao.com/_pvYmX 를 가리키는 모든 a)를 '당근 채팅으로 문의'로 바꾼다.
 *     누르면 당근 앱 비즈프로필 주소(APP)로 이동을 시도하고, 1.5초 안에 화면이 숨겨지지 않으면(visibilitychange) 웹 프로필(WEB)로 보낸다.
 *     채팅방 직행 공개 주소는 없어 프로필로 보낸다(주소를 지어내지 않음). 일반 손님 화면은 그대로.
 * 시험용: window.__DMF_NO_NAV 가 있으면 이동하지 않고 window.__dmfKrNav 에 이동하려던 주소만 쌓는다.
 */
/* v1.0.31(PM 12-24): 당근 검색 광고 손님(dg=s_funeral 등)은 당근 손님으로 보지 않는다 → 특별가 K 상품·당근 채팅 버튼 대신 원래 가격·카카오 쿠폰·카톡 버튼.
 * 관리자 칸 로더 인라인의 dg 판정식도 같이 바꿔야 한다. 피드 광고(dg=funeral 등)·당근 채팅(kc)은 그대로. */
(function () {
  'use strict';
  try {
    if (window.__dmfKarrot) return;
    var KEY = 'dmf_karrot_ref', TTL = 2 * 60 * 60 * 1000;
    var APP = 'karrot://minikarrot/router?remote=https%3A%2F%2Fbizprofile.karrotwebview.com%2Flocal_profiles%2F20286926%2Fhome%3Freferrer%3Dweb%26tab%3DHOME';
    var WEB = 'https://www.daangn.com/kr/local-profile/%EB%8B%A4%EB%AA%A8%EC%95%84%ED%94%8C%EB%9D%BC%EC%9B%8C-rsmnd74gkzhx/';
    var LABEL = '당근 채팅으로 문의';
    var SS = null;
    try { SS = window.sessionStorage; } catch (e) { /* 없음 */ }
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function fresh(ts, now) { return typeof ts === 'number' && now >= ts && now - ts <= TTL; }
    var now = Date.now(), src = '';
    if (/^(?!s_)[A-Za-z0-9_]{1,30}$/.test(getParam('dg'))) src = 'dg'; // v1.0.31(PM 12-24): 당근 검색 광고(dg=s_…)는 일반 손님과 같은 가격·화면
    var kc = getParam('kc') || (typeof window.__dmfKc0 === 'string' ? window.__dmfKc0 : '');
    if (!src && /^[A-Za-z0-9_-]{22,64}$/.test(kc)) src = 'kc';
    if (!src) {
      try { var k = JSON.parse(SS.getItem('dmf_kc_v1') || 'null'); if (k && k.t && fresh(k.ts, now)) src = 'kc'; } catch (e) { /* 무시 */ }
    }
    var ref = null;
    try { ref = JSON.parse(SS.getItem(KEY) || 'null'); } catch (e) { ref = null; }
    if (ref && !fresh(ref.ts, now)) { ref = null; try { SS.removeItem(KEY); } catch (e) { /* 무시 */ } }
    if (src) { ref = { src: src, ts: now }; try { SS.setItem(KEY, JSON.stringify(ref)); } catch (e) { /* 무시 */ } }
    var is = !!ref;
    var root = document.documentElement;
    window.__dmfKarrot = { is: function () { return is; }, src: ref ? ref.src : '' };

    /* (PM 12-09 추가) 당근 특별가 숨김 상품 = 원본 번호 + K (B200K·B203K·B205K·C200K·C203K·C204K, F68).
       상세 블록·등급 비교·니즈 기억은 K 번호를 원본과 같은 짝으로 본다(window.__dmfK.base). K 상품 페이지에서는 옵션 카드·등급 비교의
       링크를 K 번호로, 가격을 당근 특별가(원래 가격 빗금)로 보인다. 당근 손님을 원본 → K 로 옮기는 일과 일반 목록에서 K 카드 숨김은
       관리자 칸 로더 인라인이 먼저 한다(깜빡임 없음). 여기서는 :has() 가 안 되는 브라우저용으로 K 카드를 한 번 더 숨긴다. */
    var KP = { C200: [69000, 64000], C203: [95000, 89000], C204: [120000, 114000], B200: [69000, 64000], B203: [95000, 89000], B205: [120000, 114000] };
    var K_RE = /^([BC]\d{3})K$/;
    var won = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; };
    var kBase = function (id) { var m = K_RE.exec(id || ''); return m && KP.hasOwnProperty(m[1]) ? m[1] : (id || ''); };
    var pageId = getParam('it_id');
    var onK = /\/shop\/item\.php/i.test(location.pathname || '') && kBase(pageId) !== pageId;
    window.__dmfK = {
      base: kBase,                                   // B203K → B203, 그 밖은 그대로
      isK: function (id) { return kBase(id) !== (id || ''); },
      on: onK,                                       // 지금 화면이 K 상품 페이지인지
      id: function (b) { return onK && KP.hasOwnProperty(b) ? b + 'K' : b; }, // 이 화면의 카드·링크가 가리킬 번호
      price: function (b, text) { return onK && KP.hasOwnProperty(b) ? '<del class="dw-was">' + won(KP[b][0]) + '</del> ' + won(KP[b][1]) : text; },
      prices: KP
    };
    if (onK) {
      root.className += ' dmf-kpage';
      // 상품 가격 영역: 원래 가격(테마 '시중가격' 칸) 빗금은 CSS, 그 아래 한 줄 자리(F68)
      var K_NOTE = '당근 특별할인 5,000원 이상이 적용된 가격입니다.';
      setTimeout(function () {
        try { // 제목 옆 상품번호 [B203K] → [B203](로더 인라인이 먼저 바꿈, 이것은 대비)
          var sid = document.querySelectorAll('.sit_id');
          for (var si = 0; si < sid.length; si++) if (/\b[BC]\d{3}K\b/.test(sid[si].textContent)) sid[si].textContent = sid[si].textContent.replace(/\b([BC]\d{3})K\b/g, '$1');
        } catch (e) { /* 무시 */ }
        try {
          var cost = document.querySelector('#sit_ov .sct_cost');
          var row = cost && cost.closest ? cost.closest('.gw-flex') : null;
          if (!row || document.getElementById('dmf-k-note') || !K_NOTE) return;
          var p = document.createElement('p');
          p.id = 'dmf-k-note'; p.className = 'dmf-k-note'; p.textContent = K_NOTE;
          row.parentNode.insertBefore(p, row.nextSibling);
        } catch (e) { /* 무시 */ }
      }, 0);
    }
    // K 상품 카드 숨김(메인 진열·목록·검색·관련상품·이전/다음 상품). 카드 = K 링크에서 위로 올라가며 다른 상품 링크가 섞이기 직전까지의 가장 큰 덩어리
    function hideK() {
      var as = document.querySelectorAll('a[href*="item.php?it_id="]');
      for (var i = 0; i < as.length; i++) {
        var m = /[?&]it_id=([A-Za-z0-9]+)/.exec(as[i].getAttribute('href') || '');
        if (!m || kBase(m[1]) === m[1]) continue;
        // 우리 블록(상세 블록 옵션 카드 .dmfw·#dmf-…)의 K 링크는 당근 손님이 고르는 카드라 숨기지 않음(12-09 시험에서 K 페이지 옵션 카드 3개가 숨던 것 고침)
        if (as[i].closest && as[i].closest('.dmfw, [id^="dmf-"]')) continue;
        var card = as[i], up = card.parentNode, depth = 0;
        while (up && depth++ < 6 && card.tagName !== 'LI' && up !== document.body && up.id !== 'sit_ov' && !/^(main|form)$/i.test(up.tagName)) {
          var ls = up.querySelectorAll('a[href*="it_id="]'), mixed = false;
          for (var j = 0; j < ls.length; j++) { var mm = /[?&]it_id=([A-Za-z0-9]+)/.exec(ls[j].getAttribute('href') || ''); if (mm && mm[1] !== m[1]) { mixed = true; break; } }
          if (mixed) break;
          card = up; up = up.parentNode;
        }
        if (card !== document.body && !(onK && card.contains(document.getElementById('sit_ov')))) card.setAttribute('data-dmf-khide', '1');
      }
      // 메뉴의 '당근전용'(숨김 분류 h0) 칸도 숨김(로더 인라인 :has() 규칙의 대신)
      var hm = document.querySelectorAll('a[href*="list.php?ca_id=h0"]');
      for (var hi = 0; hi < hm.length; hi++) if (hm[hi].parentNode && hm[hi].parentNode.tagName === 'LI') hm[hi].parentNode.setAttribute('data-dmf-khide', '1');
    }
    setTimeout(hideK, 0);
    window.addEventListener('load', hideK);
    if (is) { if (!/(^|\s)dmf-karrot(\s|$)/.test(root.className)) root.className += ' dmf-karrot'; }
    else root.className = root.className.replace(/(^|\s)dmf-karrot(?=\s|$)/g, ' ');
    if (!is) return;

    var navLog = window.__dmfKrNav = window.__dmfKrNav || [];
    function go(url) {
      if (window.__DMF_NO_NAV) { navLog.push(url); return; }
      location.href = url;
    }
    function openKarrot(ev) {
      if (ev) { if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button > 0) return; ev.preventDefault(); ev.stopPropagation(); }
      var left = false;
      var onVis = function () { if (document.hidden) left = true; };
      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('pagehide', onVis);
      go(APP);
      setTimeout(function () {
        document.removeEventListener('visibilitychange', onVis);
        if (!left && !document.hidden) go(WEB);
      }, 1500);
    }
    // 바꾼 링크: 주소는 웹 프로필(새 탭 열기·길게 누르기용), 누르면 앱 → 웹. 글자는 '당근 채팅으로 문의'.
    function swapLinks() {
      var as = document.querySelectorAll('a[href*="pf.kakao.com/_pvYmX"]');
      for (var i = 0; i < as.length; i++) {
        var a = as[i];
        if (a.getAttribute('data-dmf-kr')) continue;
        var inline = !!(a.closest && a.closest('p, li.dw-fq, .dw-fq, .dmf-ck-help')) && !a.querySelector('img, svg');
        a.setAttribute('data-dmf-kr', inline ? 'text' : 'btn');
        a.setAttribute('href', WEB);
        a.removeAttribute('target');
        a.setAttribute('aria-label', LABEL);
        a.setAttribute('title', LABEL);
        if (inline) {
          a.textContent = LABEL;
        } else {
          while (a.firstChild) a.removeChild(a.firstChild);
          var s = document.createElement('span');
          s.className = 'dmf-kr-txt';
          s.textContent = LABEL;
          a.appendChild(s);
        }
        a.className += ' dmf-kr-chat';
        a.addEventListener('click', openKarrot, true);
      }
      // 상세 블록 쿠폰 칸(이모지 alt='쿠폰')·테마 가입 쿠폰 말풍선은 표시만 붙이고 CSS 가 숨김
      var gets = document.querySelectorAll('.dw-get img[alt="쿠폰"]');
      for (var g = 0; g < gets.length; g++) { var row = gets[g].closest ? gets[g].closest('.dw-get') : null; if (row && !/dmf-kr-hide/.test(row.className)) row.className += ' dmf-kr-hide'; }
      var tips = document.querySelectorAll('.gw-tooltip');
      for (var t = 0; t < tips.length; t++) if (/쿠폰/.test(tips[t].textContent || '') && !/dmf-kr-hide/.test(tips[t].className)) tips[t].className += ' dmf-kr-hide';
      window.__dmfKrSwapped = document.querySelectorAll('a[data-dmf-kr]').length;
    }
    window.__dmfKrSwap = swapLinks;
    // 이 블록은 다른 블록보다 먼저 돈다 → 상세 블록 등이 그려진 뒤(다음 차례)와 load·1.5초 뒤에 한 번 더
    setTimeout(swapLinks, 0);
    window.addEventListener('load', function () { swapLinks(); setTimeout(swapLinks, 1500); });
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/login_fix.js ===== */
  add('login_fix', function () {
/* 다모아플라워 주문 로그인 화면 개선 (v6, 2026-12-04 테마 탭형 로그인 화면 대응 / v5e 2026-12-02 가입완료 쿠폰 카드·가입 뒤 사던 상품 주문서로)
 * 설치 위치: damoa-site-assets dist/site.js (관리자 '추가 script' 의 불러오기 코드가 받음)
 * 하는 일
 *  1) /bbs/login.php 이 주문서(orderform)·장바구니(cart.php)로 가는 길일 때만(provider 없음), 테마 탭형 화면(#gw_login)에:
 *     맨 위 '카카오로 가입하고 5,000원 쿠폰 받기'(테마 카카오 로그인 링크 주소 그대로, 누르면 테마 링크를 대신 눌러 테마 동작 유지)
 *     → 원래 비회원 구매(동의·'비회원으로 구매하기' 테마 요소 그대로, 큰 제목만 작은 구분선으로)
 *     → 아래 작게 '네이버로 로그인' · '아이디로 로그인'(테마 탭 전환). 탭 줄은 숨기고, 비회원 쪽 일반 회원가입·쿠폰 말풍선은 숨김.
 *     필요한 요소가 하나라도 없으면 아무것도 안 바꿈(원래 화면 그대로). 일반 로그인 화면(주문 아님)은 그대로.
 *  2) 그 화면에서 소셜 로그인을 누르면 30분 동안 "주문 중" 표시를 남김. 주문서에 도착하면 표시를 지움.
 *  3) 상품 페이지를 보면 마지막 상품 주소(상품 번호만)를 하루 동안 기억함(가입완료 화면의 '돌아가기'용).
 *  4) 가입완료 화면(/bbs/register_result.php 또는 #reg_result): 모든 신규 가입자에게 내용 맨 위에 쿠폰 카드.
 *     같은 사이트의 쿠폰 내역(/shop/coupon.php)을 읽어 '신규 회원가입 축하 쿠폰'의 사용기한을 보여 줌.
 *     읽지 못하면 날짜 없이 보여 주고, 쿠폰 내역이 분명히 비어 있으면 쿠폰 카드는 보이지 않음.
 *     버튼: 주문 중 표시가 있으면 '주문 계속하기', 없으면 보던 상품 또는 첫 화면. 자동 이동은 하지 않음.
 *  5) v5d: '주문 계속하기'는 소셜 버튼을 누를 때 저장한 원래 주문서 주소(예: orderform.php?sw_direct=1)로 감.
 *     주문서 주소면 먼저 같은 사이트에서 읽어 보고(최대 3초) 실제 주문서가 열리면 그리로,
 *     장바구니로 돌려보내지는 등 주문서가 아니면 사던 상품 페이지(?dmf_autobuy=1)로 보냄.
 *  6) v5d: 상품 페이지에 dmf_autobuy=1 이 붙어 있고 로그인한 회원이면, 주소에서 그 표시를 지우고
 *     원래 '바로구매' 버튼을 딱 한 번 누름(같은 탭에서 한 번만, 비회원은 아무것도 안 함).
 * 구조가 예상과 다르면 아무것도 하지 않는다(페이지를 깨뜨리지 않음). 두 번 실행되어도 한 번만 적용.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfLoginFixV6) return; // 두 번 실행 방지
    window.__dmfLoginFixV6 = true;
    var FLAG_KEY = 'dmf_order_return_v1';
    var TTL_MS = 30 * 60 * 1000;
    var RETURN_TO = '/shop/orderform.php';
    var ITEM_KEY = 'dmf_last_item_v1';
    var ITEM_TTL_MS = 24 * 60 * 60 * 1000;
    var COUPON_NAME = '신규 회원가입 축하 쿠폰'; // F22
    var COUPON_URL = '/shop/coupon.php';
    var TOKEN_KEY = 'dmf_autobuy_tok_v1'; // localStorage, 자동 바로구매 1회용 표(10분)
    var AUTOBUY_KEY = 'dmf_autobuy_once_v1'; // sessionStorage, 같은 탭에서 한 번만
    var CHECK_MS = 3000;
    // __DMF_PREVIEW_PATH 는 로컬 미리보기 파일 전용(실제 사이트에는 없음)
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();

    /* v6(12-04): 탭형 로그인 화면(#gw_login) — 색은 카카오 #FEE500·네이버 #03C75A·테마 --main-color 만 씀 */
    var CSS = [
      '#gw_login.dmf-co-active #tabs{display:none !important}',
      '.dmf-co{margin:0 0 4px}',
      '.dmf-co a.dmf-kakao{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:54px;margin:0;padding:10px 16px;border:0;border-radius:30px;background:#FEE500;color:rgba(0,0,0,.85) !important;font-family:inherit;font-size:16px;font-weight:700;line-height:1.3;text-align:center;text-decoration:none !important;word-break:keep-all;-webkit-tap-highlight-color:transparent}',
      '.dmf-co a.dmf-kakao:active{opacity:.85}',
      '.dmf-co a.dmf-kakao b{font-weight:800}',
      '.dmf-co .dmf-kakao-logo{flex:0 0 auto;display:inline-block;width:20px;height:18px;background:no-repeat center/contain url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 20 18%27><path fill=%27%23000%27 d=%27M10 0C4.48 0 0 3.5 0 7.82c0 2.8 1.88 5.26 4.7 6.64l-.95 3.48c-.08.3.26.55.52.38l4.15-2.74c.52.07 1.05.1 1.58.1 5.52 0 10-3.5 10-7.82S15.52 0 10 0z%27/></svg>")}',
      '@media (max-width:480px){.dmf-co a.dmf-kakao{gap:6px;padding:10px 8px;font-size:15px;letter-spacing:-.4px}.dmf-co .dmf-kakao-logo{width:18px;height:16px}}',
      '.dmf-co .dmf-kakao-sub{margin:8px 0 0;font-size:13px;line-height:1.45;color:#888;text-align:center;word-break:keep-all}',
      /* 비회원 묶음: 원래 요소 그대로, 제목만 작은 구분선으로 */
      '.dmf-or{display:flex;align-items:center;gap:10px;margin:26px 0 0;font-size:13px;color:#888;line-height:1.4;white-space:nowrap}',
      '.dmf-or:before,.dmf-or:after{content:"";flex:1 1 auto;height:1px;background:#eee}',
      '#gw_login.dmf-co-active #mb_login_od_wr .mb-login-argree{margin-top:14px !important}',
      /* 아래 작은 링크 */
      '.dmf-more{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 0;margin:28px 0 8px;padding:18px 0 0;border-top:1px solid #eee;font-size:14px;line-height:1.4}',
      '.dmf-more a{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;color:#333 !important;text-decoration:none !important;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.dmf-more a + a{border-left:1px solid #eee}',
      '.dmf-more .dmf-naver-logo{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:4px;background:#03C75A;color:#fff;font-size:12px;font-weight:900;line-height:1}',
      '.dmf-more [hidden]{display:none !important}',
      '.dmf-more a[hidden] + a{border-left:0}'
    ].join('\n');

    /* 가입완료 쿠폰 카드 — 색은 여기서만 정함 */
    var CARD_CSS = [
      '#dmf-reg-card{box-sizing:border-box;max-width:560px;margin:16px auto 20px;padding:0 16px;text-align:left;font-family:inherit}',
      '#dmf-reg-card .dmf-ticket{position:relative;display:flex;align-items:stretch;border:1.5px dashed #d93025;border-radius:14px;background:#fff7f6;overflow:hidden}',
      '#dmf-reg-card .dmf-ticket-amt{flex:0 0 92px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px 6px;background:#d93025;color:#fff;text-align:center;line-height:1.2}',
      '#dmf-reg-card .dmf-ticket-amt strong{font-size:22px;font-weight:800;letter-spacing:-.5px;color:#fff}',
      '#dmf-reg-card .dmf-ticket-amt small{margin-top:4px;font-size:12px;font-weight:700;color:#fff}',
      '#dmf-reg-card .dmf-ticket-body{flex:1 1 auto;min-width:0;padding:12px 14px}',
      '#dmf-reg-card .dmf-ticket-title{margin:0 0 4px;font-size:16px;font-weight:800;line-height:1.35;color:#191919;word-break:keep-all}',
      '#dmf-reg-card .dmf-ticket-meta{margin:0;font-size:12.5px;line-height:1.5;color:#555;word-break:keep-all}',
      '#dmf-reg-card .dmf-ticket-hint{margin:10px 2px 0;font-size:14px;line-height:1.45;color:#191919;font-weight:600;word-break:keep-all}',
      '#dmf-reg-card .dmf-ticket-hint b{color:#d93025}',
      '#dmf-reg-card .dmf-plain{margin:0 0 4px;padding:12px 14px;border:1px solid #eee;border-radius:12px;background:#fff;font-size:15px;font-weight:600;line-height:1.45;color:#191919}',
      '#dmf-reg-card .dmf-reg-btn{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;height:52px;margin:12px 0 0;padding:0 16px;border-radius:30px;background:var(--main-color,#e07a5f);color:#fff !important;font-size:16px;font-weight:700;line-height:1;text-decoration:none !important}'
    ].join('\n');

    function store(op, val) {
      try {
        if (op === 'get') {
          var raw = window.localStorage.getItem(FLAG_KEY);
          if (!raw) return null;
          var o = JSON.parse(raw);
          if (!o || typeof o.ts !== 'number' || Date.now() - o.ts > TTL_MS) {
            window.localStorage.removeItem(FLAG_KEY);
            return null;
          }
          return o;
        }
        if (op === 'set') window.localStorage.setItem(FLAG_KEY, JSON.stringify(val));
        if (op === 'del') window.localStorage.removeItem(FLAG_KEY);
      } catch (e) { /* 저장소 막힘: 조용히 무시 */ }
      return null;
    }

    function safeDecode(s) {
      s = String(s || '');
      for (var i = 0; i < 2; i++) { try { s = decodeURIComponent(s); } catch (e) { break; } }
      return s;
    }
    function isOrderTarget(u) { return /orderform\.php|\/shop\/cart\.php/i.test(safeDecode(u)); }
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      return m ? m[1] : '';
    }
    function onReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }
    function addStyle(id, css) {
      if (document.getElementById(id)) return;
      var st = document.createElement('style');
      st.id = id;
      st.appendChild(document.createTextNode(css));
      (document.head || document.documentElement).appendChild(st);
    }
    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    }

    /* ---------- 0. 상품 페이지: 마지막 상품 기억(상품 번호만) ---------- */
    if (path.indexOf('/shop/item.php') !== -1) {
      var itId = safeDecode(getParam('it_id') || '');
      if (/^[A-Za-z0-9_-]{1,40}$/.test(itId)) {
        try { window.localStorage.setItem(ITEM_KEY, JSON.stringify({ url: '/shop/item.php?it_id=' + itId, ts: Date.now() })); } catch (e) { /* 무시 */ }
      }
      if (getParam('dmf_autobuy')) autoBuy(itId, getParam('dmf_autobuy'));
      return;
    }

    /* ---------- A. 주문서 도착: 표시 지움 ---------- */
    if (path.indexOf('/shop/orderform.php') !== -1) {
      store('del');
      return;
    }

    /* ---------- B. 로그인 화면(주문 경로) ---------- */
    var isLogin = path.indexOf('/bbs/login.php') !== -1 && !getParam('provider');
    var urlParam = getParam('url');
    if (isLogin && (isOrderTarget(urlParam) || !urlParam)) {
      // 깜빡임 방지: 불러오기 코드(관리자 '추가 script' 인라인)가 <html>에 dmf-co-pending 을 붙여 두면
      // site.css(early.css)가 #gw_login 을 잠깐 숨긴다(최대 1.5초). 여기서는 바꾼 뒤 그 표시를 뗀다.
      var root = document.documentElement;
      var unhide = function () { root.className = root.className.replace(/\s*dmf-co-pending/g, ''); };
      onReady(function () {
        try { buildCheckout(); } catch (e) { /* 실패 시 원래 화면 그대로 */ }
        unhide();
      });
      return;
    }

    /* ---------- C. 가입완료 화면: 쿠폰 카드 ---------- */
    onReady(function () {
      try {
        var isResult = path.indexOf('/bbs/register_result.php') !== -1 || !!document.getElementById('reg_result');
        if (!isResult) return;
        showRegisterCard();
      } catch (e) { /* 무시 */ }
    });

    /* v6(12-04): 테마 탭형 로그인 화면(#gw_login: [로그인][비회원 바로구매] 탭)에 덧붙임.
       맨 위 카카오 버튼(테마 카카오 링크 주소 그대로) → 원래 비회원 구매(동의·'비회원으로 구매하기' 그대로)
       → 아래 작게 네이버로 로그인 · 아이디로 로그인(테마 탭 전환). 필요한 요소가 하나라도 없으면 아무것도 안 바꿈. */
    function buildCheckout() {
      if (document.getElementById('dmf-co')) return; // 두 번 실행 방지
      var wrap = document.getElementById('gw_login');
      var tabs = document.getElementById('tabs');
      var memberPane = document.getElementById('gw-member-login');
      var guestPane = document.getElementById('mb_login_od_wr');
      var form = document.forms.flogin;
      var agree = document.getElementById('agree');
      if (!wrap || !tabs || !memberPane || !guestPane || !form || !agree) return;
      if (!wrap.contains(tabs) || !wrap.contains(memberPane) || !wrap.contains(guestPane)) return;
      if (!memberPane.contains(form) || !guestPane.contains(agree)) return;
      if (typeof window.guest_submit !== 'function') return;
      if (!form.url || !isOrderTarget(form.url.value)) return;
      var tabMember = tabs.querySelector('[data-target="#gw-member-login"]');
      var tabGuest = tabs.querySelector('[data-target="#mb_login_od_wr"]');
      if (!tabMember || !tabGuest) return;
      if (!guestPane.querySelector('a[href*="guest_submit"]')) return;
      var sns = document.getElementById('sns_login');
      var kakao = sns && sns.querySelector('a.sns-kakao[href]');
      if (!kakao || !/[?&]provider=kakao/.test(kakao.getAttribute('href') || '')) return;
      var naver = sns.querySelector('a.sns-naver[href]');
      if (naver && !/[?&]provider=naver/.test(naver.getAttribute('href') || '')) naver = null;

      addStyle('dmf-co-style', CSS);
      function hide(n) { if (n) { n.setAttribute('data-dmf-hidden', '1'); n.style.display = 'none'; } }

      // 소셜 로그인을 누르면(원래 버튼이든 아래 대신 버튼이든) 30분 '주문 중' 표시 — 가입완료 화면의 '주문 계속하기'용
      function remember() {
        store('set', { returnTo: orderPath(form.url && form.url.value), item: lastItemId(), ts: Date.now() });
      }
      kakao.addEventListener('click', remember, true);
      if (naver) naver.addEventListener('click', remember, true);

      // 대신 버튼: 주소는 테마 링크 그대로, 누르면 테마 원래 링크를 눌러 테마 동작(휴대폰 이동·PC 팝업)을 그대로 씀
      function proxy(a, orig) {
        a.href = orig.getAttribute('href');
        a.addEventListener('click', function (ev) {
          if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button > 0) return; // 새 탭 열기 등은 브라우저에 맡김
          ev.preventDefault();
          orig.click();
        });
        return a;
      }

      /* 1) 맨 위: 카카오 가입·로그인 (F22: 가입하면 5,000원 쿠폰 자동 지급, 최소 주문금액 없음) */
      var co = el('div', 'dmf-co');
      co.id = 'dmf-co';
      var kb = proxy(el('a', 'dmf-kakao'), kakao);
      kb.setAttribute('data-dmf', 'kakao');
      var kl = el('span', 'dmf-kakao-logo');
      kl.setAttribute('aria-hidden', 'true');
      var kt = el('span', 'dmf-kakao-text');
      kt.appendChild(document.createTextNode('카카오로 가입하고 '));
      kt.appendChild(el('b', '', '5,000원 쿠폰'));
      kt.appendChild(document.createTextNode(' 받기'));
      kb.appendChild(kl);
      kb.appendChild(kt);
      co.appendChild(kb);
      co.appendChild(el('p', 'dmf-kakao-sub', '가입하면 바로 지급 · 최소 주문금액 없음'));
      wrap.insertBefore(co, tabs);

      /* 2) 비회원 구매: 원래 요소 그대로. 큰 제목만 숨기고 작은 구분선, 아래 일반 회원가입(쿠폰 말풍선)은 숨김 */
      hide(guestPane.querySelector('h2'));
      var or = el('p', 'dmf-or', '또는 회원가입 없이 구매');
      guestPane.insertBefore(or, guestPane.firstChild);
      hide(guestPane.querySelector('.mb_login_odinfo_join'));
      // 로그인 탭의 회원가입 버튼은 두고 말풍선만 숨김(쿠폰은 위 카카오 버튼에서 안내)
      var tips = memberPane.querySelectorAll('.gw-member-join-container .gw-tooltip');
      for (var t = 0; t < tips.length; t++) hide(tips[t].parentNode && tips[t].parentNode.tagName === 'UL' ? tips[t].parentNode : tips[t]);

      /* 3) 아래 작게: 네이버로 로그인 · 아이디로 로그인 / (로그인 탭일 때) 비회원으로 구매하기 */
      var more = el('div', 'dmf-more');
      more.id = 'dmf-co-more';
      var nb = null;
      if (naver) {
        nb = proxy(el('a', ''), naver);
        nb.setAttribute('data-dmf', 'naver');
        var nl = el('span', 'dmf-naver-logo', 'N');
        nl.setAttribute('aria-hidden', 'true');
        nb.appendChild(nl);
        nb.appendChild(document.createTextNode('네이버로 로그인'));
        more.appendChild(nb);
      }
      var toMember = el('a', '', '아이디로 로그인');
      toMember.href = '#gw-member-login';
      toMember.setAttribute('role', 'button');
      toMember.setAttribute('data-dmf', 'to-member');
      var toGuest = el('a', '', '비회원으로 구매하기');
      toGuest.href = '#mb_login_od_wr';
      toGuest.setAttribute('role', 'button');
      toGuest.setAttribute('data-dmf', 'to-guest');
      more.appendChild(toMember);
      more.appendChild(toGuest);
      wrap.appendChild(more);

      function isActive(n) { return /(^|\s)active(\s|$)/.test(n.className); }
      function sync() {
        var m = isActive(memberPane) && !isActive(guestPane);
        toMember.hidden = m;
        if (nb) nb.hidden = m; // 로그인 탭에는 테마 네이버·카카오 버튼이 있음
        toGuest.hidden = !m;
      }
      function setActive(n, on) {
        n.className = on ? (isActive(n) ? n.className : n.className + ' active') : n.className.replace(/(^|\s)active(?=\s|$)/g, ' ').replace(/\s+$/, '');
      }
      function switchTo(li, pane, other) {
        try { li.click(); } catch (e) { /* 아래에서 직접 맞춤 */ } // 테마 탭 동작 그대로
        if (!isActive(pane) || isActive(other)) { // 테마 동작이 안 먹으면 직접
          setActive(tabMember, li === tabMember); setActive(tabGuest, li === tabGuest);
          setActive(pane, true); setActive(other, false);
        }
        sync();
        try { co.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { /* 무시 */ }
      }
      toMember.addEventListener('click', function (ev) {
        ev.preventDefault();
        switchTo(tabMember, memberPane, guestPane);
        try { var id = document.getElementById('login_id'); if (id) id.focus({ preventScroll: true }); } catch (e) { /* 무시 */ }
      });
      toGuest.addEventListener('click', function (ev) {
        ev.preventDefault();
        switchTo(tabGuest, guestPane, memberPane);
      });
      sync();
      wrap.className += ' dmf-co-active';
    }

    /* 쿠폰 내역 HTML 읽기 → { state: 'found'|'none'|'unknown', expiry: 'YYYY-MM-DD'|'' }
       [추정] YoungCart 쿠폰 내역: PC는 표(쿠폰명/적용대상/할인금액/사용기한), 휴대폰은 목록(li). 둘 다 글자로 찾는다. */
    function parseCoupons(html) {
      var out = { state: 'unknown', expiry: '' };
      if (!html || typeof html !== 'string') return out;
      if (/회원만\s*조회/.test(html) || /name=["']?flogin/.test(html)) return out; // 로그인 안 됨 → 모름
      var doc = null;
      try { doc = new DOMParser().parseFromString(html, 'text/html'); } catch (e) { doc = null; }
      if (!doc || !doc.body) return out;
      var junk = doc.querySelectorAll('script, style, noscript, template');
      for (var j = 0; j < junk.length; j++) if (junk[j].parentNode) junk[j].parentNode.removeChild(junk[j]);
      var rows = doc.querySelectorAll('tr, li');
      var norm = function (t) { return String(t || '').replace(/\s+/g, ''); };
      var target = norm(COUPON_NAME);
      var lastDate = function (t) {
        var m, last = '', re = /(20\d{2})[-.\/](\d{1,2})[-.\/](\d{1,2})/g;
        while ((m = re.exec(t))) last = m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
        return last;
      };
      var pick = function (test) {
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          if (r.querySelector('tr, li')) continue; // 가장 안쪽 줄만
          var tx = norm(r.textContent);
          if (test(tx)) return r;
        }
        return null;
      };
      var row = pick(function (tx) { return tx.indexOf(target) !== -1; })
        || pick(function (tx) { return /회원가입/.test(tx) && /5,?000원?/.test(tx); });
      if (row) { out.state = 'found'; out.expiry = lastDate(row.textContent); return out; }
      var bodyText = norm(doc.body.textContent);
      if (/(사용할수있는)?쿠폰(내역)?이없습니다/.test(bodyText) || /자료가없습니다/.test(bodyText)) out.state = 'none';
      return out;
    }

    function fetchCoupons(cb) {
      var done = false;
      var finish = function (r) { if (done) return; done = true; cb(r); };
      try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', COUPON_URL, true);
        xhr.timeout = 3000;
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          if (xhr.status !== 200 || /login\.php/.test(xhr.responseURL || '')) return finish({ state: 'unknown', expiry: '' });
          var r;
          try { r = parseCoupons(xhr.responseText); } catch (e) { r = { state: 'unknown', expiry: '' }; }
          finish(r);
        };
        xhr.ontimeout = function () { finish({ state: 'unknown', expiry: '' }); };
        xhr.onerror = function () { finish({ state: 'unknown', expiry: '' }); };
        xhr.send(null);
      } catch (e) { finish({ state: 'unknown', expiry: '' }); }
      setTimeout(function () { finish({ state: 'unknown', expiry: '' }); }, 3500);
    }

    function lastItem() {
      try {
        var raw = window.localStorage.getItem(ITEM_KEY);
        if (!raw) return '';
        var o = JSON.parse(raw);
        if (!o || typeof o.ts !== 'number' || Date.now() - o.ts > ITEM_TTL_MS) return '';
        return (typeof o.url === 'string' && /^\/shop\/item\.php\?it_id=[A-Za-z0-9_-]{1,40}$/.test(o.url)) ? o.url : '';
      } catch (e) { return ''; }
    }

    /* 주문서·장바구니 주소만 받아 같은 사이트 '경로+물음표 뒤'로 맞춤. 아니면 기본 주문서 */
    function orderPath(v) {
      try {
        v = safeDecode(v);
        if (!v) return RETURN_TO;
        var a = document.createElement('a');
        a.href = v;
        if (a.hostname && a.hostname !== location.hostname) return RETURN_TO;
        var p = (a.pathname.charAt(0) === '/' ? a.pathname : '/' + a.pathname) + (a.search || '');
        return /^\/shop\/(orderform|cart)\.php/.test(p) ? p : RETURN_TO;
      } catch (e) { return RETURN_TO; }
    }
    function lastItemId() {
      var u = lastItem();
      var m = /it_id=([A-Za-z0-9_-]{1,40})$/.exec(u);
      return m ? m[1] : '';
    }

    /* '주문 계속하기': 주문서를 먼저 읽어 보고(최대 3초) 진짜 주문서면 그리로, 아니면 사던 상품(자동 바로구매) */
    function continueOrder(btn, to, itemId) {
      if (btn.getAttribute('data-dmf-busy')) return;
      btn.setAttribute('data-dmf-busy', '1');
      btn.setAttribute('aria-busy', 'true');
      btn.textContent = '주문서를 여는 중입니다…';
      btn.style.opacity = '.7';
      var done = false;
      var leave = function (ok) {
        if (done) return; done = true;
        store('del');
        var dest = ok ? to : (itemId ? '/shop/item.php?it_id=' + itemId + '&dmf_autobuy=' + makeBuyToken(itemId) : to);
        btn.setAttribute('data-dmf-dest', dest);
        if (window.__DMF_NO_NAV) return; // 로컬 시험 전용(실제 사이트에는 없음)
        location.href = dest;
      };
      setTimeout(function () { leave(false); }, CHECK_MS);
      try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', to, true);
        xhr.timeout = CHECK_MS;
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          var finalUrl = xhr.responseURL || '';
          var body = xhr.responseText || '';
          var ok = xhr.status === 200
            && /\/shop\/orderform\.php/.test(finalUrl) && !/cart\.php|login\.php/.test(finalUrl.replace(/\?.*$/, ''))
            && /name=["']?forderform|id=["']?forderform/.test(body)
            && !/장바구니가\s*비어|장바구니에\s*담긴\s*상품이\s*없/.test(body);
          leave(ok);
        };
        xhr.ontimeout = function () { leave(false); };
        xhr.onerror = function () { leave(false); };
        xhr.send(null);
      } catch (e) { leave(false); }
    }

    /* 자동 바로구매 1회용 표(보안: 외부 링크의 ?dmf_autobuy= 로는 누르지 않음, 이 스크립트가 만든 표만 10분 안에 1번) */
    function makeBuyToken(itemId) {
      var t = '';
      try {
        var a = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(a);
        for (var i = 0; i < a.length; i++) t += ('0' + a[i].toString(16)).slice(-2);
      } catch (e) { t = String(Math.random()).slice(2) + String(Date.now()); }
      try { localStorage.setItem(TOKEN_KEY, JSON.stringify({ t: t, it: itemId, ts: Date.now() })); } catch (e) { /* 무시 */ }
      return t;
    }
    function takeBuyToken(t, itId) {
      try {
        var raw = localStorage.getItem(TOKEN_KEY);
        localStorage.removeItem(TOKEN_KEY); // 한 번 보면 바로 지움
        if (!raw || !t) return false;
        var o = JSON.parse(raw);
        return !!o && o.t === t && o.it === itId && typeof o.ts === 'number' && (Date.now() - o.ts) < 10 * 60 * 1000;
      } catch (e) { return false; }
    }

    /* 상품 페이지 자동 바로구매(회원만, 이 스크립트가 만든 1회용 표가 맞을 때만, 같은 탭 한 번만) */
    function autoBuy(itId, tok) {
      var allowed = takeBuyToken(tok, itId);
      try {
        var clean = location.pathname + (location.search || '').replace(/([?&])dmf_autobuy=[^&#]*(&|$)/, function (m, a, b) { return b ? a : ''; }).replace(/[?&]$/, '') + (location.hash || '');
        if (window.history && history.replaceState) history.replaceState(history.state, '', clean);
      } catch (e) { /* 무시 */ }
      onReady(function () {
        setTimeout(function () {
          try {
            if (!allowed) return; // 표가 없거나 다르면(외부 링크 등) 아무것도 안 함
            if (!(typeof window.g5_is_member !== 'undefined' && window.g5_is_member)) return; // 비회원은 아무것도 안 함
            var ss = window.sessionStorage;
            if (!ss) return;
            var prev = ss.getItem(AUTOBUY_KEY);
            if (prev) return; // 이미 한 번 함(되풀이 방지)
            ss.setItem(AUTOBUY_KEY, JSON.stringify({ it: itId, ts: Date.now() }));
            var f = document.forms.fitem;
            var b = f && f.querySelector('#sit_ov_btn .sit_btn_buy, button.sit_btn_buy');
            if (!b || b.disabled) return;
            b.click(); // 원래 바로구매 그대로(옵션 검사 포함)
          } catch (e) { /* 무시 */ }
        }, 300);
      });
    }

    function showRegisterCard() {
      if (document.getElementById('dmf-reg-card')) return;
      var flag = store('get');
      fetchCoupons(function (cp) {
        try {
          if (document.getElementById('dmf-reg-card')) return;
          var hasCoupon = cp.state !== 'none'; // 분명히 비어 있을 때만 쿠폰 카드를 빼고
          if (!hasCoupon && !flag) return;      // 주문 중도 아니면 아무것도 안 보임
          addStyle('dmf-reg-card-style', CARD_CSS);
          var box = el('section', '');
          box.id = 'dmf-reg-card';
          box.setAttribute('aria-label', hasCoupon ? '쿠폰 지급 안내' : '주문 계속 안내');
          if (hasCoupon) {
            var t = el('div', 'dmf-ticket');
            var amt = el('div', 'dmf-ticket-amt');
            amt.appendChild(el('strong', '', '5,000원'));
            amt.appendChild(el('small', '', '할인쿠폰'));
            var body = el('div', 'dmf-ticket-body');
            body.appendChild(el('p', 'dmf-ticket-title', '5,000원 할인쿠폰이 지급되었습니다'));
            var meta = COUPON_NAME + ' · 최소 주문금액 없음' + (cp.state === 'found' && cp.expiry ? ' · 사용기한 ~' + cp.expiry : '');
            var mp = el('p', 'dmf-ticket-meta', meta);
            mp.setAttribute('data-dmf-coupon', cp.state + (cp.expiry ? ':' + cp.expiry : ''));
            body.appendChild(mp);
            t.appendChild(amt);
            t.appendChild(body);
            box.appendChild(t);
            var hint = el('p', 'dmf-ticket-hint');
            hint.appendChild(document.createTextNode('결제 화면에서 '));
            hint.appendChild(el('b', '', "'쿠폰적용'"));
            hint.appendChild(document.createTextNode('을 눌러 주세요.'));
            box.appendChild(hint);
          } else {
            box.appendChild(el('p', 'dmf-plain', '가입이 완료되었습니다. 이어서 주문을 계속해 주세요.'));
          }
          var to, label;
          if (flag) {
            to = orderPath(flag.returnTo);
            label = '주문 계속하기';
          } else if (lastItem()) {
            to = lastItem(); label = '보던 상품으로 돌아가기';
          } else {
            to = '/'; label = '쇼핑 계속하기';
          }
          var go = el('a', 'dmf-reg-btn', label);
          go.href = to;
          if (flag) {
            var itemId = (typeof flag.item === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(flag.item)) ? flag.item : lastItemId();
            go.addEventListener('click', function (ev) {
              if (/^\/shop\/orderform\.php/.test(to)) {
                if (ev && ev.preventDefault) ev.preventDefault();
                continueOrder(go, to, itemId);
              } else {
                store('del');
              }
            });
          }
          box.appendChild(go);
          var host = document.getElementById('reg_result');
          if (host) host.insertBefore(box, host.firstChild);
          else {
            var c = document.getElementById('container') || document.getElementById('wrapper') || document.body;
            c.insertBefore(box, c.firstChild);
          }
        } catch (e) { /* 무시 */ }
      });
    }

  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/sns_kakao_first.js ===== */
  add('sns_kakao_first', function () {
/* 다모아플라워 로그인·회원가입 화면 소셜 버튼 순서 (v1.0.15, 2026-12-08, PM 12-08)
 * 하는 일: /bbs/login.php·/bbs/register.php 의 테마 소셜 버튼 묶음(#sns_login·#sns_register)에서
 *  - 카카오 버튼을 맨 위로 옮기고 크게(login_fix.js 주문 경유 화면의 노란 큰 버튼과 같은 #FEE500·둥근 54px·굵은 글씨),
 *  - 네이버 버튼은 그 아래 작은 회색 글자 링크로(없애지 않음 — 기존 네이버 회원 로그인).
 *  목적 = 새 가입을 카카오로 모아 카카오톡 채널 추가(가입 동의 화면 체크칸)를 늘림.
 *  버튼 요소·주소·테마 클릭 동작(휴대폰 이동·PC 팝업, .sns-wrap 위임 처리)은 그대로 — 순서와 모양(class 하나)만 바꾼다.
 *  주문 경유 로그인 화면(login_fix.js v6 탭형)의 '아이디로 로그인' 탭 안 테마 버튼도 같은 순서·모양이 된다(맨 위 카카오 큰 버튼은 login_fix 그대로).
 * 카카오·네이버 중 하나라도 없거나 구조가 다르면 아무것도 안 함. 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/bbs/login.php') === -1 && path.indexOf('/bbs/register.php') === -1) return;
    if (window.__dmfKarrot && window.__dmfKarrot.is()) return; // v1.0.18: 당근 손님에게는 카카오를 앞세우지 않음(테마 원래 순서, PM 12-09)
    var ids = ['sns_login', 'sns_register'];
    for (var i = 0; i < ids.length; i++) {
      var box = document.getElementById(ids[i]);
      if (!box || /(^|\s)dmf-kfirst(\s|$)/.test(box.className)) continue;
      var wrap = box.querySelector('.sns-wrap');
      var k = wrap && wrap.querySelector('a.sns-kakao[href]');
      var n = wrap && wrap.querySelector('a.sns-naver[href]');
      if (!k || !n || k.parentNode !== wrap || n.parentNode !== wrap) continue;
      if (!/[?&]provider=kakao/.test(k.getAttribute('href') || '') || !/[?&]provider=naver/.test(n.getAttribute('href') || '')) continue;
      wrap.insertBefore(k, wrap.firstChild);
      wrap.appendChild(n);
      box.className += ' dmf-kfirst';
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/coupon_notice.js ===== */
  add('coupon_notice', function () {
/* 다모아플라워 상품 페이지 쿠폰 안내 (v5d, 2026-12-02, PM 지시 — 상품 페이지 표시는 카카오 노랑, v5c와 같음)
 * 설치 위치: 관리자 > 기본환경설정 > 추가 script, css (모든 페이지 <head>)
 * 하는 일: /shop/item.php 에서 로그인 안 한 손님에게만
 *   1) 상품 사진 위(사이트 머리 바로 아래)에 얇은 띠 한 줄: [쿠폰] 카카오로 가입하면 5,000원 할인쿠폰 바로 지급
 *      (예전 '가격 아래 한 줄'은 없앰 — 안내는 하나만)
 *   2) 원래 '바로구매' 버튼 테두리 위에 작은 꼬리표: 카카오 가입 시 5,000원 할인
 *      (버튼이 하는 일·누르는 자리는 그대로. 꼬리표는 눌러지지 않음. 휴대폰에서 버튼이 좁으면 꼬리표가 왼쪽 버튼 테두리 위까지 살짝 걸침)
 *   ※ 화면 아래 고정 바로구매 바의 꼬리표는 'UX 2차' 스크립트가 바를 만들 때 같이 붙임.
 *   근거: 신규회원 쿠폰 F22(5,000원·최소 주문 없음·30일), 소셜(네이버) 가입 회원 자동 지급 기록 12-02 확인.
 *         카카오 가입도 같은 경로로 지급된다고 봄 [추정].
 * 회원(g5_is_member 값 있음)에게는 아무것도 보이지 않음. 두 번 실행되어도 한 번만 적용.
 * 지우는 법: 추가 script 에서 '[다모아] 상품 쿠폰 안내 시작'~'끝' 줄까지 지우면 원래대로.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfCouponNoticeV5) return;
    window.__dmfCouponNoticeV5 = true;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    if (window.__dmfKarrot && window.__dmfKarrot.is()) return; // v1.0.18: 당근 손님에게는 카카오 가입 쿠폰 안내를 만들지 않음(PM 12-09)

    var CSS = [
      '#dmf-coupon-top{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:0;padding:8px 16px;background:#FFF7B8;border-bottom:1px solid #F2DF5C;color:#191919;font-size:14px;font-weight:700;line-height:1.35;letter-spacing:-.2px;text-align:center;word-break:keep-all}',
      '#dmf-coupon-top .dmf-cp-tag{flex:0 0 auto;padding:2px 8px;border-radius:10px;background:#FEE500;color:#191919;border:1px solid #191919;font-size:12px;font-weight:700;line-height:1.4}',
      '#sit_ov_btn .sit_btn_buy.dmf-has-tail{position:relative;overflow:visible}',
      '.dmf-buy-tail{position:absolute;top:-11px;right:-2px;z-index:2;display:inline-block;max-width:none;padding:2px 8px;border-radius:10px;background:#FEE500;color:#191919 !important;box-shadow:0 1px 3px rgba(0,0,0,.18);font-size:11px;font-weight:700;line-height:1.4;letter-spacing:-.2px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.15);pointer-events:none;text-indent:0}'
    ].join('\n');

    function isMember() { return typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member; }
    function addStyle() {
      if (document.getElementById('dmf-coupon-style')) return;
      var st = document.createElement('style');
      st.id = 'dmf-coupon-style';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    }
    function span(cls, text) { var n = document.createElement('span'); n.className = cls; n.textContent = text; return n; }

    function topStrip() {
      if (document.getElementById('dmf-coupon-top')) return;
      var anchor = document.getElementById('sit') || document.getElementById('sit_ov_from');
      if (!anchor || !anchor.parentNode) return;
      var bar = document.createElement('div');
      bar.id = 'dmf-coupon-top';
      bar.setAttribute('role', 'note');
      bar.appendChild(span('dmf-cp-tag', '쿠폰'));
      bar.appendChild(span('dmf-cp-text', '카카오로 가입하면 5,000원 할인쿠폰 바로 지급'));
      anchor.parentNode.insertBefore(bar, anchor);
    }

    function buyTail() {
      var form = document.forms.fitem;
      var btn = form && form.querySelector('#sit_ov_btn .sit_btn_buy, button.sit_btn_buy');
      if (!btn || btn.querySelector('.dmf-buy-tail')) return;
      btn.className += ' dmf-has-tail';
      var t = span('dmf-buy-tail', '카카오 가입 시 5,000원 할인');
      t.setAttribute('aria-hidden', 'true'); // 버튼 이름은 '바로구매' 그대로(읽기 프로그램용)
      btn.appendChild(t);
    }

    function run() {
      try {
        if (isMember()) return; // 회원에게는 안 보임
        // 예전 판(가격 아래 한 줄)이 남아 있으면 지움 — 안내는 하나만
        var old = document.getElementById('dmf-coupon-line');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        addStyle();
        try { topStrip(); } catch (e) { /* 이 부분만 건너뜀 */ }
        try { buyTail(); } catch (e) { /* 이 부분만 건너뜀 */ }
      } catch (e) { /* 무시 */ }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  } catch (e) { /* 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/ux_round2.js ===== */
  add('ux_round2', function () {
/* 다모아플라워 사이트 UI 보정 2차 (v5d, 2026-12-02 — 상품 페이지 꼬리표는 카카오 노랑, v5c와 같음)
 * 설치 위치: 관리자 > 기본환경설정 > 추가 script, css (모든 페이지 <head>), 기존 블록 아래에 덧붙임
 * 하는 일
 *  1) 모든 페이지: 아래쪽 카톡 채팅 말풍선(긴 배너)을 접고, 테마에 원래 있는 둥근 카카오 버튼('+' 위)을 보이게 함
 *     (테마의 X 버튼과 똑같이 .is_closed 만 붙임 — 링크는 원래 것 그대로)
 *  2) 상품 페이지: 화면 아래 고정 '바로구매' 바(가격 + 버튼). 누르면 원래 바로구매 버튼을 그대로 누름.
 *     비회원에게는 바의 버튼 위에 '카카오 가입 시 5,000원 할인' 꼬리표(누르는 자리·동작은 그대로)
 *  3) 상품 페이지: 공유 아이콘을 '배송비' 표시 옆으로 옮겨 오른쪽 둥근 버튼들과 겹치지 않게 함
 *  4) 주문서: 리본 칸 이름표, 오른쪽 리본 추천 문구(눌러야 채움), 왼쪽 리본 예시
 *  5) 주문서: 영수증은 '필요 없음'(원래 '없음' 라디오, 값 빈칸)을 미리 골라 두고, 한 줄로 접기
 *     (다른 것이 이미 골라져 있으면 건드리지 않음)
 *  6) 주문서: 입력칸을 가리는 오른쪽 아래 둥근 버튼(카카오·+·TOP)과 채팅 말풍선을 숨김
 *  7) 주문서(회원만): '쿠폰적용' 버튼이 있으면 눈에 띄게 + '5,000원 할인쿠폰 사용 가능' 안내. 없으면 아무것도 안 함 [추정: 회원 화면 미확인]
 * 요소를 못 찾으면 그 부분은 아무것도 하지 않는다. 오류가 나도 페이지는 그대로. 두 번 실행되어도 한 번만 적용.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfUxRound2V5) return; // 두 번 실행 방지
    window.__dmfUxRound2V5 = true;
    // __DMF_PREVIEW_PATH 는 로컬 미리보기 전용(실제 사이트에는 없음)
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();

    /* 추천 문구 — 새로 지은 문구 없음. 출처: 이벤트 '화환 리본 문구 안내'(S13)·근조편(S11)·축하편(S12),
       원본 assets/site_event/landing_ribbon_astra/event_body_common_live.html 등 */
    var CHIPS = {
      geunjo: ['삼가 고인의 명복을 빕니다', '삼가 故人의 冥福을 빕니다', '깊은 애도를 표합니다', '삼가 조의를 표합니다', '謹弔'],
      chukha: ['결혼을 축하드립니다', '祝 結婚', '祝 華婚', '祝 開業', '祝 發展', '祝 昇進']
    };
    var LEFT_EXAMPLE = '예: 김○○ 또는 ○○산업 대표 김○○'; // S12 '보내는 분 쓰는 법'

    function onReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }
    function safe(fn) { try { fn(); } catch (e) { /* 이 부분만 건너뜀 */ } }
    function addStyle(id, css) {
      if (document.getElementById(id)) return;
      var st = document.createElement('style');
      st.id = id;
      st.appendChild(document.createTextNode(css));
      (document.head || document.documentElement).appendChild(st);
    }
    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    }
    function fire(node, type) {
      try { node.dispatchEvent(new Event(type, { bubbles: true })); }
      catch (e) { var ev = document.createEvent('Event'); ev.initEvent(type, true, true); node.dispatchEvent(ev); }
    }

    function isMember() { return typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member; }
    var TAIL_TEXT = '카카오 가입 시 5,000원 할인'; // 상품 쿠폰 안내 블록의 원래 버튼 꼬리표와 같은 문구

    // 주문서: 둥근 버튼·말풍선은 처음부터 숨김(깜빡임 방지, CSS만)
    if (path.indexOf('/shop/orderform.php') !== -1) {
      safe(function () {
        addStyle('dmf-of-noquick-style', 'html .quick_menu_box, html [data-js="chatBanner"]{display:none !important}');
      });
    }

    onReady(function () {
      safe(kakaoButton);
      if (path.indexOf('/shop/item.php') !== -1) {
        safe(buyBar);
        safe(shareMove);
      }
      if (path.indexOf('/shop/orderform.php') !== -1) {
        safe(ribbonHelp);
        safe(receiptDefault);
        safe(receiptFold);
        safe(couponEmphasis);
      }
    });

    /* ---------- 1) 카톡: 말풍선 → 둥근 버튼 ---------- */
    function kakaoButton() {
      var banner = document.querySelector('[data-js="chatBanner"]');
      var bannerLink = banner && banner.querySelector('a.chat_banner_link');
      var round = document.querySelector('.quick_menu_box a.quick_menu_link_img');
      if (!banner || !bannerLink || !round) return;
      // 둥근 버튼이 말풍선과 같은 곳으로 가는 경우에만 바꾼다
      if (round.getAttribute('href') !== bannerLink.getAttribute('href')) return;
      banner.classList.add('is_closed'); // 테마의 X 버튼과 같은 동작(테마 CSS가 둥근 버튼을 보여 줌)
      round.setAttribute('aria-label', '카카오톡 채팅 문의');
      var img = round.querySelector('img');
      if (img) img.setAttribute('alt', '카카오톡 채팅 문의');
    }

    /* ---------- 2) 상품 페이지 아래 고정 바로구매 바 ---------- */
    function buyBar() {
      var form = document.forms.fitem;
      if (!form) return;
      var orig = form.querySelector('button.sit_btn_buy, button[value="바로구매"], input[value="바로구매"]');
      if (!orig || orig.disabled) return;
      if (document.getElementById('dmf-buybar')) return;

      addStyle('dmf-buybar-style', [
        '.dmf-buybar{position:fixed;left:0;right:0;bottom:0;z-index:59;display:flex;align-items:center;gap:14px;box-sizing:border-box;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));background:#fff;border-top:1px solid #eee;box-shadow:0 -4px 16px rgba(0,0,0,.08);transform:translateY(0);transition:transform .25s ease}',
        '.dmf-buybar.dmf-hide{transform:translateY(110%)}',
        '.dmf-buybar-price{flex:0 0 auto;display:flex;flex-direction:column;line-height:1.2;text-align:left}',
        '.dmf-buybar-price small{font-size:12px;color:#888}',
        '.dmf-buybar-price strong{font-size:18px;font-weight:700;color:#222}',
        '.dmf-buybar-btn{flex:1 1 auto;box-sizing:border-box;display:flex;align-items:center;justify-content:center;height:52px;margin:0;padding:0 16px;border:0;border-radius:30px;background:var(--main-color,#e07a5f);color:#fff;font-family:inherit;font-size:16px;font-weight:700;line-height:1;cursor:pointer;-webkit-appearance:none;appearance:none}',
        '.dmf-buybar-btn:active{opacity:.85}',
        '.dmf-buybar-btn.dmf-has-tail{position:relative;overflow:visible}',
        '.dmf-buybar-tail{position:absolute;top:-9px;right:12px;display:inline-block;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis;padding:2px 8px;border-radius:10px;background:#FEE500;color:#191919;box-shadow:0 1px 3px rgba(0,0,0,.18);font-size:11px;font-weight:700;line-height:1.4;letter-spacing:-.2px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.15);pointer-events:none}',
        'html.dmf-buybar-on .quick_menu_box{bottom:calc(var(--dmf-buybar-h,72px) + 12px) !important;transition:bottom .25s ease}',
        'html.dmf-buybar-on body{padding-bottom:var(--dmf-buybar-h,72px)}',
        '@media (min-width:1280px){.dmf-buybar{display:none}html.dmf-buybar-on .quick_menu_box{bottom:clamp(16px,3vw,36px) !important}html.dmf-buybar-on body{padding-bottom:0}}'
      ].join('\n'));

      var bar = el('div', 'dmf-buybar');
      bar.id = 'dmf-buybar';
      var priceBox = el('div', 'dmf-buybar-price');
      priceBox.appendChild(el('small', '', '총 금액'));
      var priceStrong = el('strong', '', '');
      priceBox.appendChild(priceStrong);
      var btn = el('button', 'dmf-buybar-btn', '바로구매');
      btn.type = 'button';
      btn.addEventListener('click', function () { orig.click(); }); // 원래 버튼 그대로(옵션·수량 검사 포함)
      if (!isMember() && !(window.__dmfKarrot && window.__dmfKarrot.is())) { // v1.0.18: 당근 손님은 꼬리표 없음(PM 12-09)
        btn.className += ' dmf-has-tail';
        var tail = el('span', 'dmf-buybar-tail', TAIL_TEXT);
        tail.setAttribute('aria-hidden', 'true');
        btn.appendChild(tail);
        btn.setAttribute('aria-label', '바로구매');
      }
      bar.appendChild(priceBox);
      bar.appendChild(btn);
      document.body.appendChild(bar);

      function readPrice() {
        var s = document.querySelector('#sit_tot_price strong');
        var t = s && s.textContent.replace(/\s+/g, '');
        if (!t || t === '0') {
          var hp = document.getElementById('it_price');
          if (hp && /^\d+$/.test(hp.value)) t = Number(hp.value).toLocaleString('ko-KR');
        }
        priceStrong.textContent = t ? t + '원' : '';
        priceBox.style.display = t ? '' : 'none';
      }
      readPrice();
      var tot = document.getElementById('sit_tot_price');
      if (tot && window.MutationObserver) new MutationObserver(readPrice).observe(tot, { childList: true, subtree: true, characterData: true });

      var root = document.documentElement;
      function setH() { root.style.setProperty('--dmf-buybar-h', bar.offsetHeight + 'px'); }
      setH();
      window.addEventListener('resize', setH);
      function show(on) {
        bar.className = on ? 'dmf-buybar' : 'dmf-buybar dmf-hide';
        root.className = root.className.replace(/\s*dmf-buybar-on/g, '') + (on ? ' dmf-buybar-on' : '');
      }
      show(true);
      // 원래 바로구매 버튼이 화면에 보이면 바를 숨김
      if (window.IntersectionObserver) {
        new IntersectionObserver(function (es) {
          for (var i = 0; i < es.length; i++) show(!es[i].isIntersecting);
        }, { threshold: 0.5 }).observe(orig);
      }
    }

    /* ---------- 2-1) 상품 페이지: 공유 아이콘을 둥근 버튼과 안 겹치는 자리로 ---------- */
    function shareMove() {
      var opt = document.getElementById('sit_btn_opt');
      var row = document.querySelector('#sit_ov .gw-sit-ov-top');
      if (!opt || !row || !opt.querySelector('.btn_share') || /dmf-share-moved/.test(opt.className)) return;
      addStyle('dmf-share-style', [
        '#sit_ov .gw-sit-ov-top{align-items:center;flex-wrap:wrap}',
        '#sit_ov .gw-sit-ov-top > #sit_btn_opt.dmf-share-moved{position:relative;top:auto;right:auto;left:auto;margin:0 0 0 2px;padding:0;border:0;border-radius:0;background:none;line-height:normal}',
        '#sit_btn_opt.dmf-share-moved > button{width:36px;height:36px}',
        '#sit_btn_opt.dmf-share-moved .sns_area{top:42px;left:0;right:auto}',
        '#sit_btn_opt.dmf-share-moved .sns_area:before, #sit_btn_opt.dmf-share-moved .sns_area:after{left:13px;right:auto}'
      ].join('\n'));
      opt.className += ' dmf-share-moved';
      row.appendChild(opt); // 원래 버튼·공유 창을 통째로 옮김(동작은 테마 그대로)
    }

    /* ---------- 3) 주문서 리본 ---------- */
    function ribbonKind(name) {
      if (/근조|謹弔|조의|장례/.test(name)) return 'geunjo';
      if (/축하|祝|결혼|개업|축/.test(name)) return 'chukha';
      return '';
    }
    function ribbonHelp() {
      var rights = document.querySelectorAll('input[name^="rb_right_content["]');
      if (!rights.length) return;
      addStyle('dmf-ribbon-style', [
        '.dmf-rb-label{display:block;margin:10px 0 4px;font-size:14px;font-weight:600;color:#333;text-align:left}',
        '.dmf-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}',
        '.dmf-chips-title{width:100%;font-size:12px;color:#888;text-align:left}',
        '.dmf-chip{box-sizing:border-box;min-height:36px;margin:0;padding:6px 12px;border:1px solid #ddd;border-radius:18px;background:#fff;color:#333;font-family:inherit;font-size:13px;line-height:1.3;cursor:pointer;-webkit-appearance:none;appearance:none}',
        '.dmf-chips .dmf-chip[aria-pressed="true"]{border-color:var(--main-color,#e07a5f) !important;background:var(--main-color,#e07a5f) !important;color:#fff !important}'
      ].join('\n'));
      for (var i = 0; i < rights.length; i++) {
        (function (right) {
          var m = /\[(\d+)\]/.exec(right.name);
          if (!m) return;
          var idx = m[1];
          var box = right.parentNode;
          if (!box || box.querySelector('.dmf-chips') || box.querySelector('.dmf-rb-label')) return;
          var left = box.querySelector('input[name="rb_left_content[' + idx + ']"]');
          var nameEl = box.querySelector('input[name="it_ribbon_name[' + idx + ']"]');
          var kind = ribbonKind(nameEl ? nameEl.value : '');

          if (!right.id) right.id = 'dmf-rb-right-' + idx;
          var rl = el('label', 'dmf-rb-label', kind === 'geunjo' ? '오른쪽 리본 (조의 문구)' : kind === 'chukha' ? '오른쪽 리본 (축하 문구)' : '오른쪽 리본 (문구)');
          rl.setAttribute('for', right.id);
          box.insertBefore(rl, right);
          right.setAttribute('placeholder', kind ? '직접 쓰시거나 아래 문구를 눌러 주세요' : '리본 문구를 써 주세요');

          if (kind && CHIPS[kind]) {
            var chips = el('div', 'dmf-chips');
            chips.appendChild(el('span', 'dmf-chips-title', '자주 쓰는 문구 (누르면 채워집니다)'));
            var list = CHIPS[kind];
            var max = parseInt(right.getAttribute('maxlength'), 10);
            for (var c = 0; c < list.length; c++) {
              if (max > 0 && list[c].length > max) continue; // 글자 수 제한 지킴
              (function (text) {
                var chip = el('button', 'dmf-chip', text);
                chip.type = 'button';
                chip.setAttribute('aria-pressed', 'false');
                chip.addEventListener('click', function () {
                  right.value = text; // 누를 때만 채움(미리 채우지 않음)
                  fire(right, 'input'); fire(right, 'change'); fire(right, 'keyup');
                  markPressed();
                });
                chips.appendChild(chip);
              })(list[c]);
            }
            var markPressed = function () {
              var bs = chips.querySelectorAll('.dmf-chip');
              for (var b = 0; b < bs.length; b++) bs[b].setAttribute('aria-pressed', bs[b].textContent === right.value ? 'true' : 'false');
            };
            right.addEventListener('input', markPressed);
            box.insertBefore(chips, right.nextSibling);
          }

          if (left) {
            if (!left.id) left.id = 'dmf-rb-left-' + idx;
            var ll = el('label', 'dmf-rb-label', '왼쪽 리본 (보내는 분)');
            ll.setAttribute('for', left.id);
            box.insertBefore(ll, left);
            left.setAttribute('placeholder', LEFT_EXAMPLE);
          }
        })(rights[i]);
      }
    }

    /* ---------- 4-0) 주문서 영수증: '없음' 미리 고르기 ---------- */
    // 원래 검사(orderfield_check)는 '하나는 꼭 고르기'만 본다. 원래 '없음' 라디오(값 빈칸)를 고르면 그대로 통과.
    // 다른 것이 이미 골라져 있으면(뒤로 가기 등) 건드리지 않는다.
    function receiptDefault() {
      var none = document.getElementById('od_receipt_type_none');
      if (!none || none.name !== 'od_receipt_type' || none.value !== '') return;
      var radios = document.querySelectorAll('input[name="od_receipt_type"]');
      for (var i = 0; i < radios.length; i++) if (radios[i].checked) return;
      none.checked = true;
      fire(none, 'change');
    }

    /* ---------- 4) 주문서 영수증 접기 ---------- */
    function receiptFold() {
      var none = document.getElementById('od_receipt_type_none');
      if (!none) return;
      var radioLi = none.closest ? none.closest('li') : null;
      var list = radioLi && radioLi.parentNode;
      if (!radioLi || !list || document.getElementById('dmf-rc')) return;
      var radios = list.querySelectorAll('input[name="od_receipt_type"]');
      if (radios.length < 2) return;
      var notice = document.getElementById('sod_frm_receipt');
      var extra = [document.getElementById('receipt_type1'), document.getElementById('receipt_type2')];

      addStyle('dmf-rc-style', [
        '.dmf-rc{list-style:none}',
        '.dmf-rc-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
        '.dmf-rc-q{font-size:15px;font-weight:600;color:#333}',
        '.dmf-rc-choices{display:flex;align-items:center;gap:14px}',
        '.dmf-rc-none{display:inline-flex;align-items:center;min-height:36px}',
        '.dmf-rc-toggle{margin:0;padding:8px 2px;border:0;background:none;color:#666;font-family:inherit;font-size:13px;text-decoration:underline;cursor:pointer}',
        '.dmf-rc-collapsed .dmf-rc-item{display:none !important}',
        '.dmf-rc-note{list-style:none}'
      ].join('\n'));

      // 접힌 줄: "영수증이 필요하신가요?"  [○ 필요 없음]  [필요해요 ▾]
      // 원래 검사가 '하나는 꼭 고르기'를 요구하므로 '없음' 라디오(원래 것)는 접힌 줄에 그대로 보이게 둔다.
      // '없음'은 receiptDefault 가 미리 골라 둔다(v5, PM 12-02).
      var row = el('li', 'dmf-rc');
      row.id = 'dmf-rc';
      var line = el('div', 'dmf-rc-row');
      var q = el('span', 'dmf-rc-q', '영수증이 필요하신가요?');
      var noneLabel = list.querySelector('label[for="od_receipt_type_none"]');
      if (!noneLabel) return;
      // 원래 라디오와 원래 라벨을 나란히 옮김(테마의 동그라미 모양이 '라디오 + 라벨' 구조에 붙어 있음)
      var noneWrap = el('span', 'dmf-rc-none');
      noneWrap.appendChild(none);
      noneWrap.appendChild(document.createTextNode(' '));
      noneWrap.appendChild(noneLabel);
      noneLabel.textContent = '필요 없음';
      var tg = el('button', 'dmf-rc-toggle', '필요해요');
      tg.type = 'button';
      tg.setAttribute('aria-expanded', 'false');
      line.appendChild(q);
      var right = el('span', 'dmf-rc-choices');
      right.appendChild(noneWrap);
      right.appendChild(tg);
      line.appendChild(right);
      row.appendChild(line);
      list.insertBefore(row, radioLi);

      // 안내 문구(영수증 요청 시 안내 사항)도 접힌 영역으로 옮김
      if (notice) {
        var noteLi = el('li', 'dmf-rc-note dmf-rc-item');
        list.insertBefore(noteLi, radioLi);
        noteLi.appendChild(notice);
      }
      radioLi.className += ' dmf-rc-item';
      for (var i = 0; i < extra.length; i++) if (extra[i]) extra[i].className += ' dmf-rc-item';

      var host = list;
      function setOpen(open) {
        host.className = host.className.replace(/\s*dmf-rc-collapsed/g, '') + (open ? '' : ' dmf-rc-collapsed');
        tg.textContent = open ? '접기' : '필요해요';
        tg.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      // '없음' 말고 다른 것이 이미 골라져 있으면(뒤로 가기 등) 펼친 채로 둠
      var otherChecked = false;
      for (var r = 0; r < radios.length; r++) if (radios[r].checked && radios[r] !== none) otherChecked = true;
      setOpen(otherChecked);
      tg.addEventListener('click', function () { setOpen(/dmf-rc-collapsed/.test(host.className)); });
    }

    /* ---------- 7) 주문서(회원): 쿠폰적용 버튼 눈에 띄게 [추정: 회원+쿠폰 화면 미확인] ---------- */
    function couponEmphasis() {
      if (!isMember()) return;
      if (document.getElementById('dmf-cp-hint')) return;
      var norm = function (n) { return (n.textContent || '').replace(/\s+/g, ''); };
      var found = [];
      var add = function (n) { if (n && found.indexOf(n) === -1) found.push(n); };
      add(document.getElementById('od_coupon_btn'));
      var byCls = document.querySelectorAll('.cp_btn, #sc_coupon_btn');
      for (var i = 0; i < byCls.length; i++) add(byCls[i]);
      var all = document.querySelectorAll('#forderform button, #forderform a, form[name="forderform"] button, form[name="forderform"] a');
      for (var j = 0; j < all.length; j++) if (norm(all[j]) === '쿠폰적용') add(all[j]);
      var btns = [];
      for (var k = 0; k < found.length; k++) if (norm(found[k]).indexOf('쿠폰적용') !== -1) btns.push(found[k]);
      if (!btns.length) return; // 버튼이 없으면 아무것도 하지 않음
      addStyle('dmf-cp-strong-style', [
        '.dmf-cp-strong{display:inline-block !important;margin-left:4px !important;padding:4px 12px !important;line-height:1.4 !important;background:#d93025 !important;border:1px solid #d93025 !important;color:#fff !important;font-weight:700 !important;border-radius:6px !important;box-shadow:0 0 0 3px rgba(217,48,37,.18) !important}',
        '.dmf-cp-hint{display:inline-block;margin:4px 0 0 6px;padding:2px 8px;border-radius:10px;background:#fff4f2;color:#b3261e;font-size:12px;font-weight:700;line-height:1.5;vertical-align:middle;white-space:nowrap}'
      ].join('\n'));
      var main = btns[0];
      for (var b = 0; b < btns.length; b++) {
        if (btns[b].id === 'od_coupon_btn') main = btns[b];
        btns[b].className += ' dmf-cp-strong';
      }
      var hint = el('span', 'dmf-cp-hint', '5,000원 할인쿠폰 사용 가능');
      hint.id = 'dmf-cp-hint';
      if (main.parentNode) main.parentNode.insertBefore(hint, main.nextSibling);
      // 적용 뒤 버튼 글이 '변경'으로 바뀌면 강조·안내를 거둠, '쿠폰적용'으로 돌아오면 다시 보임
      var sync = function () {
        for (var c = 0; c < btns.length; c++) {
          var on = norm(btns[c]).indexOf('쿠폰적용') !== -1;
          btns[c].className = btns[c].className.replace(/\s*dmf-cp-strong/g, '') + (on ? ' dmf-cp-strong' : '');
        }
        hint.style.display = norm(main).indexOf('쿠폰적용') !== -1 ? '' : 'none';
      };
      if (window.MutationObserver) {
        for (var m = 0; m < btns.length; m++) new MutationObserver(sync).observe(btns[m], { childList: true, characterData: true, subtree: true });
      }
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/wedding_side.js ===== */
  add('wedding_side', function () {
/* 다모아플라워 주문서 — 결혼식 화환 '신랑측·신부측' 고르기 (시안, 2026-12-06)
 * 왜: 결혼식장에서는 주문서와 전광판 이름만 맞춰 화환을 놓는다. 어느 쪽인지 빠지면 다른 쪽에 놓일 수 있다(10-20 꽃톡 교육).
 *     혼주인지는 묻지 않고, 신랑측인지 신부측인지만 고르게 한다(PM 12-06).
 * 하는 일 (주문서 /shop/orderform.php 에서만)
 *  1) 장바구니에 축하 상품이 있으면 '받으시는 분' 이름 칸 바로 위에 [신랑측] [신부측] [결혼식 아님] 버튼 3개를 넣는다.
 *     휴대폰 주문서 = 이름 칸이 든 li 앞에 li 하나, PC 주문서(v1.0.9) = 이름 칸이 든 .div_tr 앞에 같은 표 모양 줄(.div_th 제목 + .div_td 버튼).
 *     축하 상품 = 주문서 숨은 칸 it_id[n] 이 'C' 로 시작(축하화환 분류 C200·C203·C204·C037 쌀화환 등) 또는 it_name[n] 에 '축하'.
 *     근조(B…)·그 밖의 상품만 있으면 아무것도 하지 않는다.
 *  2) 하나를 고르기 전에 결제 버튼(결제등록요청·주문하기)을 누르면 원래 동작 전에 막고, 버튼 바로 아래에 안내를 띄운 뒤 그 자리로 화면을 옮긴다.
 *  3) 신랑측·신부측을 고르면 받으시는 분 이름 앞에 "신랑측 " / "신부측 " 을 붙인다(이미 붙어 있으면 다시 안 붙임, 반대쪽이면 바꿈).
 *     '결혼식 아님'은 아무것도 안 붙이고, 앞서 이 스크립트가 붙인 말은 뗀다.
 *     '주문자와 동일'·이름 고쳐 쓰기로 이름이 바뀌어도, 칸을 벗어날 때와 결제 버튼을 누를 때 다시 붙인다.
 * 원래 검사(orderfield_check 등)는 그대로 둔다. 요소를 못 찾으면 아무것도 하지 않는다. 두 번 실행돼도 한 번만 적용.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfWeddingSide) return;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/orderform.php') === -1) return;

    var TEXT = {
      title: '결혼식 화환이면 보내는 쪽을 골라 주세요',
      help: '고르시면 받으시는 분 이름 앞에 ‘신랑측’ 또는 ‘신부측’이 붙습니다.',
      error: '신랑측·신부측·결혼식 아님 중 하나를 골라 주세요.'
    };
    var SIDES = [
      { key: 'groom', label: '신랑측', prefix: '신랑측' },
      { key: 'bride', label: '신부측', prefix: '신부측' },
      { key: 'none', label: '결혼식 아님', prefix: '' }
    ];
    var PREFIX_RE = /^\s*(신랑측|신부측)\s*/;

    function run() {
      if (window.__dmfWeddingSide) return;
      var form = document.forms.forderform;
      if (!form || !form.od_b_name) return;
      if (!hasChukha(form)) return;
      var nameInput = form.od_b_name;
      // 휴대폰: <li> 줄 / PC: <div class="div_tr"> 줄(div_th 제목 + div_td 내용) — v1.0.9
      var nameLi = nameInput.closest ? nameInput.closest('li') : null;
      var pc = false;
      if (!nameLi) { nameLi = nameInput.closest ? nameInput.closest('.div_tr') : null; pc = !!nameLi; }
      if (!nameLi || !nameLi.parentNode) return;
      window.__dmfWeddingSide = true;

      addStyle();
      var chosen = null; // 'groom' | 'bride' | 'none'
      var addedByUs = false; // 이 스크립트가 앞말을 붙였는지(결혼식 아님으로 바꿀 때만 뗌)

      var li = document.createElement(pc ? 'div' : 'li');
      var BASE_CLS = pc ? 'div_tr dmf-ws dmf-ws-pc' : 'dmf-ws';
      li.className = BASE_CLS;
      li.id = 'dmf-ws';
      var title = document.createElement('p');
      title.className = 'dmf-ws-title';
      title.id = 'dmf-ws-title';
      title.textContent = TEXT.title;
      var req = document.createElement('span');
      req.className = 'dmf-ws-req';
      req.textContent = ' (필수)';
      title.appendChild(req);
      var group = document.createElement('div');
      group.className = 'dmf-ws-btns';
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-labelledby', 'dmf-ws-title');
      var btns = [];
      for (var i = 0; i < SIDES.length; i++) {
        (function (s) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'dmf-ws-btn';
          b.setAttribute('role', 'radio');
          b.setAttribute('aria-checked', 'false');
          b.setAttribute('data-side', s.key);
          b.textContent = s.label;
          b.addEventListener('click', function () { choose(s.key); });
          group.appendChild(b);
          btns.push(b);
        })(SIDES[i]);
      }
      var err = document.createElement('p');
      err.className = 'dmf-ws-err';
      err.id = 'dmf-ws-err';
      err.setAttribute('role', 'alert');
      err.textContent = TEXT.error;
      var help = document.createElement('p');
      help.className = 'dmf-ws-help';
      help.textContent = TEXT.help;
      var box = li;
      if (pc) {
        // PC 표 모양 그대로: 왼쪽 제목 칸(div_th)에 제목, 오른쪽 내용 칸(div_td)에 버튼·안내
        var th = document.createElement('div');
        th.className = 'div_th';
        var td = document.createElement('div');
        td.className = 'div_td';
        th.appendChild(title);
        li.appendChild(th);
        li.appendChild(td);
        box = td;
      } else {
        li.appendChild(title);
      }
      box.appendChild(group);
      box.appendChild(err);
      box.appendChild(help);
      nameLi.parentNode.insertBefore(li, nameLi);

      function sideOf(key) {
        for (var k = 0; k < SIDES.length; k++) if (SIDES[k].key === key) return SIDES[k];
        return null;
      }
      function applyPrefix() {
        var s = sideOf(chosen);
        if (!s) return;
        var v = nameInput.value || '';
        var base = v.replace(PREFIX_RE, '');
        var next = v;
        if (s.prefix) {
          next = base ? s.prefix + ' ' + base : ''; // 이름이 비어 있으면 붙이지 않음(원래 '이름 입력' 검사가 그대로 작동)
          if (base) addedByUs = true;
        } else if (addedByUs) {
          next = base;
          addedByUs = false;
        }
        if (next !== v) nameInput.value = next;
      }
      function choose(key) {
        chosen = key;
        for (var b = 0; b < btns.length; b++) btns[b].setAttribute('aria-checked', btns[b].getAttribute('data-side') === key ? 'true' : 'false');
        li.className = BASE_CLS + ' dmf-ws-done';
        applyPrefix();
      }

      // 뒤로 가기 등으로 이름에 이미 앞말이 있으면 그 쪽을 골라 둔 상태로 시작
      var pre = PREFIX_RE.exec(nameInput.value || '');
      if (pre) { addedByUs = true; choose(pre[1] === '신랑측' ? 'groom' : 'bride'); }

      nameInput.addEventListener('change', applyPrefix);
      nameInput.addEventListener('blur', applyPrefix);
      // '주문자와 동일'·배송지 목록은 테마가 이름을 덮어쓴다 → 그 뒤에 다시 붙임
      var addrs = form.querySelectorAll('input[name="ad_sel_addr"]');
      for (var a = 0; a < addrs.length; a++) addrs[a].addEventListener('click', function () { setTimeout(applyPrefix, 0); });

      // 결제 버튼: 원래 onclick(pay_approval / forderform_check)보다 먼저(문서 캡처 단계) 확인
      document.addEventListener('click', function (e) {
        var t = e.target;
        var btn = t && t.closest ? t.closest('[onclick*="pay_approval"], [onclick*="forderform_check"]') : null;
        if (!btn) return;
        if (!chosen) {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          li.className = BASE_CLS + ' dmf-ws-invalid';
          try { li.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e2) { li.scrollIntoView(); }
          try { btns[0].focus({ preventScroll: true }); } catch (e3) { /* 무시 */ }
          return;
        }
        applyPrefix();
      }, true);
    }

    function hasChukha(form) {
      var ids = form.querySelectorAll('input[name^="it_id["]');
      for (var i = 0; i < ids.length; i++) {
        if (/^C/i.test(ids[i].value || '')) return true;
        var m = /\[(\d+)\]/.exec(ids[i].name);
        var nm = m ? form.querySelector('input[name="it_name[' + m[1] + ']"]') : null;
        if (nm && /축하/.test(nm.value || '')) return true;
      }
      return false;
    }

    function addStyle() {
      if (document.getElementById('dmf-ws-style')) return;
      var css = [
        '#sod_frm_taker li.dmf-ws{display:block;list-style:none}', // 여백은 테마의 다른 칸(li)과 같게 둠
        '.dmf-ws-title{margin:0 0 8px;font-size:14px;font-weight:600;color:#333;text-align:left;line-height:1.4}',
        '.dmf-ws-req{font-weight:400;color:#888;font-size:12px}',
        '.dmf-ws-btns{display:flex;gap:6px}',
        '.dmf-ws-btn{flex:1 1 0;box-sizing:border-box;min-height:44px;margin:0;padding:6px 8px;border:1px solid #ddd;border-radius:18px;background:#fff;color:#333;font-family:inherit;font-size:14px;line-height:1.3;cursor:pointer;-webkit-appearance:none;appearance:none}',
        '.dmf-ws-btns .dmf-ws-btn[aria-checked="true"]{border-color:var(--main-color,#e07a5f) !important;background:var(--main-color,#e07a5f) !important;color:#fff !important;font-weight:700}',
        '.dmf-ws-err{display:none;margin:6px 0 0;font-size:13px;font-weight:700;color:#d93025;text-align:left}',
        '.dmf-ws-invalid .dmf-ws-err{display:block}',
        '.dmf-ws-invalid .dmf-ws-btn{border-color:#d93025}',
        '.dmf-ws-help{margin:6px 0 0;font-size:12px;color:#888;text-align:left;line-height:1.4}',
        '.dmf-ws-pc .dmf-ws-title{margin:0}',
        '.dmf-ws-pc .dmf-ws-btns{max-width:420px}'
      ].join('\n');
      var st = document.createElement('style');
      st.id = 'dmf-ws-style';
      st.appendChild(document.createTextNode(css));
      (document.head || document.documentElement).appendChild(st);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
  } catch (e) { /* 어떤 경우에도 주문서를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/holidays.js ===== */
  add('holidays', function () {
/* 다모아플라워 공휴일 목록 (v1.0.27, PM 12-22)
 * 상세 블록 마감 줄(detail_wedding·funeral·chukha 의 deadlineHTML)이 '휴일(토·일·공휴일)인지' 물을 때 쓴다. 화면은 직접 바꾸지 않는다.
 * window.__dmfRestDay(한국 시각으로 옮긴 Date) → 토·일·공휴일이면 true. 이 블록이 없거나 오류면 상세 블록은 토·일만 본다.
 * 목록은 기획 저장소의 챗봇 HOLIDAYS·감독 KR_HOLIDAYS 와 같은 2026~2027(대체공휴일·선거일 포함). 2028년 전에 네 곳을 같이 더한다.
 */
(function () {
  'use strict';
  try {
    var DAYS = (
      '2026-01-01 2026-02-16 2026-02-17 2026-02-18 2026-03-01 2026-03-02 2026-05-01 2026-05-05 2026-05-24 2026-05-25 2026-06-03 2026-06-06 2026-07-17 2026-08-15 2026-08-17 2026-09-24 2026-09-25 2026-09-26 2026-10-03 2026-10-05 2026-10-09 2026-12-25' + ' ' +
      '2027-01-01 2027-02-06 2027-02-07 2027-02-08 2027-02-09 2027-03-01 2027-05-01 2027-05-03 2027-05-05 2027-05-13 2027-06-06 2027-07-17 2027-07-19 2027-08-15 2027-08-16 2027-09-14 2027-09-15 2027-09-16 2027-10-03 2027-10-04 2027-10-09 2027-10-11 2027-12-25 2027-12-27'
    ).split(' ');
    window.__dmfRestDay = function (k) {
      var dow = k.getUTCDay();
      return dow === 0 || dow === 6 || DAYS.indexOf(k.toISOString().slice(0, 10)) !== -1;
    };
  } catch (e) { /* 상세 블록은 토·일만 봄 */ }
})();

  });

  /* ===== src/arrival.js ===== */
  add('arrival', function () {
/* 다모아플라워 상세 블록 도착 안내 (v1.0.28, PM 12-22 'B안 + E안')
 * B안 = 주문 버튼 위 안내 카드(트럭 + 도착 시점 크게), E안 = 첫 화면 글(근조·개업·행사)을 접속 시각에 맞게.
 * 한국 시각 기준: 자정~아침 8시 '오늘 오전 중 도착' / 8시~저녁 7시 '오늘'(남은 시간) / 7시 이후 '내일 오전 중 도착'.
 * 토·일·공휴일(holidays.js)은 '오전 중' 자리가 '오후 1시 전후', 낮 첫 화면은 '접수 후 3시간 내' 대신 '오늘 배송'(휴일은 더 걸림, F6).
 * 결혼식 첫 화면은 접속 시각과 관계없는 약속(예식 30분~1시간 전)이라 detail_wedding.js 에 글이 고정돼 있다.
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md F3~F7·F21. 이 블록이 없거나 오류면 상세 블록은 예전 한 줄 문구를 쓴다.
 */
(function () {
  'use strict';
  try {
    function state() {
      var k = new Date(Date.now() + 9 * 60 * 60 * 1000); // 한국 시각(UTC+9)
      var dow = k.getUTCDay(), rest = window.__dmfRestDay ? window.__dmfRestDay(k) : (dow === 0 || dow === 6);
      var when = rest ? '오후 1시 전후' : '오전 중';
      if (k.getUTCHours() < 8) return { big: '오늘 ' + when + ' 도착', sub: '아침 8시에 접수됩니다' };
      var mins = 19 * 60 - (k.getUTCHours() * 60 + k.getUTCMinutes());
      if (mins > 0) {
        var h = Math.floor(mins / 60), m = mins % 60;
        return { big: '오늘 배송', hero: rest ? '' : '오늘, 접수 후 3시간 내', sub: '저녁 7시 마감까지 <b>' + (h ? h + '시간 ' : '') + m + '분</b>' };
      }
      return { big: '내일 ' + when + ' 도착', sub: '오늘 배송은 저녁 7시에 마감되었습니다' };
    }
    function lines(big, sub) {
      return '<span class="dw-arr-cap">지금 주문하시면</span><b class="dw-arr-big">' + big + '</b><span class="dw-arr-sub">' + sub + '</span>';
    }
    function heroHTML() { var s = state(); return lines(s.hero || s.big, s.sub); }
    window.__dmfArr = {
      card: function (truck) {
        var s = state();
        return '<span class="dw-arr-box"><img class="dw-emo-m" src="' + truck + '" alt=""><span class="dw-arr-tx">' + lines(s.big, s.sub) + '</span></span>' +
          '<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small>';
      },
      /* 첫 화면 글 한 덩어리(.dw-body 하나 — 당근 첫 섹션 교체가 .dw-body 1개를 전제로 함). more = 아래 덧붙일 줄 */
      hero: function (more) {
        return '<p class="dw-body dw-arr-hero"><span data-dw="arrhero">' + heroHTML() + '</span>' + (more ? '<span class="dw-arr-more">' + more + '</span>' : '') + '</p>';
      }
    };
    var last = heroHTML();
    setInterval(function () {
      try {
        var h = heroHTML();
        if (h === last) return;
        last = h;
        var els = document.querySelectorAll('[data-dw="arrhero"]');
        for (var i = 0; i < els.length; i++) els[i].innerHTML = h;
      } catch (e) { /* 무시 */ }
    }, 30000);
  } catch (e) { /* 상세 블록은 예전 문구를 씀 */ }
})();

  });

  /* ===== src/detail_daangn.js ===== */
  add('detail_daangn', function () {
/* 다모아플라워 당근 광고 전용 첫 섹션 (v1.0.7, 2026-12-05, PM 12-05 승인 방향)
 * 하는 일
 *  - 상세 블록(결혼식·근조·개업·행사)이 뜨는 주소에 dg=opening|promotion|exhibition|wedding|funeral 이 같이 있으면,
 *    블록 1번 섹션 머리(윗줄·제목·부제)를 당근용 첫 화면(현장 사진, 연출 표시 없음 — PM 12-05) + '주문 전 Check' 망설임 섹션으로 바꾼다.
 *    1번 섹션의 나머지(카톡 3단계·상품 사진·알림톡 예시)는 그대로(시안: '여기부터 기존 본문' 뒤에 카톡 3단계).
 *    기존 2번 섹션('주문 전 Check / OO, 이것 때문에 망설이셨나요?' 질문 목록)은 당근 망설임 섹션과 겹쳐 뺀다(PM 12-05). 3번 섹션부터는 그대로.
 *  - dg 와 need 짝: opening→opening, promotion·exhibition→event, wedding→wedding, funeral→funeral. 짝이 안 맞거나 모르는 값이면 아무것도 안 함.
 *  - 각 상세 블록이 window.__dmfDg 로 dg 를 읽어 옵션 카드·쿠폰 받기 로그인 복귀·가입완료 '돌아가기' 주소에 dg 도 유지한다.
 * 문구·마크업 정본: 기획 저장소 assets/site_fix/daangn_hero_mock/review/*.html (근조는 손으로 고친 review/funeral.html). 문구 바꾸지 말 것(PM 지정).
 * 사실 기준: plan/손님안내문구_목록.md (F1 가격·F11 사진·F15 층·호실·F28 반입 제한·F29 리본). 새 약속 없음.
 * 이 블록은 상세 블록들보다 먼저 실행되어 window.__dmfDg 만 정의한다(화면을 직접 바꾸지 않음).
 */
(function () {
  'use strict';
  try {
    if (window.__dmfDg) return;
    var NEED_OF = { opening: 'opening', promotion: 'event', exhibition: 'event', wedding: 'wedding', funeral: 'funeral' };
    var PRICE = ['receipt_3d.png', '영수증', '거창하지 않을까?', '<em>3단 69,000원부터</em>예요'];
    var PHOTO = ['camera_with_flash_3d.png', '카메라', '잘 도착했을까?', '<em>놓인 사진</em>을 보내 드려요'];
    var CFG = {
      opening: { lead: '개업 축하화환,', t1: '뻔한 스타벅스 쿠폰 대신,', t2: '당일 기억남는 화환 선물',
        sub: '리본에 보내는 분 이름이 크게 걸리고,<br>오픈 날 찍는 사진에 함께 남아요', alt: '가게 앞에 놓인 축하 3단 화환', title: '개업 화환',
        qa: [PRICE, ['ribbon_3d.png', '리본', '리본엔 뭐라고 쓰지?', '"축 개업"과 보내는 분 이름,<br><em>무료</em>로 넣어 드려요'], PHOTO] },
      promotion: { lead: '승진 축하화환,', t1: '뻔한 스타벅스 쿠폰 대신,', t2: '당일 기억남는 화환 선물',
        sub: '리본에 보내는 분 이름이 크게 걸리고,<br>승진 축하 자리 사진에 함께 남아요', alt: '회사 로비에 놓인 축하 3단 화환', title: '승진 화환',
        qa: [PRICE, ['ribbon_3d.png', '리본', '리본엔 뭐라고 쓰지?', '원하는 문구와 이름, <em>무료</em>로 넣어 드려요'], PHOTO] },
      exhibition: { lead: '전시회 축하화환,', t1: '뻔한 스타벅스 쿠폰 대신,', t2: '당일 기억남는 화환 선물',
        sub: '리본에 보내는 분 이름이 크게 걸리고,<br>전시 첫날 찍는 사진에 함께 남아요', alt: '전시장에 놓인 축하 3단 화환', title: '전시회 화환',
        qa: [PRICE, ['mobile_phone_3d.png', '휴대폰', '전시장에서 받아 줄까?', '화환을 받지 않는 곳이면<br><em>보내기 전에 먼저 연락</em>드려요'], PHOTO] },
      wedding: { lead: '결혼식 축하화환,', t1: '뻔한 카톡 "결혼 축하해~" 대신,', t2: '그날 기억에 남는 화환 선물',
        sub: '리본에 보내는 분 이름이 크게 걸리고,<br>결혼식 날 사진에 함께 남아요', alt: '축하 3단 화환을 배송하는 모습', title: '결혼식 화환',
        qa: [PRICE, ['delivery_truck_3d.png', '트럭', '홀이 여러 개인데?', '<em>예식 홀까지 확인</em>하고 보내 드려요'], PHOTO] },
      funeral: { lead: '근조화환,', t1: '복사해 붙인 "삼가 고인의 명복을" 문자 대신,', t2: '빈소 앞에 마음을 세워 드려요',
        sub: '리본에 보내는 분 이름을 적어,<br>가지 못한 자리에도 조의를 전합니다', alt: '근조 3단 화환을 배송하는 모습', title: '근조화환',
        qa: [['delivery_truck_3d.png', '배송 트럭', '못 가서 미안한데', '보내는 분 이름을 리본에 적어<br><em>빈소 앞에 세워</em> 드려요'],
          ['mobile_phone_3d.png', '휴대폰', '장례식장만 아는데?', '<em>호실까지 확인</em>하고 보내 드려요'],
          ['camera_with_flash_3d.png', '카메라', '잘 놓였을까?', '<em>놓인 사진</em>을 보내 드려요']] }
    };

    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function ok(dg, need) { return typeof dg === 'string' && NEED_OF.hasOwnProperty(dg) && NEED_OF[dg] === need; }

    function sectionsHTML(dg) {
      var c = CFG[dg];
      var base = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.7/';
      var emo = base + 'img/detail_wedding/emoji/';
      var rows = '';
      for (var i = 0; i < c.qa.length; i++) {
        var r = c.qa[i];
        rows += '<div class="dw-get"><img class="dw-emo-m" src="' + emo + r[0] + '" alt="' + r[1] + '"><div><b>' + r[2] + '</b><span>' + r[3] + '</span></div></div>';
      }
      return '' +
        '<section class="dw-sec dw-s1 dw-dg" data-dg="' + dg + '"><p class="dw-lead">' + c.lead + '</p>' +
        '<h2 class="dw-t">' + c.t1 + '<br><span class="dw-box">' + c.t2 + '</span></h2>' +
        '<p class="dw-body">' + c.sub + '</p>' +
        '<div class="dw-hero"><img class="dw-scene" fetchpriority="high" decoding="async" width="1000" height="1000" src="' + base + 'img/daangn/' + dg + '.webp" alt="' + c.alt + '"></div>' +
        '</section>' +
        '<section class="dw-sec dw-s2 dw-gray dw-dg"><span class="dw-label">주문 전 Check</span>' +
        '<h2 class="dw-t">' + c.title + ',<br>이것 때문에 망설이셨나요?</h2>' +
        '<div class="dw-gets">' + rows + '</div>' +
        '</section>';
    }

    window.__dmfDg = {
      /* 이 주소의 dg(블록 need 와 짝이 맞을 때만), 아니면 '' */
      get: function (need) { var dg = getParam('dg'); return ok(dg, need) ? dg : ''; },
      ok: ok,
      /* 상세 블록 HTML 을 box 에 넣되 1번 섹션 머리를 당근용으로 바꿔서 넣는다. 실패하면 false(호출 쪽이 원래대로 넣음).
         template 안에서 바꿔 원래 첫 화면 상품 사진을 먼저 받지 않게 한다. */
      fill: function (box, html, dg) {
        if (!CFG.hasOwnProperty(dg) || !('content' in document.createElement('template'))) return false;
        var tp = document.createElement('template');
        tp.innerHTML = html;
        var wrap = tp.content.querySelector('.dw-wrap');
        var s1 = wrap && wrap.querySelector('.dw-s1');
        if (!s1 || s1.parentNode !== wrap) return false;
        var rm = s1.querySelectorAll(':scope > .dw-lead, :scope > .dw-t, :scope > .dw-body');
        if (rm.length !== 3) return false;
        // PM 12-05: 당근 페이지에서는 기존 2번 섹션('주문 전 Check / OO, 이것 때문에 망설이셨나요?' 질문 목록 섹션 전체)을 뺀다 — 당근 망설임 섹션과 겹침
        var old2 = s1.nextElementSibling;
        if (!old2 || !/(^|\s)dw-s2(\s|$)/.test(old2.className) || !old2.querySelector('.dw-qpanel')) return false;
        for (var i = 0; i < rm.length; i++) s1.removeChild(rm[i]);
        // 남은 1번 섹션(카톡 3단계부터)은 '기존 본문' — 첫 화면 위 여백(.dw-s1)만 빼고 그대로
        s1.className = 'dw-sec dw-s1-rest';
        wrap.removeChild(old2);
        var hi = s1.querySelector('.dw-hero img');
        if (hi) { hi.removeAttribute('fetchpriority'); hi.setAttribute('loading', 'lazy'); }
        var t2 = document.createElement('template');
        t2.innerHTML = sectionsHTML(dg);
        wrap.insertBefore(t2.content, s1);
        box.setAttribute('data-dg', dg);
        box.appendChild(document.importNode(tp.content, true));
        return true;
      }
    };
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/need_ref.js ===== */
  add('need_ref', function () {
/* 다모아플라워 상세 블록 '보여 줄 니즈' 정하기 (v1.0.13, 2026-12-07, PM 12-07)
 * 하는 일 (상품 페이지 /shop/item.php 에서만, 화면은 직접 바꾸지 않고 window.__dmfNeed 만 정의)
 *  1) 처음 들어온 광고 기억: 주소에 이 상품에 맞는 need 가 있으면(축하 C200·C203·C204 = wedding·opening·event, 근조 B200·B203·B205 = funeral)
 *     sessionStorage 'dmf_need_ref' 에 {need, dg, ts} 를 적는다(탭 하나의 방문 동안, 2시간 지나면 안 씀). dg 는 짝이 맞을 때만(__dmfDg).
 *     need 없는 주소·이벤트 페이지(ev_id)·다른 상품은 기억을 만들지 않는다.
 *  2) 주소에 need 가 아예 없을 때 상세 블록이 보여 줄 니즈:
 *     축하 3상품 = 기억한 축하 니즈(wedding·opening·event)가 있으면 그것, 없으면 wedding.
 *     근조 3상품 = funeral(축하 기억은 근조에 쓰지 않음, 반대도 같음).
 *     주소에 need 가 있으면 지금과 같다(맞는 값이면 그 니즈, 안 맞는 값이면 상세 블록 없음).
 *  ※ 기억·기본값은 '화면에 무엇을 보여 줄지'에만 쓴다. 상세 블록은 이때(urlNeed 가 비었을 때) 옵션 카드·쿠폰 복귀 주소에 need·dg 를
 *     붙이지 않고, 가입완료 복귀용 localStorage(dmf_*_return_v1)도 쓰지 않는다. 주소는 바꾸지 않는다. 주문서(신랑측·신부측)는 이 값을 읽지 않는다.
 * 오류가 나면 __dmfNeed 를 만들지 않는다 → 각 블록은 예전처럼 주소의 need 만 본다.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfNeed) return;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    var KEY = 'dmf_need_ref', TTL = 2 * 60 * 60 * 1000;
    var FAM = { C200: 'C', C203: 'C', C204: 'C', B200: 'B', B203: 'B', B205: 'B' };
    var NEEDS = { C: ['wedding', 'opening', 'event'], B: ['funeral'] }; // 첫 값 = 기본값
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function readRef() {
      try {
        var o = JSON.parse(window.sessionStorage.getItem(KEY) || 'null');
        if (!o || typeof o.need !== 'string' || typeof o.ts !== 'number' || Date.now() - o.ts > TTL || Date.now() < o.ts) return null;
        return o;
      } catch (e) { return null; }
    }
    var itId = window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id'), fam = FAM.hasOwnProperty(itId) ? FAM[itId] : '';
    var raw = getParam('need');
    var urlNeed = fam && raw && NEEDS[fam].indexOf(raw) !== -1 ? raw : '';

    // 1) 기억(이 상품에 맞는 need 가 주소에 있을 때만)
    if (urlNeed) {
      var dg = window.__dmfDg ? window.__dmfDg.get(urlNeed) : '';
      try { window.sessionStorage.setItem(KEY, JSON.stringify({ need: urlNeed, dg: dg, ts: Date.now() })); } catch (e) { /* 무시 */ }
    }

    // 2) 보여 줄 니즈
    var eff = '', from = '';
    if (fam) {
      if (raw) { eff = urlNeed; from = urlNeed ? 'url' : ''; }
      else {
        var ref = readRef();
        if (ref && NEEDS[fam].indexOf(ref.need) !== -1) { eff = ref.need; from = 'memory'; }
        else { eff = NEEDS[fam][0]; from = 'default'; }
      }
    }
    window.__dmfNeed = {
      itId: itId,
      urlNeed: urlNeed, // 주소의 need(이 상품에 맞을 때만) — need·dg 를 링크·복귀 주소에 붙일지는 이것만 봄
      need: eff,        // 상세 블록·등급 비교가 보여 줄 니즈('' = 상세 블록 없음)
      from: from        // 'url' | 'memory' | 'default' | ''
    };
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/detail_wedding.js ===== */
  add('detail_wedding', function () {
/* 다모아플라워 결혼식 화환 상세 블록 (v1, 2026-12-04, 디자인 B안 v4 — PM 12-04 승인)
 * 하는 일
 *  1) /shop/item.php 에서 it_id 가 C200·C203·C204 이고 주소에 need=wedding 이 있을 때만,
 *     원래 상품 영역(#sit) 바로 위에 9개 섹션을 넣는다. 그 밖의 페이지·상품에서는 아무것도 하지 않는다.
 *  2) '결혼식 화환 보내기' → 이 상품의 옵션·구매 영역으로 내려가 잠깐 강조(바로구매는 손님이 직접 누름).
 *  3) 세 가지 옵션 카드 → item.php?it_id=X&need=wedding.
 *  4) '쿠폰 받기' → 비회원: 주문 로그인 화면과 같은 카카오 로그인(/bbs/login.php?provider=kakao&url=이 상품).
 *     가입완료 화면에서 '보던 상품으로 돌아가기'가 이 상품이면 need=wedding 을 붙여 이 화면으로 돌아오게 함
 *     (주문 로그인 화면 개선 v5e 의 돌아가기 동작은 그대로, 주소만 보탬). 회원: 쿠폰 쓰는 곳 안내 한 줄.
 *  5) 마감 안내: 한국 시각 기준 저녁 7시까지 남은 시간, 7시가 지나면 다음 날 배송 문구(F3·F4·F5).
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md (F1 가격, F3~F5 마감, F7 결혼식 도착, F9 카톡, F12 리본 문구 확인(10분 수정 약속은 쓰지 않음 — 밤 주문은 수정 확인이 오전 8시라 맞지 않음, 12-04),
 *            F11·F46 사진, F22 쿠폰, F49 배송비).
 * v1.0.3(12-04): 첫 화면 문구 교체(PM), 아이콘 3개 줄 → 카톡 3단계 타임라인, 사진 섹션 '배송 예시' 표기, '10분 안 수정' 표현 삭제.
 *            결혼식 접수 가능 시간 숫자는 넣지 않음(PM 미결).
 *  v1.0.13(PM 12-07): 주소에 need 가 아예 없어도 need_ref.js 가 고른 니즈가 이 블록이면 표시(화면만 — 카드·쿠폰 복귀 주소에 need 안 붙임, 복귀 localStorage 안 씀).
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfWeddingV1) return;
    window.__dmfWeddingV1 = true;

    var RET_KEY = 'dmf_wedding_return_v1'; // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var RET_TTL = 30 * 60 * 1000;
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.0/';
    var IMG = BASE + 'img/detail_wedding/';
    var PRODUCTS = {
      C200: { name: '축하 3단 화환', price: '69,000원' },
      C203: { name: '축하 고급 3단 화환', price: '95,000원' },
      C204: { name: '축하 특대 3단 화환', price: '120,000원' }
    };
    // 배송갤러리 원본(사이트에 이미 있는 사진) + 디자인 v4와 같은 자르기 (원본 630폭 기준, 3:4 칸에 맞춤)
    var GALLERY = [
      { f: '1218140434_0y7MuKim_497c84b1b5831a602c708532ffe1d66f959f3515.jpg', w: '100%', l: '0%', t: '0%' },
      { f: '859465_copy_859475_1218140434_KfaId4xN_ecde649f950db625f2522c33810a36e8cca9ed7b.jpg', w: '134.04%', l: '-12.77%', t: '-17.02%' },
      { f: '859469_copy_859479_1218140434_lS87A6GV_b8da271ed9c5656200d60b0cc9dcc34f85c38cb3.jpg', w: '225%', l: '-119.64%', t: '-67.19%' },
      { f: '859473_copy_859483_1218140434_av7QVy2K_fe50da6c5fb85cda73cfc8d67586a06d27961958.jpg', w: '233.33%', l: '-33.33%', t: '-29.44%' }
    ];

    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function onReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }
    function isMember() { return typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member; }
    function readRet() {
      try {
        var o = JSON.parse(window.localStorage.getItem(RET_KEY) || 'null');
        if (!o || typeof o.ts !== 'number' || Date.now() - o.ts > RET_TTL || !PRODUCTS[o.it]) return null;
        return o;
      } catch (e) { return null; }
    }
    function delRet() { try { window.localStorage.removeItem(RET_KEY); } catch (e) { /* 무시 */ } }

    /* ---------- 가입완료 화면: '보던 상품으로 돌아가기'에 need=wedding 보태기 ---------- */
    if (path.indexOf('/bbs/register_result.php') !== -1) {
      onReady(function () {
        var ret = readRet();
        if (!ret) return;
        var tries = 0;
        var timer = setInterval(function () {
          try {
            tries++;
            var a = document.querySelector('#dmf-reg-card a.dmf-reg-btn');
            if (a) {
              clearInterval(timer);
              if (a.getAttribute('href') === '/shop/item.php?it_id=' + ret.it) {
                a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=wedding' + (window.__dmfDg && window.__dmfDg.ok(ret.dg, 'wedding') ? '&dg=' + ret.dg : '')); // v1.0.7: 당근(dg) 유지
              }
              delRet();
            } else if (tries > 30) clearInterval(timer); // 최대 약 9초
          } catch (e) { clearInterval(timer); }
        }, 300);
      });
      return;
    }

    /* ---------- 상품 페이지(결혼식 화환 3상품 + need=wedding)만 ---------- */
    if (path.indexOf('/shop/item.php') === -1) return;
    var itId = (window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id')); // v1.0.18: 당근 특별가 K 번호(B203K 등)는 원본과 같은 짝
    var KID = function (id) { return window.__dmfK ? window.__dmfK.id(id) : id; }; // K 페이지면 카드·복귀 주소도 K 번호
    var KPR = function (id, t) { return window.__dmfK ? window.__dmfK.price(id, t) : t; }; // K 페이지면 당근 특별가(원래 가격 빗금)
    // v1.0.13(PM 12-07): 주소에 need 가 없으면 need_ref.js(window.__dmfNeed)가 정한 니즈(기억한 광고 니즈 또는 기본값)로 보여 준다 — 화면만.
    //   이때(URL_NEED 거짓) 옵션 카드·쿠폰 복귀 주소에 need·dg 를 붙이지 않고 가입완료 복귀용 localStorage 도 쓰지 않는다(지금과 같은 주소·상태 유지).
    var NR = window.__dmfNeed && window.__dmfNeed.itId === itId ? window.__dmfNeed : null;
    var URL_NEED = NR ? NR.urlNeed === 'wedding' : getParam('need') === 'wedding';
    if (!PRODUCTS[itId] || !(NR ? NR.need === 'wedding' : URL_NEED)) return;
    var DG = URL_NEED && window.__dmfDg ? window.__dmfDg.get('wedding') : ''; // v1.0.7: 당근 광고 첫 섹션(detail_daangn.js), 없으면 ''
    var NQ = URL_NEED ? '&amp;need=wedding' + (DG ? '&amp;dg=' + DG : '') : ''; // 옵션 카드 주소 뒤

    onReady(function () {
      try { build(); } catch (e) { /* 원래 상품 페이지 그대로 */ }
    });

    function deadlineHTML(truck) {
      if (window.__dmfArr && truck) return window.__dmfArr.card(truck); // v1.0.28 B안 카드(arrival.js), 아래는 예비 문구
      var k = new Date(Date.now() + 9 * 60 * 60 * 1000); // 한국 시각(UTC+9)
      var mins = 19 * 60 - (k.getUTCHours() * 60 + k.getUTCMinutes());
      var sub = '<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small>';
      var dow = k.getUTCDay(), weekend = window.__dmfRestDay ? window.__dmfRestDay(k) : (dow === 0 || dow === 6); // F4 평일 / F5 주말·공휴일(v1.0.27 holidays.js)
      if (k.getUTCHours() < 8) { // F21 새벽(자정~아침 8시): '마감까지 18시간' 대신 접수·도착 시각 (PM 12-22)
        return '지금 주문하시면 오늘 아침 8시에 접수되어<br><b>' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 도착' + sub;
      }
      if (mins > 0) {
        var h = Math.floor(mins / 60), m = mins % 60;
        return '오늘 저녁 7시 마감까지 <b>' + (h ? h + '시간 ' : '') + m + '분</b> 남았습니다' + sub;
      }
      return '지금 주문하시면 <b>내일 ' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 배송' + sub;
    }

    function html() {
      var p = PRODUCTS[itId];
      var img = function (f) { return IMG + f; };
      /* 상품 사진 = 사이트 원본 1000px을 WebP(품질 82)로 다시 저장한 것 — 720px JPG보다 선명하고 더 가벼움, 관리자 칸 로더가 미리 받음(v1.0.4) */
      var orig = function (f) { return /^[A-Z]\d+_\d\.jpg$/.test(f) ? IMG + f.replace(/\.jpg$/, '.webp') : img(f); };
      var gal = '';
      for (var i = 0; i < GALLERY.length; i++) {
        var g = GALLERY[i];
        gal += '<div class="dw-gal"><img loading="lazy" decoding="async" alt="축하 3단 화환" src="' +
          (window.g5_url || '') + '/data/file/delivery_gallery/' + g.f + '" style="width:' + g.w + ';left:' + g.l + ';top:' + g.t + '"></div>';
      }
      var card = function (id, main) {
        var q = PRODUCTS[id];
        return '<a class="dw-card' + (main ? ' dw-main' : '') + '" href="/shop/item.php?it_id=' + KID(id) + NQ + '">' +
          '<img loading="lazy" src="' + orig(id + '_1.jpg') + '" alt="' + q.name + '"><div class="dw-nm">' + q.name + '</div><div class="dw-pr">' + KPR(id, q.price) + '</div></a>';
      };
      var cta = function (extra) { return '<a class="dw-cta' + (extra || '') + '" href="#sit_ov" data-dw="buy">결혼식 화환 보내기</a>'; };
      return '' +
'<div class="dw-wrap">' +
/* 1. 첫 화면 */
'<section class="dw-sec dw-s1">' +
  '<p class="dw-lead">결혼식 축하화환,</p>' +
  '<h2 class="dw-t">몇천 원 아끼다 깜깜무소식 대신,<br><span class="dw-box">도착 사진까지 확인</span>하세요</h2>' +
  '<p class="dw-body dw-arr-hero"><b class="dw-arr-big">예식 30분~1시간 전 도착</b><span class="dw-arr-sub">놓인 모습까지 카톡으로 알려 드립니다</span></p>' +
  '<div class="dw-tl" aria-label="카카오톡 안내 순서">' +
    '<p class="dw-tl-cap"><img class="dw-tl-emo" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡">카카오톡으로 알려 드립니다</p>' +
    '<ol><li><i>1</i><b>접수 확인</b><span>접수되면 바로</span></li>' +
    '<li><i>2</i><b>리본 문구 확인</b><span>카톡으로 다시 안내</span></li>' +
    '<li><i>3</i><b>도착 사진</b><span>도착하면 전송</span></li></ol>' +
  '</div>' +
  '<div class="dw-hero"><img fetchpriority="high" decoding="async" width="1000" height="1000" src="' + orig(itId + '_1.jpg') + '" alt="' + p.name + '">' +
    '<svg class="dw-stamp" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="dmf-dw-ring" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs><circle cx="60" cy="60" r="56" fill="rgba(255,255,255,.55)" stroke="currentColor" stroke-width="1.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1"/><text font-size="10.5" fill="currentColor" letter-spacing="2.2"><textPath href="#dmf-dw-ring">DAMOA FLOWER · 결혼식 축하화환 ·</textPath></text><text class="dw-st-b" x="60" y="57" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">다모아</text><text class="dw-st-b" x="60" y="73" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">플라워</text></svg>' +
  '</div>' +
  '<div class="dw-mock">' +
    '<p class="dw-brush">주문하면 <span class="dw-o">바로</span> 와요!</p>' +
    '<div class="dw-kt">' +
      '<div class="dw-kt-status"><span>3:15</span><i></i><span>LTE ▮▮▮</span></div>' +
      '<div class="dw-kt-top"><span class="dw-kt-back">‹</span><b>다모아플라워</b><span class="dw-kt-ic">⌕ ☰</span></div>' +
      '<div class="dw-kt-room">' +
        '<div class="dw-kt-date">2026년 12월 4일 금요일</div>' +
        '<div class="dw-kt-row"><div class="dw-kt-pf">다모아</div><div class="dw-kt-col"><div class="dw-kt-name">다모아플라워</div>' +
          '<div class="dw-kt-msg"><div class="dw-kt-msg-wrap"><div class="dw-kt-band">알림톡 도착</div>' +
            '<div class="dw-kt-body">[다모아플라워] 주문 접수 안내<br><br>김○○님, 주문이 접수되었습니다.<br>좋은 날 함께 축하드립니다.<br><br>배송 준비가 시작되면 내용을 바꾸기 어렵습니다.<br>아래 내용을 지금 한 번 확인해 주세요.<br><br>■ 상품: 축하 고급 3단 화환<br>■ 장소: ○○웨딩홀 3층 그랜드홀<br>■ 배송: 12월 6일(토) 오전 11시<br><span class="dw-kt-hl">■ 리본: 축 결혼 / ○○산업 대표 김○○</span><br><br>장소는 건물 이름·층·홀(호실)까지 꼭 확인해 주세요.<br>잘못 배송되는 일이 가장 많은 부분입니다.<br><br>틀린 곳이 있으면 오후 3시 25분까지 이 채팅방에 바로 적어 주세요. 아래 [채널 메뉴] → [주문수정]을 누르면 수정 양식이 나옵니다.<br>그 뒤에는 배송 준비가 시작되어 변경·취소가 어렵습니다.<br><br>도착하면 놓인 모습을 사진으로 보내 드립니다.</div>' +
          '</div><span class="dw-kt-time">오후 3:15</span></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="dw-kt-menu"><span>☰ 채널 메뉴</span><span class="dw-kt-input">메시지 입력</span></div>' +
    '</div>' +
    '<p class="dw-mockcap">카카오톡 알림톡 · 예시 화면 (주문 접수 안내 문안 그대로)</p>' +
  '</div>' +
'</section>' +
/* 2. 고민 */
'<section class="dw-sec dw-s2">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">결혼식 화환,<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="dw-qpanel">' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/alarm_clock_3d.png') + '" alt="알람시계"><span>오늘 예식인데, 시작 전에 도착할까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/ribbon_3d.png') + '" alt="리본"><span>리본에 회사 이름이 맞게 들어갈까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/mobile_phone_3d.png') + '" alt="휴대폰"><span>주문하고 나서 연락이 안 되면?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><span>회사 비용 처리 증빙은?</span></div>' +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="dw-sec dw-s3">' +
  '<div class="dw-slogan"><p class="dw-body">주문 뒤에도 확인할 수 있게</p><p class="dw-brush">다모아는 <span class="dw-o">이렇게</span> 보냅니다</p></div>' +
  '<div class="dw-vs"><div class="dw-bg"></div>' +
    '<div class="dw-col dw-them"><h4>일반적인<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + orig('C200_2.jpg') + '" alt=""></div>' +
      '<div class="dw-row" data-k="문구">주문서에 입력</div><div class="dw-row" data-k="시간">희망 배송 시간 입력</div><div class="dw-row" data-k="확인">배송 완료</div><div class="dw-row" data-k="증빙">결제</div></div>' +
    '<div class="dw-col dw-us"><h4>다모아<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + orig('C203_2.jpg') + '" alt=""></div>' +
      '<div class="dw-row">리본 문구를<br>카톡으로 다시 확인</div><div class="dw-row">예식 시작<br>30분~1시간 전</div><div class="dw-row">도착하면 사진 전송<span class="dw-tag">사진으로 확인</span></div><div class="dw-row">카드 영수증 /<br>무통장 현금영수증</div></div>' +
  '</div>' +
  '<div class="dw-bars"><h3 class="dw-t">주문부터 도착까지</h3>' +
    '<div class="dw-seg"><div>주문 접수</div><div>문구 확인</div><div>제작·배송</div><div>도착</div></div>' +
    '<div class="dw-lbl"><span>사이트 주문</span><span>카톡으로 확인</span><span>확인 뒤</span><span>예식 30분~<br>1시간 전</span></div>' +
  '</div>' +
'</section>' +
/* 4. 주문서 리본 문구 */
'<section class="dw-sec dw-pad dw-gray dw-s4">' +
  '<span class="dw-label">리본 문구</span>' +
  '<h2 class="dw-t">문구가 고민이라면<br><span class="dw-box">누르면 채워집니다</span></h2>' +
  '<p class="dw-body dw-sub">주문서에서 자주 쓰는 결혼식 문구를 눌러 고르고,<br>보내는 분은 회사·단체 이름으로 적을 수 있습니다</p>' +
  '<div class="dw-formmock"><div class="dw-bar"><i></i></div><div class="dw-fm"><div class="dw-fm-box">' +
    '<div class="dw-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="dw-fm-item"><img loading="lazy" src="' + orig('C203_1.jpg') + '" alt=""><div><p><i></i>리본 메세지</p></div></div>' +
    '<div class="dw-fm-lab">오른쪽 리본 (축하 문구)</div><div class="dw-fm-in dw-filled">결혼을 축하드립니다</div>' +
    '<div class="dw-fm-ct">자주 쓰는 문구 (누르면 채워집니다)</div>' +
    '<div class="dw-fm-chips"><span class="dw-on">결혼을 축하드립니다</span><span>祝 結婚</span><span>祝 華婚</span><span>祝 開業</span><span>祝 發展</span><span>祝 昇進</span></div>' +
    '<div class="dw-fm-lab">왼쪽 리본 (보내는 분)</div><div class="dw-fm-in">○○주식회사 임직원 일동</div>' +
  '</div></div></div>' +
  '<p class="dw-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="dw-ex"><div><b>오른쪽</b>결혼을 축하드립니다 · 祝 結婚 · 祝 華婚</div><div><b>왼쪽</b>○○주식회사 임직원 일동 · ○○산업 대표 김○○</div></div>' +
  '<p class="dw-body" style="margin-top:12px">리본 글씨는 무료로 인쇄하고, 한자도 넣을 수 있습니다</p>' +
  cta() +
'</section>' +
/* 5. 사진 */
'<section class="dw-sec dw-pad dw-s5">' +
  '<h2 class="dw-t">배송 완료되면<br><span class="dw-box">이런 사진을 보내 드립니다</span></h2>' +
  '<p class="dw-ex-note">사진은 배송 예시입니다</p>' +
  '<p class="dw-body dw-sub">도착하면 배송완료 알림톡으로<br>놓인 모습 사진을 보내 드립니다</p>' +
  '<div class="dw-t3"><div class="dw-kt-band">알림톡 도착</div>' +
    '<div class="dw-kt-body">[다모아플라워] 배송 완료 안내<br><br>김○○님, ○○웨딩홀에 축하화환이 도착했습니다.<br>놓인 모습은 아래 [배송사진] 버튼으로 보실 수 있습니다.</div>' +
    '<div class="dw-kt-btns"><span>채널 추가</span><span>배송사진</span></div></div>' +
  '<p class="dw-mockcap">배송완료 알림톡 일부 · 예시 화면</p>' +
  '<div class="dw-grid4">' + gal + '</div>' +
'</section>' +
/* 6. 혜택 */
'<section class="dw-sec dw-pad dw-gray dw-s6">' +
  '<h2 class="dw-t">주문하시면<br><span class="dw-box">챙겨 드리는 혜택</span></h2>' +
  '<div class="dw-gets">' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/delivery_truck_3d.png') + '" alt="트럭"><div><b>배송비 <em>무료</em></b><span>일부 도서산간 지역만 추가 배송비가 있습니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡"><div><b>리본 문구 확인 카톡</b><span>접수하면 리본 문구를 카톡으로 다시 보여 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/camera_with_flash_3d.png') + '" alt="카메라"><div><b>배송완료 사진</b><span>도착하면 놓인 모습을 사진으로 보내 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><div><b>증빙</b><span>카드 결제는 카드 영수증, 무통장 입금은 현금영수증 발행</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><div><b>카카오 가입 <em>5,000원</em> 쿠폰</b><span>최소 주문금액 없음 · 가입 후 30일</span></div></div>' +
  '</div>' +
'</section>' +
/* 7. 옵션 + 쿠폰 + 마감 */
'<section class="dw-sec dw-pad dw-s7">' +
  '<h3 class="dw-t">결혼식 화환 <span class="dw-box">세 가지 옵션</span></h3>' +
  '<div class="dw-cards">' + card('C200') + card('C203', true) + card('C204') + '</div>' +
  '<div class="dw-ticket"><div class="dw-tk-main"><span class="dw-tk-cap">신규 회원 쿠폰</span><b class="dw-tk-amt">5,000<small>원</small></b><span class="dw-tk-note">카카오 가입 즉시 지급 · 최소 주문금액 없음 · 30일</span></div>' +
    '<a class="dw-tk-stub" href="#" data-dw="coupon"><img class="dw-tk-emo" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><span>쿠폰<br>받기</span></a></div>' +
  '<p class="dw-cp-msg" data-dw="cpmsg" role="status" hidden></p>' +
  '<p class="dw-deadline' + (window.__dmfArr ? ' dw-arr' : '') + '" data-dw="deadline">' + deadlineHTML(img('emoji/delivery_truck_3d.png')) + '</p>' +
  cta(' dw-cta-s') +
'</section>' +
/* 8. 주문 전 Check */
'<section class="dw-sec dw-pad dw-s8">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">결혼식 화환,<br>알고 주문하세요!</h2>' +
  '<div class="dw-faq">' +
    '<div class="dw-fq"><h4><i>Q</i>웨딩홀에 3단 화환이 들어가나요? 배송비는요?</h4><p>일부 예식장은 3단 화환을 받지 않습니다. 해당되면 발주 전에 연락드려 쌀화환 등으로 바꿀지 여쭙니다. 기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>리본에는 어떻게 적나요?</h4><p>오른쪽 리본에 축하 문구(예: 결혼을 축하드립니다), 왼쪽 리본에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 무료로 인쇄하고 한자도 됩니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>주문한 뒤에는 어디로 연락하나요?</h4><p>주문하시면 접수 안내가 카카오톡 채팅방으로 갑니다. 그 방에 바로 적어 주시면 됩니다. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a></p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>결제와 증빙은 어떻게 하나요?</h4><p>신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 제작합니다. 카드 결제는 카드 영수증, 무통장 입금은 현금영수증을 발행해 드립니다.</p></div>' +
  '</div>' +
'</section>' +
/* 9. 마지막 */
'<section class="dw-sec dw-pad dw-gray dw-final dw-s9">' +
  '<p class="dw-brush">저녁 7시 전에 <span class="dw-o">주문하세요</span></p>' +
  '<p class="dw-body">7시 전 접수는 오늘 배송합니다.<br>문구가 고민되면 카톡으로 물어보세요.</p>' +
  cta() +
'</section>' +
'</div>';
    }

    function goBuy(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      var target = document.getElementById('sit_ov') || document.getElementById('sit_ov_btn') || document.getElementById('sit');
      if (!target) return;
      var off = 12;
      var hd = document.querySelector('#header_compact, .site_header_bar');
      try {
        var pos = hd ? window.getComputedStyle(hd).position : '';
        if (pos === 'fixed' || pos === 'sticky') off += hd.offsetHeight;
      } catch (e) { /* 무시 */ }
      var y = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      var hl = [document.getElementById('sit_sel_option'), document.getElementById('sit_ov_btn')];
      for (var i = 0; i < hl.length; i++) {
        (function (n) {
          if (!n) return;
          n.className = n.className.replace(/\s*dmf-wed-focus/g, '');
          void n.offsetWidth; // 다시 누르면 강조를 다시 보여 주기 위함
          n.className += ' dmf-wed-focus';
          setTimeout(function () { n.className = n.className.replace(/\s*dmf-wed-focus/g, ''); }, 2600);
        })(hl[i]);
      }
    }

    function onCoupon(ev, msg) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (isMember()) {
        msg.textContent = '로그인되어 있습니다. 신규 회원 쿠폰은 주문서(결제 화면)의 \'쿠폰적용\'에서 쓰실 수 있습니다.';
        msg.hidden = false;
        return;
      }
      if (URL_NEED) { try { window.localStorage.setItem(RET_KEY, JSON.stringify({ it: itId, ts: Date.now(), dg: DG })); } catch (e) { /* 무시 */ } }
      var back = '/shop/item.php?it_id=' + KID(itId) + (URL_NEED ? '&need=wedding' + (DG ? '&dg=' + DG : '') : '');
      // 주문 로그인 화면(v5e)의 카카오 버튼과 같은 주소 형식: /bbs/login.php?provider=kakao&url=...
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-dw-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-wedding')) return;
      var anchor = document.getElementById('sit');
      if (!anchor || !anchor.parentNode) return;
      if (isMember()) delRet();

      // 붓글씨 글꼴은 이 블록을 띄울 때만 불러옴(Gmarket Sans 는 CSS @font-face, 쓰일 때만 내려받음)
      if (!document.getElementById('dmf-wed-font')) {
        var lk = document.createElement('link');
        lk.id = 'dmf-wed-font';
        lk.rel = 'stylesheet';
        lk.href = 'https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&display=swap';
        (document.head || document.documentElement).appendChild(lk);
      }

      var box = document.createElement('div');
      box.id = 'dmf-wedding';
      box.className = 'dmfw';
      box.setAttribute('data-it', itId);
      if (!(DG && window.__dmfDg.fill(box, html(), DG))) box.innerHTML = html();

      var gi = box.querySelectorAll('.dw-gal img');
      for (var i = 0; i < gi.length; i++) {
        gi[i].onerror = function () { var t = this.parentNode; if (t) t.style.display = 'none'; };
      }
      var buys = box.querySelectorAll('[data-dw="buy"]');
      for (var b = 0; b < buys.length; b++) buys[b].addEventListener('click', goBuy);
      var msg = box.querySelector('[data-dw="cpmsg"]');
      var cp = box.querySelector('[data-dw="coupon"]');
      if (cp && msg) cp.addEventListener('click', function (ev) { onCoupon(ev, msg); });

      anchor.parentNode.insertBefore(box, anchor);

      var dl = box.querySelector('[data-dw="deadline"]');
      if (dl) {
        var dlLast = '';
        var t = setInterval(function () {
          if (!document.body.contains(dl)) { clearInterval(t); return; }
          var tr = dl.querySelector('img'), h = deadlineHTML(tr ? tr.getAttribute('src') : '');
          if (h !== dlLast) dl.innerHTML = dlLast = h;
        }, 30000);
      }
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/detail_funeral.js ===== */
  add('detail_funeral', function () {
/* 다모아플라워 근조화환 상세 블록 (v1.0.3, 2026-12-04)
 * 디자인 = 결혼식 블록(detail_wedding.js)과 1:1 같은 구조·같은 class(dw-), 색만 B안 남색·회청(PM 12-04: "디자인은 유지하고 색만 바꾼다").
 *   레이아웃 CSS 는 detail_base.css 공통, 색은 detail_funeral.css 토큰.
 * 하는 일
 *  1) /shop/item.php 에서 it_id 가 B200·B203·B205 이고 주소에 need=funeral 이 있을 때만 #sit 위에 9개 섹션.
 *     B204(근조 고급 3단 화환 흰 국화)는 세 가지 옵션에 없는 상품이라 띄우지 않는다.
 *  2) '근조화환 보내기' → 이 상품의 옵션·구매 영역으로 내려가 잠깐 강조.
 *  3) 세 가지 옵션 카드 → item.php?it_id=X&need=funeral.
 *  4) '쿠폰 받기' → 비회원: /bbs/login.php?provider=kakao&url=이 상품(need=funeral 유지), 가입완료 '돌아가기'에도 need 보탬. 회원: 안내 한 줄.
 *  5) 마감 안내: 한국 시각 저녁 7시까지 남은 시간 / 지나면 다음 날 배송 문구(F3·F4·F5).
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md 1장 (F1 가격, F3~F6 마감·접수 후 3시간 내, F9 카톡, F11·F46 사진, F12 리본 확인,
 *            F15 호실, F22 쿠폰, F28 반입 제한, F29 리본, F38 호실 모를 때(S16), F42 증빙, F49 배송비).
 *            '10분 수정' 약속·참고매장 주문 통계 숫자는 쓰지 않는다(PM 12-04). 축하성 이모지(리본·알람시계) 대신 시계·카톡.
 * 배송 사진은 사이트 배송갤러리 원본 주소(저장소에 넣지 않음), 보내는 분 이름·고인 사진 안내 화면은 흐림 판(PM 유지 12-04).
 *  v1.0.13(PM 12-07): 주소에 need 가 아예 없어도 need_ref.js 가 고른 니즈가 이 블록이면 표시(화면만 — 카드·쿠폰 복귀 주소에 need 안 붙임, 복귀 localStorage 안 씀).
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfFuneralV1) return;
    window.__dmfFuneralV1 = true;

    var RET_KEY = 'dmf_funeral_return_v1'; // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var RET_TTL = 30 * 60 * 1000;
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.0/';
    var IMG = BASE + 'img/detail_funeral/';
    var EMO = BASE + 'img/detail_wedding/emoji/'; // 결혼식과 같은 Fluent 3D 이모지(MIT). 시계만 img/detail_funeral/emoji/
    var PRODUCTS = {
      B200: { name: '근조 3단 화환', price: '69,000원' },
      B203: { name: '근조 고급 3단 화환', price: '95,000원' },
      B205: { name: '근조 특대 3단 화환', price: '120,000원' }
    };
    // 배송갤러리 근조 사진(사이트 원본, 630폭). 먼 사진 4장을 3:4 칸에 맞추고, 보내는 분 이름이 적힌 왼쪽 리본·
    // 고인 사진이 나오는 안내 화면은 흐림 처리(b: 칸 기준 % 다각형). 사진 파일은 바꾸지 않음.
    var R = function (l, t, r, btm) { return l + '% ' + t + '%,' + r + '% ' + t + '%,' + r + '% ' + btm + '%,' + l + '% ' + btm + '%'; };
    var GALLERY = [
      { f: 'renewal_default_v1_flower441_060_4974ac534a2e.jpg', w: '100%', l: '0%', t: '-23.81%',
        b: ['35% 26%,44% 26%,37% 72%,27% 72%', R(69, 27, 80, 38), R(79, 27, 100, 61)] },
      { f: 'renewal_default_v1_flower441_009_e123ac8cfce5.jpg', w: '100%', l: '0%', t: '0%',
        b: ['38% 40%,47% 40%,37% 93%,27% 93%'] },
      { f: 'renewal_default_v1_flower441_045_ca1d9b18bb75.jpg', w: '100%', l: '0%', t: '0%',
        b: ['35% 32%,45% 32%,36% 85%,26% 85%', R(89, 20, 100, 33), R(15, 43, 32, 50), R(0, 24, 11, 52)] },
      { f: 'renewal_default_v1_flower441_096_2984a50422a3.jpg', w: '100%', l: '0%', t: '0%',
        b: ['40% 21%,50% 21%,35% 61%,25% 61%', R(8, 28, 28, 38), R(95, 25, 100, 50)] }
    ];

    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function onReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }
    function isMember() { return typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member; }
    function readRet() {
      try {
        var o = JSON.parse(window.localStorage.getItem(RET_KEY) || 'null');
        if (!o || typeof o.ts !== 'number' || Date.now() - o.ts > RET_TTL || !PRODUCTS[o.it]) return null;
        return o;
      } catch (e) { return null; }
    }
    function delRet() { try { window.localStorage.removeItem(RET_KEY); } catch (e) { /* 무시 */ } }

    /* ---------- 가입완료 화면: '보던 상품으로 돌아가기'에 need=funeral 보태기 ---------- */
    if (path.indexOf('/bbs/register_result.php') !== -1) {
      onReady(function () {
        var ret = readRet();
        if (!ret) return;
        var tries = 0;
        var timer = setInterval(function () {
          try {
            tries++;
            var a = document.querySelector('#dmf-reg-card a.dmf-reg-btn');
            if (a) {
              clearInterval(timer);
              if (a.getAttribute('href') === '/shop/item.php?it_id=' + ret.it) {
                a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=funeral' + (window.__dmfDg && window.__dmfDg.ok(ret.dg, 'funeral') ? '&dg=' + ret.dg : '')); // v1.0.7: 당근(dg) 유지
              }
              delRet();
            } else if (tries > 30) clearInterval(timer); // 최대 약 9초
          } catch (e) { clearInterval(timer); }
        }, 300);
      });
      return;
    }

    /* ---------- 상품 페이지(근조화환 3상품 + need=funeral)만 ---------- */
    if (path.indexOf('/shop/item.php') === -1) return;
    var itId = (window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id')); // v1.0.18: 당근 특별가 K 번호(B203K 등)는 원본과 같은 짝
    var KID = function (id) { return window.__dmfK ? window.__dmfK.id(id) : id; }; // K 페이지면 카드·복귀 주소도 K 번호
    var KPR = function (id, t) { return window.__dmfK ? window.__dmfK.price(id, t) : t; }; // K 페이지면 당근 특별가(원래 가격 빗금)
    // v1.0.13(PM 12-07): 주소에 need 가 없으면 need_ref.js(window.__dmfNeed)가 정한 니즈(기억한 광고 니즈 또는 기본값)로 보여 준다 — 화면만.
    //   이때(URL_NEED 거짓) 옵션 카드·쿠폰 복귀 주소에 need·dg 를 붙이지 않고 가입완료 복귀용 localStorage 도 쓰지 않는다(지금과 같은 주소·상태 유지).
    var NR = window.__dmfNeed && window.__dmfNeed.itId === itId ? window.__dmfNeed : null;
    var URL_NEED = NR ? NR.urlNeed === 'funeral' : getParam('need') === 'funeral';
    if (!PRODUCTS[itId] || !(NR ? NR.need === 'funeral' : URL_NEED)) return;
    var DG = URL_NEED && window.__dmfDg ? window.__dmfDg.get('funeral') : ''; // v1.0.7: 당근 광고 첫 섹션(detail_daangn.js), 없으면 ''
    var NQ = URL_NEED ? '&amp;need=funeral' + (DG ? '&amp;dg=' + DG : '') : ''; // 옵션 카드 주소 뒤

    onReady(function () {
      try { build(); } catch (e) { /* 원래 상품 페이지 그대로 */ }
    });

    function deadlineHTML(truck) {
      if (window.__dmfArr && truck) return window.__dmfArr.card(truck); // v1.0.28 B안 카드(arrival.js), 아래는 예비 문구
      var k = new Date(Date.now() + 9 * 60 * 60 * 1000); // 한국 시각(UTC+9)
      var mins = 19 * 60 - (k.getUTCHours() * 60 + k.getUTCMinutes());
      var sub = '<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small>';
      var dow = k.getUTCDay(), weekend = window.__dmfRestDay ? window.__dmfRestDay(k) : (dow === 0 || dow === 6); // F4 평일 / F5 주말·공휴일(v1.0.27 holidays.js)
      if (k.getUTCHours() < 8) { // F21 새벽(자정~아침 8시): '마감까지 18시간' 대신 접수·도착 시각 (PM 12-22)
        return '지금 주문하시면 오늘 아침 8시에 접수되어<br><b>' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 도착' + sub;
      }
      if (mins > 0) {
        var h = Math.floor(mins / 60), m = mins % 60;
        return '오늘 저녁 7시 마감까지 <b>' + (h ? h + '시간 ' : '') + m + '분</b> 남았습니다' + sub;
      }
      return '지금 주문하시면 <b>내일 ' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 배송' + sub;
    }

    function html() {
      var p = PRODUCTS[itId];
      var img = function (f) { return (f.indexOf('emoji/') === 0 && f !== 'emoji/mantelpiece_clock_3d.png' ? EMO + f.slice(6) : IMG + f); };
      /* 상품 사진 = 사이트 원본 1000px을 WebP(품질 82)로 다시 저장한 것 — 720px JPG보다 선명하고 더 가벼움, 관리자 칸 로더가 미리 받음(v1.0.4) */
      var orig = function (f) { return /^[A-Z]\d+_\d\.jpg$/.test(f) ? IMG + f.replace(/\.jpg$/, '.webp') : img(f); };
      var gal = '';
      for (var i = 0; i < GALLERY.length; i++) {
        var g = GALLERY[i];
        gal += '<div class="dw-gal"><img loading="lazy" decoding="async" alt="근조 3단 화환" src="' +
          (window.g5_url || '') + '/data/file/delivery_gallery/' + g.f + '" style="width:' + g.w + ';left:' + g.l + ';top:' + g.t + '">';
        for (var j = 0; j < (g.b || []).length; j++) gal += '<i class="dw-blur" style="-webkit-clip-path:polygon(' + g.b[j] + ');clip-path:polygon(' + g.b[j] + ')"></i>';
        gal += '</div>';
      }
      var card = function (id, main) {
        var q = PRODUCTS[id];
        return '<a class="dw-card' + (main ? ' dw-main' : '') + '" href="/shop/item.php?it_id=' + KID(id) + NQ + '">' +
          (main ? '<span class="dw-pick">추천</span>' : '') + '<img loading="lazy" src="' + orig(id + '_1.jpg') + '" alt="' + q.name + '"><div class="dw-nm">' + q.name + '</div><div class="dw-pr">' + KPR(id, q.price) + '</div></a>';
      };
      var cta = function (extra) { return '<a class="dw-cta' + (extra || '') + '" href="#sit_ov" data-dw="buy">근조화환 보내기</a>'; };
      return '' +
'<div class="dw-wrap">' +
/* 1. 첫 화면 */
'<section class="dw-sec dw-s1">' +
  '<p class="dw-lead">근조화환,</p>' +
  '<h2 class="dw-t">몇천 원 아끼다 깜깜무소식 대신,<br><span class="dw-box">도착 사진까지 확인</span>하세요</h2>' +
  (window.__dmfArr ? window.__dmfArr.hero() : '<p class="dw-body">저녁 7시까지 접수하시면 오늘,<br><b>접수 후 3시간 내</b> 빈소 호실로</p>') +
  '<div class="dw-tl" aria-label="카카오톡 안내 순서">' +
    '<p class="dw-tl-cap"><img class="dw-tl-emo dw-brand" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡">카카오톡으로 알려 드립니다</p>' +
    '<ol><li><i>1</i><b>접수 확인</b><span>접수되면 바로</span></li>' +
    '<li><i>2</i><b>리본 문구 확인</b><span>카톡으로 다시 안내</span></li>' +
    '<li><i>3</i><b>도착 사진</b><span>도착하면 전송</span></li></ol>' +
  '</div>' +
  '<div class="dw-hero"><img fetchpriority="high" decoding="async" width="1000" height="1000" src="' + orig(itId + '_1.jpg') + '" alt="' + p.name + '">' +
    '<svg class="dw-stamp" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="dmf-df-ring" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs><circle cx="60" cy="60" r="56" fill="rgba(255,255,255,.55)" stroke="currentColor" stroke-width="1.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1"/><text font-size="10.5" fill="currentColor" letter-spacing="2.2"><textPath href="#dmf-df-ring">DAMOA FLOWER · 근조화환 · 다모아 ·</textPath></text><text class="dw-st-b" x="60" y="57" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">다모아</text><text class="dw-st-b" x="60" y="73" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">플라워</text></svg>' +
  '</div>' +
  '<div class="dw-mock">' +
    '<p class="dw-brush">오늘 <span class="dw-o">빈소로</span> 보내 드립니다</p>' +
    '<div class="dw-kt">' +
      '<div class="dw-kt-status"><span>1:15</span><i></i><span>LTE ▮▮▮</span></div>' +
      '<div class="dw-kt-top"><span class="dw-kt-back">‹</span><b>다모아플라워</b><span class="dw-kt-ic">⌕ ☰</span></div>' +
      '<div class="dw-kt-room">' +
        '<div class="dw-kt-date">2026년 12월 4일 금요일</div>' +
        '<div class="dw-kt-row"><div class="dw-kt-pf">다모아</div><div class="dw-kt-col"><div class="dw-kt-name">다모아플라워</div>' +
          '<div class="dw-kt-msg"><div class="dw-kt-msg-wrap"><div class="dw-kt-band">알림톡 도착</div>' +
            '<div class="dw-kt-body">[다모아플라워] 주문 접수 안내<br><br>김○○님, 주문이 접수되었습니다.<br>삼가 고인의 명복을 빕니다.<br><br>배송 준비가 시작되면 내용을 바꾸기 어렵습니다.<br>아래 내용을 지금 한 번 확인해 주세요.<br><br>■ 상품: 근조 고급 3단 화환<br>■ 장소: ○○장례식장 2층 3호실<br>■ 배송: 12월 4일(금) 접수 후 바로<br><span class="dw-kt-hl">■ 리본: 삼가 고인의 명복을 빕니다 / ○○산업 임직원 일동</span><br><br>장소는 빈소 번호·호실(층)까지 꼭 확인해 주세요.<br>잘못 배송되는 일이 가장 많은 부분입니다.<br><br>틀린 곳이 있으면 오후 1시 25분까지 이 채팅방에 바로 적어 주세요. 아래 [채널 메뉴] → [주문수정]을 누르면 수정 양식이 나옵니다.<br>그 뒤에는 배송 준비가 시작되어 변경·취소가 어렵습니다.<br><br>도착하면 놓인 모습을 사진으로 보내 드립니다.</div>' +
          '</div><span class="dw-kt-time">오후 1:15</span></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="dw-kt-menu"><span>☰ 채널 메뉴</span><span class="dw-kt-input">메시지 입력</span></div>' +
    '</div>' +
    '<p class="dw-mockcap">카카오톡 알림톡 · 예시 화면 (주문 접수 안내 문안 그대로)</p>' +
  '</div>' +
'</section>' +
/* 2. 고민 */
'<section class="dw-sec dw-s2">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">근조화환,<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="dw-qpanel">' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/mantelpiece_clock_3d.png') + '" alt="시계"><span>늦게 본 부고, 오늘 안에 빈소에 도착할까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo dw-brand" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡"><span>리본에 보내는 분 이름이 맞게 들어갈까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/mobile_phone_3d.png') + '" alt="휴대폰"><span>빈소 호실을 모르는데 주문해도 될까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><span>회사 비용 처리 증빙은?</span></div>' +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="dw-sec dw-s3">' +
  '<div class="dw-slogan"><p class="dw-body">주문 뒤에도 확인할 수 있게</p><p class="dw-brush">다모아는 <span class="dw-o">이렇게</span> 보냅니다</p></div>' +
  '<div class="dw-vs"><div class="dw-bg"></div>' +
    '<div class="dw-col dw-them"><h4>일반적인<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + orig('B200_1.jpg') + '" alt=""></div>' +
      '<div class="dw-row" data-k="문구">주문서에 입력</div><div class="dw-row" data-k="시간">희망 배송 시간 입력</div><div class="dw-row" data-k="확인">배송 완료</div><div class="dw-row" data-k="증빙">결제</div></div>' +
    '<div class="dw-col dw-us"><h4>다모아<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + orig('B203_1.jpg') + '" alt=""></div>' +
      '<div class="dw-row">리본 문구를<br>카톡으로 다시 확인</div><div class="dw-row">접수 후 3시간 내<br>빈소 호실로</div><div class="dw-row">도착하면 사진 전송<span class="dw-tag">사진으로 확인</span></div><div class="dw-row">카드 영수증 /<br>무통장 현금영수증</div></div>' +
  '</div>' +
  '<div class="dw-bars"><h3 class="dw-t">주문부터 도착까지</h3>' +
    '<div class="dw-seg"><div>주문 접수</div><div>문구 확인</div><div>제작·배송</div><div>도착</div></div>' +
    '<div class="dw-lbl"><span>사이트 주문</span><span>카톡으로 확인</span><span>확인 뒤</span><span>접수 후<br>3시간 내</span></div>' +
  '</div>' +
'</section>' +
/* 4. 주문서 리본 문구 */
'<section class="dw-sec dw-pad dw-gray dw-s4">' +
  '<span class="dw-label">리본 문구</span>' +
  '<h2 class="dw-t">문구가 고민이라면<br><span class="dw-box">누르면 채워집니다</span></h2>' +
  '<p class="dw-body dw-sub">주문서에서 자주 쓰는 근조 문구를 눌러 고르고,<br>보내는 분은 회사·단체 이름으로 적을 수 있습니다</p>' +
  '<div class="dw-formmock"><div class="dw-bar"><i></i></div><div class="dw-fm"><div class="dw-fm-box">' +
    '<div class="dw-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="dw-fm-item"><img loading="lazy" src="' + orig('B203_1.jpg') + '" alt=""><div><p><i></i>리본 메세지</p></div></div>' +
    '<div class="dw-fm-lab">오른쪽 리본 (조의 문구)</div><div class="dw-fm-in dw-filled">삼가 고인의 명복을 빕니다</div>' +
    '<div class="dw-fm-ct">자주 쓰는 문구 (누르면 채워집니다)</div>' +
    '<div class="dw-fm-chips"><span class="dw-on">삼가 고인의 명복을 빕니다</span><span>삼가 故人의 冥福을 빕니다</span><span>깊은 애도를 표합니다</span><span>삼가 조의를 표합니다</span><span>謹弔</span></div>' +
    '<div class="dw-fm-lab">왼쪽 리본 (보내는 분)</div><div class="dw-fm-in">○○주식회사 임직원 일동</div>' +
  '</div></div></div>' +
  '<p class="dw-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="dw-ex"><div><b>오른쪽</b>삼가 고인의 명복을 빕니다 · 謹弔</div><div><b>왼쪽</b>○○주식회사 임직원 일동 · ○○산업 대표 김○○</div></div>' +
  '<p class="dw-body" style="margin-top:12px">리본 글씨는 무료로 인쇄하고, 한자도 넣을 수 있습니다</p>' +
  cta() +
'</section>' +
/* 5. 사진 */
'<section class="dw-sec dw-pad dw-s5">' +
  '<h2 class="dw-t">배송 완료되면<br><span class="dw-box">이런 사진을 보내 드립니다</span></h2>' +
  '<p class="dw-ex-note">사진은 배송 예시입니다</p>' +
  '<p class="dw-body dw-sub">도착하면 배송완료 알림톡으로<br>놓인 모습 사진을 보내 드립니다</p>' +
  '<div class="dw-t3"><div class="dw-kt-band">알림톡 도착</div>' +
    '<div class="dw-kt-body">[다모아플라워] 배송 완료 안내<br><br>김○○님, ○○장례식장 2층 3호실에 화환이 도착했습니다.<br>놓인 모습은 아래 [배송사진] 버튼으로 보실 수 있습니다.<br>마음을 잘 전해 드렸기를 바랍니다.</div>' +
    '<div class="dw-kt-btns"><span>채널 추가</span><span>배송사진</span></div></div>' +
  '<p class="dw-mockcap">배송완료 알림톡 일부 · 예시 화면</p>' +
  '<div class="dw-grid4">' + gal + '</div>' +
'</section>' +
/* 6. 혜택 */
'<section class="dw-sec dw-pad dw-gray dw-s6">' +
  '<h2 class="dw-t">주문하시면<br><span class="dw-box">챙겨 드리는 것</span></h2>' +
  '<div class="dw-gets">' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/delivery_truck_3d.png') + '" alt="트럭"><div><b>배송비 <em>무료</em></b><span>일부 도서산간 지역만 추가 배송비가 있습니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m dw-brand" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡"><div><b>리본 문구 확인 카톡</b><span>접수하면 리본 문구를 카톡으로 다시 보여 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/camera_with_flash_3d.png') + '" alt="카메라"><div><b>배송완료 사진</b><span>도착하면 놓인 모습을 사진으로 보내 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><div><b>증빙</b><span>카드 결제는 카드 영수증, 무통장 입금은 현금영수증 발행</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><div><b>카카오 가입 <em>5,000원</em> 쿠폰</b><span>최소 주문금액 없음 · 가입 후 30일</span></div></div>' +
  '</div>' +
'</section>' +
/* 7. 옵션 + 쿠폰 + 마감 */
'<section class="dw-sec dw-pad dw-s7">' +
  '<h3 class="dw-t">근조화환 <span class="dw-box">세 가지 옵션</span></h3>' +
  '<div class="dw-cards">' + card('B200') + card('B203', true) + card('B205') + '</div>' +
  '<div class="dw-ticket"><div class="dw-tk-main"><span class="dw-tk-cap">신규 회원 쿠폰</span><b class="dw-tk-amt">5,000<small>원</small></b><span class="dw-tk-note">카카오 가입 즉시 지급 · 최소 주문금액 없음 · 30일</span></div>' +
    '<a class="dw-tk-stub" href="#" data-dw="coupon"><img class="dw-tk-emo" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><span>쿠폰<br>받기</span></a></div>' +
  '<p class="dw-cp-msg" data-dw="cpmsg" role="status" hidden></p>' +
  '<p class="dw-deadline' + (window.__dmfArr ? ' dw-arr' : '') + '" data-dw="deadline">' + deadlineHTML(img('emoji/delivery_truck_3d.png')) + '</p>' +
  cta(' dw-cta-s') +
'</section>' +
/* 8. 주문 전 Check */
'<section class="dw-sec dw-pad dw-s8">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">근조화환,<br>알고 주문하세요</h2>' +
  '<div class="dw-faq">' +
    '<div class="dw-fq"><h4><i>Q</i>오늘 안에 도착하나요?</h4><p>저녁 7시까지 접수하시면 접수 후 3시간 내 빈소로 보내 드립니다. 휴일과 일부 외곽 지역은 더 걸릴 수 있습니다. 저녁 7시 이후 접수는 다음 날 오전 중(주말·공휴일은 오후 1시 전후) 배송합니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>받는 곳은 어떻게 적나요? 호실을 몰라요</h4><p>장례식장 이름과 빈소 호실(층), 고인·상주 이름을 적어 주세요. 호실을 모르시면 전화로 함께 확인합니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>장례식장에 3단 화환이 들어가나요? 배송비는요?</h4><p>일부 장례식장은 3단 화환을 받지 않습니다. 해당되면 발주 전에 연락드려 쌀화환 등으로 바꿀지 여쭙니다. 기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>리본에는 어떻게 적나요?</h4><p>오른쪽 리본에 조의 문구(예: 삼가 고인의 명복을 빕니다), 왼쪽 리본에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 무료로 인쇄하고 한자도 됩니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>주문한 뒤에는 어디로 연락하나요?</h4><p>주문하시면 접수 안내가 카카오톡 채팅방으로 갑니다. 그 방에 바로 적어 주시면 됩니다. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a></p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>결제와 증빙은 어떻게 하나요?</h4><p>신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 제작합니다. 카드 결제는 카드 영수증, 무통장 입금은 현금영수증을 발행해 드립니다.</p></div>' +
  '</div>' +
'</section>' +
/* 9. 마지막 */
'<section class="dw-sec dw-pad dw-gray dw-final dw-s9">' +
  '<p class="dw-brush">저녁 7시 전에 <span class="dw-o">주문하세요</span></p>' +
  '<p class="dw-body">7시 전 접수는 오늘, 접수 후 3시간 내 빈소로 보내 드립니다.<br>문구가 고민되면 카톡으로 물어보세요.</p>' +
  cta() +
'</section>' +
'</div>';
    }

    function goBuy(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      var target = document.getElementById('sit_ov') || document.getElementById('sit_ov_btn') || document.getElementById('sit');
      if (!target) return;
      var off = 12;
      var hd = document.querySelector('#header_compact, .site_header_bar');
      try {
        var pos = hd ? window.getComputedStyle(hd).position : '';
        if (pos === 'fixed' || pos === 'sticky') off += hd.offsetHeight;
      } catch (e) { /* 무시 */ }
      var y = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      var hl = [document.getElementById('sit_sel_option'), document.getElementById('sit_ov_btn')];
      for (var i = 0; i < hl.length; i++) {
        (function (n) {
          if (!n) return;
          n.className = n.className.replace(/\s*dmf-fun-focus/g, '');
          void n.offsetWidth; // 다시 누르면 강조를 다시 보여 주기 위함
          n.className += ' dmf-fun-focus';
          setTimeout(function () { n.className = n.className.replace(/\s*dmf-fun-focus/g, ''); }, 2600);
        })(hl[i]);
      }
    }

    function onCoupon(ev, msg) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (isMember()) {
        msg.textContent = '로그인되어 있습니다. 신규 회원 쿠폰은 주문서(결제 화면)의 \'쿠폰적용\'에서 쓰실 수 있습니다.';
        msg.hidden = false;
        return;
      }
      if (URL_NEED) { try { window.localStorage.setItem(RET_KEY, JSON.stringify({ it: itId, ts: Date.now(), dg: DG })); } catch (e) { /* 무시 */ } }
      var back = '/shop/item.php?it_id=' + KID(itId) + (URL_NEED ? '&need=funeral' + (DG ? '&dg=' + DG : '') : '');
      // 주문 로그인 화면(v5e)의 카카오 버튼과 같은 주소 형식: /bbs/login.php?provider=kakao&url=...
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-dw-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-funeral')) return;
      var anchor = document.getElementById('sit');
      if (!anchor || !anchor.parentNode) return;
      if (isMember()) delRet();

      // 붓글씨 글꼴은 이 블록을 띄울 때만 불러옴(Gmarket Sans 는 CSS @font-face, 쓰일 때만 내려받음)
      if (!document.getElementById('dmf-wed-font')) {
        var lk = document.createElement('link');
        lk.id = 'dmf-wed-font';
        lk.rel = 'stylesheet';
        lk.href = 'https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&display=swap';
        (document.head || document.documentElement).appendChild(lk);
      }

      var box = document.createElement('div');
      box.id = 'dmf-funeral';
      box.className = 'dmfw';
      box.setAttribute('data-it', itId);
      if (!(DG && window.__dmfDg.fill(box, html(), DG))) box.innerHTML = html();

      var gi = box.querySelectorAll('.dw-gal img');
      for (var i = 0; i < gi.length; i++) {
        gi[i].onerror = function () { var t = this.parentNode; if (t) t.style.display = 'none'; };
      }
      var buys = box.querySelectorAll('[data-dw="buy"]');
      for (var b = 0; b < buys.length; b++) buys[b].addEventListener('click', goBuy);
      var msg = box.querySelector('[data-dw="cpmsg"]');
      var cp = box.querySelector('[data-dw="coupon"]');
      if (cp && msg) cp.addEventListener('click', function (ev) { onCoupon(ev, msg); });

      anchor.parentNode.insertBefore(box, anchor);

      var dl = box.querySelector('[data-dw="deadline"]');
      if (dl) {
        var dlLast = '';
        var t = setInterval(function () {
          if (!document.body.contains(dl)) { clearInterval(t); return; }
          var tr = dl.querySelector('img'), h = deadlineHTML(tr ? tr.getAttribute('src') : '');
          if (h !== dlLast) dl.innerHTML = dlLast = h;
        }, 30000);
      }
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/detail_chukha.js ===== */
  add('detail_chukha', function () {
/* 다모아플라워 축하화환 상세 블록 — 개업(need=opening) · 행사(need=event) (v1.0.5, 2026-12-04, PM 12-04 승인)
 * 디자인 = 결혼식 블록(detail_wedding.js)과 1:1(같은 구조·class dw-·장치), 색도 결혼식 주황 그대로(축하 계열). 바뀌는 건 글뿐.
 *   레이아웃 CSS 는 detail_base.css 공통(#dmf-opening·#dmf-event 범위로 빌드), 색 토큰은 detail_wedding.css 의 축하 토큰을 같이 씀.
 * 하는 일
 *  1) /shop/item.php 에서 it_id 가 C200·C203·C204 이고 need=opening 또는 need=event 일 때만 #sit 위에 9개 섹션.
 *     결혼식(need=wedding)과 같은 상품이며 need 값으로 블록을 구분한다. 상품 사진은 img/detail_wedding/ 것을 그대로 씀.
 *  2) 'OO 화환 보내기' → 이 상품의 옵션·구매 영역으로 내려가 잠깐 강조.  3) 세 가지 옵션 카드 → item.php?it_id=X&need=(같은 need).
 *  4) '쿠폰 받기' → 비회원: /bbs/login.php?provider=kakao&url=이 상품(need 유지), 가입완료 '돌아가기'에도 need 보탬. 회원: 안내 한 줄.
 *  5) 마감 안내: 한국 시각 저녁 7시까지 남은 시간 / 지나면 다음 날 배송 문구(F3·F4·F5).
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md 1장 (F1 가격, F3~F6 마감·접수 후 3시간 내, F8 대표번호, F9 카톡, F11·F46 사진,
 *            F12 리본 확인, F15 층·호실, F22 쿠폰, F29 리본, F42 증빙, F49 배송비) + S17(개업: 받는 곳=가게·사무실 이름·주소·층·호수,
 *            이전은 새 주소, 리본 祝 開業·祝 移轉·사업 번창) · S14(행사: 졸업·전시·공연 / 개업·개관·이전·준공 / 취임·승진·퇴임 / 잔치·기념일,
 *            주최 측 확인).  쓰지 않는 약속: '오픈 날짜에 맞춰'(지정일 도착 — S17 메모상 지정일 발주 확인 전), 10분 수정, 참고매장 숫자.
 *  v1.0.13(PM 12-07): 주소에 need 가 아예 없어도 need_ref.js 가 고른 니즈가 이 블록이면 표시(화면만 — 카드·쿠폰 복귀 주소에 need 안 붙임, 복귀 localStorage 안 씀).
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfChukhaV1) return;
    window.__dmfChukhaV1 = true;

    var RET_TTL = 30 * 60 * 1000;
    function retKey(n) { return 'dmf_' + n + '_return_v1'; } // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.5/';
    var IMG = BASE + 'img/detail_wedding/'; // 결혼식과 같은 축하 상품 사진·이모지(중복 파일 안 만듦)
    var PRODUCTS = {
      C200: { name: '축하 3단 화환', price: '69,000원' },
      C203: { name: '축하 고급 3단 화환', price: '95,000원' },
      C204: { name: '축하 특대 3단 화환', price: '120,000원' }
    };
    // 배송갤러리 축하 3단 사진은 4장뿐이라 결혼식 블록과 같은 사진·자르기를 그대로 씀
    var GALLERY = [
      { f: '1218140434_0y7MuKim_497c84b1b5831a602c708532ffe1d66f959f3515.jpg', w: '100%', l: '0%', t: '0%' },
      { f: '859465_copy_859475_1218140434_KfaId4xN_ecde649f950db625f2522c33810a36e8cca9ed7b.jpg', w: '134.04%', l: '-12.77%', t: '-17.02%' },
      { f: '859469_copy_859479_1218140434_lS87A6GV_b8da271ed9c5656200d60b0cc9dcc34f85c38cb3.jpg', w: '225%', l: '-119.64%', t: '-67.19%' },
      { f: '859473_copy_859483_1218140434_av7QVy2K_fe50da6c5fb85cda73cfc8d67586a06d27961958.jpg', w: '233.33%', l: '-33.33%', t: '-29.44%' }
    ];
    // 상품 사진: 실제 사진(C200·C203·C204)에서 리본 글씨만 니즈에 맞게 바꾼 것(PM 12-04) — 이 블록 안에서는 결혼 리본이 안 보이게
    //   개업 = 祝 開業 / 개업을 축하드립니다(C200), 開業을 祝賀드립니다 / 축 개업(C203·C204), 행사 = 같은 자리에 昇進·승진.
    //   첫 화면·옵션 카드·주문 과정 비교·주문서 예시 사진 모두 이 교체본. 결혼식 블록은 원래 사진 그대로.
    var pic = function (id) { return IMG + id + '_1_' + NEED + '.webp'; };
    var FAQ_SHIP = '기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.';
    var FAQ_TIME = '저녁 7시까지 접수하시면 접수 후 3시간 내 도착합니다. 휴일과 일부 외곽 지역은 더 걸릴 수 있습니다. 저녁 7시 이후 접수는 다음 날 오전 중(주말·공휴일은 오후 1시 전후) 배송합니다.';
    var FAQ_CONTACT = ['주문한 뒤에는 어디로 연락하나요?', '주문하시면 접수 안내가 카카오톡 채팅방으로 갑니다. 그 방에 바로 적어 주시면 됩니다. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a>'];
    var FAQ_PAY = ['결제와 증빙은 어떻게 하나요?', '신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 제작합니다. 카드 결제는 카드 영수증, 무통장 입금은 현금영수증을 발행해 드립니다.'];
    /* 니즈별 글. 레이아웃·색은 결혼식과 같다. */
    var CFG = {
      opening: {
        label: '개업 화환', lead: '개업 축하화환,', cta: '개업 화환 보내기',
        body: '저녁 7시 전 접수는 <b>접수 후 3시간 내</b> 도착,<br>놓인 모습까지 카톡으로 알려 드립니다',
        stamp: 'DAMOA FLOWER · 개업 축하화환 ·',
        ktPlace: '○○카페 1층(○○로 12)', ktWhen: '12월 4일(금) 접수 후 바로', ktRibbon: '祝 開業 / ○○산업 대표 김○○',
        q1: '오늘 오픈인데, 오늘 안에 도착할까?', q2: '리본에 가게·회사 이름이 맞게 들어갈까?',
        row2: '접수 후 3시간 내<br>가게 앞으로',
        sub4: '주문서에서 자주 쓰는 축하 문구를 눌러 고르고,<br>보내는 분은 개인·회사 이름으로 적을 수 있습니다',
        chip: '祝 開業', chips: ['祝 開業', '祝 發展'], left: '○○산업 대표 김○○',
        exR: '祝 開業 · 祝 移轉 · 사업 번창을 기원합니다', exL: '김○○ · ○○산업 대표 김○○',
        t3Place: '○○카페',
        faq: [
          ['오늘 오픈인데 언제 도착하나요?', FAQ_TIME],
          ['받는 곳은 어떻게 적나요? 배송비는요?', '가게·사무실 이름과 주소, 층·호수를 적어 주세요. 이전을 축하할 때는 새 주소를 적어 주세요. ' + FAQ_SHIP],
          ['리본에는 어떻게 적나요?', '오른쪽 리본에 축하 문구(예: 祝 開業, 사업 번창을 기원합니다, 이전이면 祝 移轉), 왼쪽 리본에 보내는 분(예: ○○산업 대표 김○○)을 적습니다. 무료로 인쇄하고 한자도 됩니다.'],
          FAQ_CONTACT, FAQ_PAY
        ]
      },
      event: {
        label: '행사 화환', lead: '행사 축하화환,', cta: '행사 화환 보내기',
        body: '저녁 7시 전 접수는 <b>접수 후 3시간 내</b> 도착,<br>놓인 모습까지 카톡으로 알려 드립니다',
        stamp: 'DAMOA FLOWER · 행사 축하화환 ·',
        ktPlace: '○○빌딩 3층 대회의실', ktWhen: '12월 4일(금) 접수 후 바로', ktRibbon: '祝 就任 / ○○산업 임직원 일동',
        q1: '오늘 행사인데, 시간 안에 도착할까?', q2: '행사에 맞는 리본 문구는 뭘까?',
        row2: '접수 후 3시간 내<br>행사장으로',
        sub4: '주문서에서 자주 쓰는 축하 문구를 눌러 고르고,<br>보내는 분은 회사·단체 이름으로 적을 수 있습니다',
        chip: '祝 昇進', chips: ['祝 昇進', '祝 開業', '祝 發展'], left: '○○주식회사 임직원 일동',
        exR: '祝 就任 · 祝 昇進 · 祝 展示會 · 祝 回甲', exL: '○○주식회사 임직원 일동 · ○○산업 대표 김○○',
        t3Place: '○○빌딩 대회의실',
        faq: [
          ['이 행사에 화환을 보내도 될까요?', '행사에 따라 화환을 받지 않거나 놓을 자리가 정해진 곳이 있습니다. 주최 측에 화환을 받을 수 있는지와 놓을 장소를 먼저 확인해 주세요.'],
          ['오늘 행사에 맞춰 도착할까요?', FAQ_TIME + ' 행사 시작 시각이 정해져 있다면 주문 전에 전화(070-5276-7376)로 도착 가능 시간을 확인해 주세요.'],
          ['받는 곳은 어떻게 적나요? 배송비는요?', '행사장 건물 이름과 주소, 층·홀(호실)까지 적어 주세요. ' + FAQ_SHIP],
          ['리본에는 어떻게 적나요?', '오른쪽 리본에 행사에 맞는 문구(예: 취임 祝 就任, 승진 祝 昇進, 전시 祝 展示會, 회갑 祝 回甲), 왼쪽 리본에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 무료로 인쇄하고 한자도 됩니다.'],
          FAQ_CONTACT, FAQ_PAY
        ]
      }
    };
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function onReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }
    function isMember() { return typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member; }
    function readRet(n) {
      try {
        var o = JSON.parse(window.localStorage.getItem(retKey(n)) || 'null');
        if (!o || typeof o.ts !== 'number' || Date.now() - o.ts > RET_TTL || !PRODUCTS[o.it]) return null;
        return o;
      } catch (e) { return null; }
    }
    function delRet(n) { try { window.localStorage.removeItem(retKey(n)); } catch (e) { /* 무시 */ } }

    /* ---------- 가입완료 화면: '보던 상품으로 돌아가기'에 need 보태기(개업·행사 각각) ---------- */
    if (path.indexOf('/bbs/register_result.php') !== -1) {
      onReady(function () {
        var n = readRet('opening') ? 'opening' : (readRet('event') ? 'event' : '');
        if (!n) return;
        var ret = readRet(n);
        var tries = 0;
        var timer = setInterval(function () {
          try {
            tries++;
            var a = document.querySelector('#dmf-reg-card a.dmf-reg-btn');
            if (a) {
              clearInterval(timer);
              if (a.getAttribute('href') === '/shop/item.php?it_id=' + ret.it) {
                a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=' + n + (window.__dmfDg && window.__dmfDg.ok(ret.dg, n) ? '&dg=' + ret.dg : '')); // v1.0.7: 당근(dg) 유지
              }
              delRet(n);
            } else if (tries > 30) clearInterval(timer); // 최대 약 9초
          } catch (e) { clearInterval(timer); }
        }, 300);
      });
      return;
    }

    /* ---------- 상품 페이지(축하 3상품 + need=opening|event)만 ---------- */
    if (path.indexOf('/shop/item.php') === -1) return;
    var itId = (window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id')); // v1.0.18: 당근 특별가 K 번호(B203K 등)는 원본과 같은 짝
    var KID = function (id) { return window.__dmfK ? window.__dmfK.id(id) : id; }; // K 페이지면 카드·복귀 주소도 K 번호
    var KPR = function (id, t) { return window.__dmfK ? window.__dmfK.price(id, t) : t; }; // K 페이지면 당근 특별가(원래 가격 빗금)
    // v1.0.13(PM 12-07): 주소에 need 가 없으면 need_ref.js(window.__dmfNeed)가 정한 니즈(기억한 광고 니즈 또는 기본값)로 보여 준다 — 화면만.
    //   이때(URL_NEED 거짓) 옵션 카드·쿠폰 복귀 주소에 need·dg 를 붙이지 않고 가입완료 복귀용 localStorage 도 쓰지 않는다(지금과 같은 주소·상태 유지).
    var NR = window.__dmfNeed && window.__dmfNeed.itId === itId ? window.__dmfNeed : null;
    var NEED = NR ? NR.need : getParam('need');
    if (!PRODUCTS[itId] || !CFG.hasOwnProperty(NEED)) return;
    var URL_NEED = NR ? NR.urlNeed === NEED : true;
    var C = CFG[NEED];
    var DG = URL_NEED && window.__dmfDg ? window.__dmfDg.get(NEED) : ''; // v1.0.7: 당근 광고 첫 섹션(detail_daangn.js), 없으면 ''
    var NQ = URL_NEED ? '&amp;need=' + NEED + (DG ? '&amp;dg=' + DG : '') : ''; // 옵션 카드 주소 뒤

    onReady(function () {
      try { build(); } catch (e) { /* 원래 상품 페이지 그대로 */ }
    });

    function deadlineHTML(truck) {
      if (window.__dmfArr && truck) return window.__dmfArr.card(truck); // v1.0.28 B안 카드(arrival.js), 아래는 예비 문구
      var k = new Date(Date.now() + 9 * 60 * 60 * 1000); // 한국 시각(UTC+9)
      var mins = 19 * 60 - (k.getUTCHours() * 60 + k.getUTCMinutes());
      var sub = '<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small>';
      var dow = k.getUTCDay(), weekend = window.__dmfRestDay ? window.__dmfRestDay(k) : (dow === 0 || dow === 6); // F4 평일 / F5 주말·공휴일(v1.0.27 holidays.js)
      if (k.getUTCHours() < 8) { // F21 새벽(자정~아침 8시): '마감까지 18시간' 대신 접수·도착 시각 (PM 12-22)
        return '지금 주문하시면 오늘 아침 8시에 접수되어<br><b>' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 도착' + sub;
      }
      if (mins > 0) {
        var h = Math.floor(mins / 60), m = mins % 60;
        return '오늘 저녁 7시 마감까지 <b>' + (h ? h + '시간 ' : '') + m + '분</b> 남았습니다' + sub;
      }
      return '지금 주문하시면 <b>내일 ' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 배송' + sub;
    }

    function html() {
      var p = PRODUCTS[itId];
      var img = function (f) { return IMG + f; };
      /* 상품 사진 = 사이트 원본 1000px을 WebP(품질 82)로 다시 저장한 것 — 720px JPG보다 선명하고 더 가벼움, 관리자 칸 로더가 미리 받음(v1.0.4) */
      var orig = function (f) { return /^[A-Z]\d+_\d\.jpg$/.test(f) ? IMG + f.replace(/\.jpg$/, '.webp') : img(f); };
      var gal = '';
      for (var i = 0; i < GALLERY.length; i++) {
        var g = GALLERY[i];
        gal += '<div class="dw-gal"><img loading="lazy" decoding="async" alt="축하 3단 화환" src="' +
          (window.g5_url || '') + '/data/file/delivery_gallery/' + g.f + '" style="width:' + g.w + ';left:' + g.l + ';top:' + g.t + '"></div>';
      }
      var card = function (id, main) {
        var q = PRODUCTS[id];
        return '<a class="dw-card' + (main ? ' dw-main' : '') + '" href="/shop/item.php?it_id=' + KID(id) + NQ + '">' +
          '<img loading="lazy" src="' + pic(id) + '" alt="' + q.name + '"><div class="dw-nm">' + q.name + '</div><div class="dw-pr">' + KPR(id, q.price) + '</div></a>';
      };
      var chips = function () {
        var all = C.chips; // 주문서 축하 추천 문구(ux_round2.js CHIPS.chukha) 중 이 니즈에 맞는 것만 — 결혼 문구는 예시에서 뺌
        var s = '';
        for (var k = 0; k < all.length; k++) s += '<span' + (all[k] === C.chip ? ' class="dw-on"' : '') + '>' + all[k] + '</span>';
        return s;
      };
      var faq = function () {
        var s = '';
        for (var k = 0; k < C.faq.length; k++) s += '<div class="dw-fq"><h4><i>Q</i>' + C.faq[k][0] + '</h4><p>' + C.faq[k][1] + '</p></div>';
        return s;
      };
      var cta = function (extra) { return '<a class="dw-cta' + (extra || '') + '" href="#sit_ov" data-dw="buy">' + C.cta + '</a>'; };
      return '' +
'<div class="dw-wrap">' +
/* 1. 첫 화면 */
'<section class="dw-sec dw-s1">' +
  '<p class="dw-lead">' + C.lead + '</p>' +
  '<h2 class="dw-t">몇천 원 아끼다 깜깜무소식 대신,<br><span class="dw-box">도착 사진까지 확인</span>하세요</h2>' +
  (window.__dmfArr ? window.__dmfArr.hero('놓인 모습까지 카톡으로 알려 드립니다') : '<p class="dw-body">' + C.body + '</p>') +
  '<div class="dw-tl" aria-label="카카오톡 안내 순서">' +
    '<p class="dw-tl-cap"><img class="dw-tl-emo" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡">카카오톡으로 알려 드립니다</p>' +
    '<ol><li><i>1</i><b>접수 확인</b><span>접수되면 바로</span></li>' +
    '<li><i>2</i><b>리본 문구 확인</b><span>카톡으로 다시 안내</span></li>' +
    '<li><i>3</i><b>도착 사진</b><span>도착하면 전송</span></li></ol>' +
  '</div>' +
  '<div class="dw-hero"><img fetchpriority="high" decoding="async" width="1000" height="1000" src="' + pic(itId) + '" alt="' + p.name + '">' +
    '<svg class="dw-stamp" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="dmf-dw-ring-' + NEED + '" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs><circle cx="60" cy="60" r="56" fill="rgba(255,255,255,.55)" stroke="currentColor" stroke-width="1.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1"/><text font-size="10.5" fill="currentColor" letter-spacing="2.2"><textPath href="#dmf-dw-ring-' + NEED + '">' + C.stamp + '</textPath></text><text class="dw-st-b" x="60" y="57" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">다모아</text><text class="dw-st-b" x="60" y="73" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">플라워</text></svg>' +
  '</div>' +
  '<div class="dw-mock">' +
    '<p class="dw-brush">주문하면 <span class="dw-o">바로</span> 와요!</p>' +
    '<div class="dw-kt">' +
      '<div class="dw-kt-status"><span>3:15</span><i></i><span>LTE ▮▮▮</span></div>' +
      '<div class="dw-kt-top"><span class="dw-kt-back">‹</span><b>다모아플라워</b><span class="dw-kt-ic">⌕ ☰</span></div>' +
      '<div class="dw-kt-room">' +
        '<div class="dw-kt-date">2026년 12월 4일 금요일</div>' +
        '<div class="dw-kt-row"><div class="dw-kt-pf">다모아</div><div class="dw-kt-col"><div class="dw-kt-name">다모아플라워</div>' +
          '<div class="dw-kt-msg"><div class="dw-kt-msg-wrap"><div class="dw-kt-band">알림톡 도착</div>' +
            '<div class="dw-kt-body">[다모아플라워] 주문 접수 안내<br><br>김○○님, 주문이 접수되었습니다.<br>좋은 날 함께 축하드립니다.<br><br>배송 준비가 시작되면 내용을 바꾸기 어렵습니다.<br>아래 내용을 지금 한 번 확인해 주세요.<br><br>■ 상품: 축하 고급 3단 화환<br>■ 장소: ' + C.ktPlace + '<br>■ 배송: ' + C.ktWhen + '<br><span class="dw-kt-hl">■ 리본: ' + C.ktRibbon + '</span><br><br>장소는 건물 이름·층·홀(호실)까지 꼭 확인해 주세요.<br>잘못 배송되는 일이 가장 많은 부분입니다.<br><br>틀린 곳이 있으면 오후 3시 25분까지 이 채팅방에 바로 적어 주세요. 아래 [채널 메뉴] → [주문수정]을 누르면 수정 양식이 나옵니다.<br>그 뒤에는 배송 준비가 시작되어 변경·취소가 어렵습니다.<br><br>도착하면 놓인 모습을 사진으로 보내 드립니다.</div>' +
          '</div><span class="dw-kt-time">오후 3:15</span></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="dw-kt-menu"><span>☰ 채널 메뉴</span><span class="dw-kt-input">메시지 입력</span></div>' +
    '</div>' +
    '<p class="dw-mockcap">카카오톡 알림톡 · 예시 화면 (주문 접수 안내 문안 그대로)</p>' +
  '</div>' +
'</section>' +
/* 2. 고민 */
'<section class="dw-sec dw-s2">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">' + C.label + ',<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="dw-qpanel">' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/alarm_clock_3d.png') + '" alt="알람시계"><span>' + C.q1 + '</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/ribbon_3d.png') + '" alt="리본"><span>' + C.q2 + '</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/mobile_phone_3d.png') + '" alt="휴대폰"><span>주문하고 나서 연락이 안 되면?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><span>회사 비용 처리 증빙은?</span></div>' +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="dw-sec dw-s3">' +
  '<div class="dw-slogan"><p class="dw-body">주문 뒤에도 확인할 수 있게</p><p class="dw-brush">다모아는 <span class="dw-o">이렇게</span> 보냅니다</p></div>' +
  '<div class="dw-vs"><div class="dw-bg"></div>' +
    '<div class="dw-col dw-them"><h4>일반적인<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + pic('C200') + '" alt=""></div>' +
      '<div class="dw-row" data-k="문구">주문서에 입력</div><div class="dw-row" data-k="시간">희망 배송 시간 입력</div><div class="dw-row" data-k="확인">배송 완료</div><div class="dw-row" data-k="증빙">결제</div></div>' +
    '<div class="dw-col dw-us"><h4>다모아<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + pic('C203') + '" alt=""></div>' +
      '<div class="dw-row">리본 문구를<br>카톡으로 다시 확인</div><div class="dw-row">' + C.row2 + '</div><div class="dw-row">도착하면 사진 전송<span class="dw-tag">사진으로 확인</span></div><div class="dw-row">카드 영수증 /<br>무통장 현금영수증</div></div>' +
  '</div>' +
  '<div class="dw-bars"><h3 class="dw-t">주문부터 도착까지</h3>' +
    '<div class="dw-seg"><div>주문 접수</div><div>문구 확인</div><div>제작·배송</div><div>도착</div></div>' +
    '<div class="dw-lbl"><span>사이트 주문</span><span>카톡으로 확인</span><span>확인 뒤</span><span>접수 후<br>3시간 내</span></div>' +
  '</div>' +
'</section>' +
/* 4. 주문서 리본 문구 */
'<section class="dw-sec dw-pad dw-gray dw-s4">' +
  '<span class="dw-label">리본 문구</span>' +
  '<h2 class="dw-t">문구가 고민이라면<br><span class="dw-box">누르면 채워집니다</span></h2>' +
  '<p class="dw-body dw-sub">' + C.sub4 + '</p>' +
  '<div class="dw-formmock"><div class="dw-bar"><i></i></div><div class="dw-fm"><div class="dw-fm-box">' +
    '<div class="dw-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="dw-fm-item"><img loading="lazy" src="' + pic('C203') + '" alt=""><div><p><i></i>리본 메세지</p></div></div>' +
    '<div class="dw-fm-lab">오른쪽 리본 (축하 문구)</div><div class="dw-fm-in dw-filled">' + C.chip + '</div>' +
    '<div class="dw-fm-ct">자주 쓰는 문구 (누르면 채워집니다)</div>' +
    '<div class="dw-fm-chips">' + chips() + '</div>' +
    '<div class="dw-fm-lab">왼쪽 리본 (보내는 분)</div><div class="dw-fm-in">' + C.left + '</div>' +
  '</div></div></div>' +
  '<p class="dw-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="dw-ex"><div><b>오른쪽</b>' + C.exR + '</div><div><b>왼쪽</b>' + C.exL + '</div></div>' +
  '<p class="dw-body" style="margin-top:12px">리본 글씨는 무료로 인쇄하고, 한자도 넣을 수 있습니다</p>' +
  cta() +
'</section>' +
/* 5. 사진 */
'<section class="dw-sec dw-pad dw-s5">' +
  '<h2 class="dw-t">배송 완료되면<br><span class="dw-box">이런 사진을 보내 드립니다</span></h2>' +
  '<p class="dw-ex-note">사진은 배송 예시입니다</p>' +
  '<p class="dw-body dw-sub">도착하면 배송완료 알림톡으로<br>놓인 모습 사진을 보내 드립니다</p>' +
  '<div class="dw-t3"><div class="dw-kt-band">알림톡 도착</div>' +
    '<div class="dw-kt-body">[다모아플라워] 배송 완료 안내<br><br>김○○님, ' + C.t3Place + '에 축하화환이 도착했습니다.<br>놓인 모습은 아래 [배송사진] 버튼으로 보실 수 있습니다.</div>' +
    '<div class="dw-kt-btns"><span>채널 추가</span><span>배송사진</span></div></div>' +
  '<p class="dw-mockcap">배송완료 알림톡 일부 · 예시 화면</p>' +
  '<div class="dw-grid4">' + gal + '</div>' +
'</section>' +
/* 6. 혜택 */
'<section class="dw-sec dw-pad dw-gray dw-s6">' +
  '<h2 class="dw-t">주문하시면<br><span class="dw-box">챙겨 드리는 혜택</span></h2>' +
  '<div class="dw-gets">' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/delivery_truck_3d.png') + '" alt="트럭"><div><b>배송비 <em>무료</em></b><span>일부 도서산간 지역만 추가 배송비가 있습니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡"><div><b>리본 문구 확인 카톡</b><span>접수하면 리본 문구를 카톡으로 다시 보여 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/camera_with_flash_3d.png') + '" alt="카메라"><div><b>배송완료 사진</b><span>도착하면 놓인 모습을 사진으로 보내 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><div><b>증빙</b><span>카드 결제는 카드 영수증, 무통장 입금은 현금영수증 발행</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><div><b>카카오 가입 <em>5,000원</em> 쿠폰</b><span>최소 주문금액 없음 · 가입 후 30일</span></div></div>' +
  '</div>' +
'</section>' +
/* 7. 옵션 + 쿠폰 + 마감 */
'<section class="dw-sec dw-pad dw-s7">' +
  '<h3 class="dw-t">' + C.label + ' <span class="dw-box">세 가지 옵션</span></h3>' +
  '<div class="dw-cards">' + card('C200') + card('C203', true) + card('C204') + '</div>' +
  '<div class="dw-ticket"><div class="dw-tk-main"><span class="dw-tk-cap">신규 회원 쿠폰</span><b class="dw-tk-amt">5,000<small>원</small></b><span class="dw-tk-note">카카오 가입 즉시 지급 · 최소 주문금액 없음 · 30일</span></div>' +
    '<a class="dw-tk-stub" href="#" data-dw="coupon"><img class="dw-tk-emo" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><span>쿠폰<br>받기</span></a></div>' +
  '<p class="dw-cp-msg" data-dw="cpmsg" role="status" hidden></p>' +
  '<p class="dw-deadline' + (window.__dmfArr ? ' dw-arr' : '') + '" data-dw="deadline">' + deadlineHTML(img('emoji/delivery_truck_3d.png')) + '</p>' +
  cta(' dw-cta-s') +
'</section>' +
/* 8. 주문 전 Check */
'<section class="dw-sec dw-pad dw-s8">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">' + C.label + ',<br>알고 주문하세요!</h2>' +
  '<div class="dw-faq">' +
    faq() +
    '<div class="dw-fq"><h4><i>Q</i>주문한 뒤에는 어디로 연락하나요?</h4><p>주문하시면 접수 안내가 카카오톡 채팅방으로 갑니다. 그 방에 바로 적어 주시면 됩니다. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a></p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>결제와 증빙은 어떻게 하나요?</h4><p>신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 제작합니다. 카드 결제는 카드 영수증, 무통장 입금은 현금영수증을 발행해 드립니다.</p></div>' +
  '</div>' +
'</section>' +
/* 9. 마지막 */
'<section class="dw-sec dw-pad dw-gray dw-final dw-s9">' +
  '<p class="dw-brush">저녁 7시 전에 <span class="dw-o">주문하세요</span></p>' +
  '<p class="dw-body">7시 전 접수는 오늘 배송합니다.<br>문구가 고민되면 카톡으로 물어보세요.</p>' +
  cta() +
'</section>' +
'</div>';
    }

    function goBuy(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      var target = document.getElementById('sit_ov') || document.getElementById('sit_ov_btn') || document.getElementById('sit');
      if (!target) return;
      var off = 12;
      var hd = document.querySelector('#header_compact, .site_header_bar');
      try {
        var pos = hd ? window.getComputedStyle(hd).position : '';
        if (pos === 'fixed' || pos === 'sticky') off += hd.offsetHeight;
      } catch (e) { /* 무시 */ }
      var y = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      var hl = [document.getElementById('sit_sel_option'), document.getElementById('sit_ov_btn')];
      for (var i = 0; i < hl.length; i++) {
        (function (n) {
          if (!n) return;
          n.className = n.className.replace(/\s*dmf-wed-focus/g, '');
          void n.offsetWidth; // 다시 누르면 강조를 다시 보여 주기 위함
          n.className += ' dmf-wed-focus';
          setTimeout(function () { n.className = n.className.replace(/\s*dmf-wed-focus/g, ''); }, 2600);
        })(hl[i]);
      }
    }

    function onCoupon(ev, msg) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (isMember()) {
        msg.textContent = '로그인되어 있습니다. 신규 회원 쿠폰은 주문서(결제 화면)의 \'쿠폰적용\'에서 쓰실 수 있습니다.';
        msg.hidden = false;
        return;
      }
      if (URL_NEED) { try { window.localStorage.setItem(retKey(NEED), JSON.stringify({ it: itId, ts: Date.now(), dg: DG })); } catch (e) { /* 무시 */ } }
      var back = '/shop/item.php?it_id=' + KID(itId) + (URL_NEED ? '&need=' + NEED + (DG ? '&dg=' + DG : '') : '');
      // 주문 로그인 화면(v5e)의 카카오 버튼과 같은 주소 형식: /bbs/login.php?provider=kakao&url=...
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-dw-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-' + NEED)) return;
      var anchor = document.getElementById('sit');
      if (!anchor || !anchor.parentNode) return;
      if (isMember()) delRet(NEED);

      // 붓글씨 글꼴은 이 블록을 띄울 때만 불러옴(Gmarket Sans 는 CSS @font-face, 쓰일 때만 내려받음)
      if (!document.getElementById('dmf-wed-font')) {
        var lk = document.createElement('link');
        lk.id = 'dmf-wed-font';
        lk.rel = 'stylesheet';
        lk.href = 'https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&display=swap';
        (document.head || document.documentElement).appendChild(lk);
      }

      var box = document.createElement('div');
      box.id = 'dmf-' + NEED;
      box.className = 'dmfw';
      box.setAttribute('data-it', itId);
      if (!(DG && window.__dmfDg.fill(box, html(), DG))) box.innerHTML = html();

      var gi = box.querySelectorAll('.dw-gal img');
      for (var i = 0; i < gi.length; i++) {
        gi[i].onerror = function () { var t = this.parentNode; if (t) t.style.display = 'none'; };
      }
      var buys = box.querySelectorAll('[data-dw="buy"]');
      for (var b = 0; b < buys.length; b++) buys[b].addEventListener('click', goBuy);
      var msg = box.querySelector('[data-dw="cpmsg"]');
      var cp = box.querySelector('[data-dw="coupon"]');
      if (cp && msg) cp.addEventListener('click', function (ev) { onCoupon(ev, msg); });

      anchor.parentNode.insertBefore(box, anchor);

      var dl = box.querySelector('[data-dw="deadline"]');
      if (dl) {
        var dlLast = '';
        var t = setInterval(function () {
          if (!document.body.contains(dl)) { clearInterval(t); return; }
          var tr = dl.querySelector('img'), h = deadlineHTML(tr ? tr.getAttribute('src') : '');
          if (h !== dlLast) dl.innerHTML = dlLast = h;
        }, 30000);
      }
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/detail_nan.js ===== */
  add('detail_nan', function () {
/* 다모아플라워 승진 축하 난 상세 블록 (v1.0.15, 2026-12-08, PM 12-08 구조 승인)
 * 하는 일
 *  1) /shop/item.php 에서 it_id 가 F030·F056·E046 이고 주소에 need=promotion 과 dg=promotion 이 둘 다 있을 때만 #sit 위에 블록.
 *     둘 중 하나라도 없거나 다른 값이면 아무것도 안 함(원래 상품 페이지 그대로). need_ref.js·detail_daangn.js 의 값은 읽지 않는다
 *     (need=promotion 은 이 블록 전용 새 값 — 화환 블록·등급 비교·광고 니즈 기억은 화환 6상품만 봄).
 *  2) 구조 = 화환 당근 페이지(detail_daangn.js D1·D2 + detail_chukha.js 3~9번)와 같은 마크업·class(dw-)·축하 주황 색. 바뀌는 건 글과 사진뿐.
 *     카피 정본 문서대로 1번 섹션 나머지(카톡 3단계·알림톡 예시)와 2번 '고민' 섹션은 없음 → 9묶음(D1·D2·3~9).
 *  3) 옵션 카드(F056·F030·E046)와 쿠폰 받기 로그인 복귀·가입완료 '돌아가기' 주소에 need=promotion&dg=promotion 유지(화환 카드 규칙과 같음).
 * 카피 정본: 기획 저장소 plan/승진_난_상세카피_v2_2026-12-08.md (13장 결정 1 = 무통장 증빙 문장 뺌, 결정 2 = 첫 화면 연출 사진·5번 글만).
 *   문구 바꾸지 말 것. 가격은 12-08 사이트 판매가(사이트 가격이 바뀌면 같이 고침).
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다. 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfNanV1) return;
    window.__dmfNanV1 = true;

    var NEED = 'promotion', DG = 'promotion';
    var RET_KEY = 'dmf_nan_promotion_return_v1', RET_TTL = 30 * 60 * 1000; // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.15/';
    var EMO = BASE + 'img/detail_wedding/emoji/';
    var IMG = BASE + 'img/detail_nan/'; // 상품 사진 = 사이트 원본 1000px 을 WebP(품질 82)로, 첫 화면 = 연출 사진(PM 승인 promotion_3)
    var PRODUCTS = {
      F056: { name: '무늬 호접란', price: '60,000원' },
      F030: { name: '진핑크 호접란', price: '100,000원' },
      E046: { name: '황룡금 (동양란)', price: '80,000원' }
    };
    var NQ = '&amp;need=' + NEED + '&amp;dg=' + DG;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function onReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }
    function isMember() { return typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member; }
    function readRet() {
      try {
        var o = JSON.parse(window.localStorage.getItem(RET_KEY) || 'null');
        if (!o || typeof o.ts !== 'number' || Date.now() - o.ts > RET_TTL || !PRODUCTS[o.it]) return null;
        return o;
      } catch (e) { return null; }
    }
    function delRet() { try { window.localStorage.removeItem(RET_KEY); } catch (e) { /* 무시 */ } }

    /* ---------- 가입완료 화면: '보던 상품으로 돌아가기'에 need·dg 보태기 ---------- */
    if (path.indexOf('/bbs/register_result.php') !== -1) {
      onReady(function () {
        var ret = readRet();
        if (!ret) return;
        var tries = 0;
        var timer = setInterval(function () {
          try {
            tries++;
            var a = document.querySelector('#dmf-reg-card a.dmf-reg-btn');
            if (a) {
              clearInterval(timer);
              if (a.getAttribute('href') === '/shop/item.php?it_id=' + ret.it) a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=' + NEED + '&dg=' + DG);
              delRet();
            } else if (tries > 30) clearInterval(timer); // 최대 약 9초
          } catch (e) { clearInterval(timer); }
        }, 300);
      });
      return;
    }

    /* ---------- 상품 페이지(난 3상품 + need=promotion + dg=promotion)만 ---------- */
    if (path.indexOf('/shop/item.php') === -1) return;
    var itId = getParam('it_id');
    if (!PRODUCTS[itId] || getParam('need') !== NEED || getParam('dg') !== DG) return;

    onReady(function () {
      try { build(); } catch (e) { /* 원래 상품 페이지 그대로 */ }
    });

    function html() {
      var pic = function (id) { return IMG + id + '_1.webp'; };
      var emo = function (f) { return EMO + f; };
      var card = function (id, main) {
        var q = PRODUCTS[id];
        return '<a class="dw-card' + (main ? ' dw-main' : '') + '" href="/shop/item.php?it_id=' + id + NQ + '">' +
          '<img loading="lazy" src="' + pic(id) + '" alt="' + q.name + '"><div class="dw-nm">' + q.name + '</div><div class="dw-pr">' + q.price + '</div></a>';
      };
      var qa = function (f, alt, q, a) {
        return '<div class="dw-get"><img class="dw-emo-m" src="' + emo(f) + '" alt="' + alt + '"><div><b>' + q + '</b><span>' + a + '</span></div></div>';
      };
      var fq = function (q, a) { return '<div class="dw-fq"><h4><i>Q</i>' + q + '</h4><p>' + a + '</p></div>'; };
      var cta = function (extra) { return '<a class="dw-cta' + (extra || '') + '" href="#sit_ov" data-dw="buy">승진 축하 난 보내기</a>'; };
      return '' +
'<div class="dw-wrap">' +
/* D1. 첫 화면(당근 첫 섹션 틀) */
'<section class="dw-sec dw-s1 dw-dg" data-dg="' + DG + '"><p class="dw-lead">승진 축하 난,</p>' +
  '<h2 class="dw-t">뻔한 스타벅스 쿠폰 대신,<br><span class="dw-box">기억에 남는 난 선물</span></h2>' +
  '<p class="dw-body">원하는 날짜를 골라 보내시면,<br>도착 사진을 보내 드려요</p>' +
  '<div class="dw-hero"><img class="dw-scene" fetchpriority="high" decoding="async" width="1000" height="1000" src="' + IMG + 'promotion_hero.webp" alt="진핑크 호접란"></div>' +
'</section>' +
/* D2. 주문 전 Check — 망설임 → 답 */
'<section class="dw-sec dw-s2 dw-gray dw-dg"><span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">승진 축하 난,<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="dw-gets">' +
    qa('alarm_clock_3d.png', '알람시계', '원하는 날에 받을 수 있을까?', '주문서에서 <em>원하는 날짜</em>를 골라요') +
    qa('ribbon_3d.png', '리본', '리본엔 뭐라고 쓰지?', '리본이나 카드에 원하는 문구, <em>무료</em>로 넣어 드려요') +
    qa('camera_with_flash_3d.png', '카메라', '잘 도착했을까?', '<em>도착 사진</em>을 보내 드려요') +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="dw-sec dw-s3">' +
  '<div class="dw-slogan"><p class="dw-body">주문 뒤에도 확인할 수 있게</p><p class="dw-brush">다모아는 <span class="dw-o">이렇게</span> 보냅니다</p></div>' +
  '<div class="dw-vs"><div class="dw-bg"></div>' +
    '<div class="dw-col dw-them"><h4>일반적인<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + pic('F056') + '" alt=""></div>' +
      '<div class="dw-row" data-k="문구">주문서에 입력</div><div class="dw-row" data-k="시간">희망 배송 시간 입력</div><div class="dw-row" data-k="확인">배송 완료</div><div class="dw-row" data-k="증빙">결제</div></div>' +
    '<div class="dw-col dw-us"><h4>다모아<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + pic('F030') + '" alt=""></div>' +
      '<div class="dw-row">리본 또는 축하카드<br>문구 무료</div><div class="dw-row">오늘부터 7일 뒤까지<br>날짜 골라 예약</div><div class="dw-row">도착하면 사진 전송<span class="dw-tag">사진으로 확인</span></div><div class="dw-row">카드 영수증</div></div>' +
  '</div>' +
  '<div class="dw-bars"><h3 class="dw-t">주문부터 도착까지</h3>' +
    '<div class="dw-seg"><div>주문 접수</div><div>날짜 지정</div><div>준비·배송</div><div>도착</div></div>' +
    '<div class="dw-lbl"><span>사이트 주문</span><span>희망일 선택</span><span>지정일에 맞춰</span><span>사진으로 확인</span></div>' +
  '</div>' +
'</section>' +
/* 4. 리본·카드 문구 (화환판의 '자주 쓰는 문구' 칩 줄은 뺌 — 난 주문서엔 추천 칩 없음) */
'<section class="dw-sec dw-pad dw-gray dw-s4">' +
  '<span class="dw-label">리본·카드 문구</span>' +
  '<h2 class="dw-t">리본이나 카드에,<br><span class="dw-box">원하는 문구를 무료로</span></h2>' +
  '<p class="dw-body dw-sub">주문서에서 리본 메시지와 축하카드 메시지 중 하나를 고르고,<br>보내는 분은 개인·회사 이름으로 적을 수 있습니다</p>' +
  '<div class="dw-formmock"><div class="dw-bar"><i></i></div><div class="dw-fm"><div class="dw-fm-box">' +
    '<div class="dw-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="dw-fm-item"><img loading="lazy" src="' + pic('F030') + '" alt=""><div><p><i></i>리본 메세지</p><p><i class="dw-off"></i>축하카드 메세지</p></div></div>' +
    '<div class="dw-fm-lab">오른쪽 리본 (문구)</div><div class="dw-fm-in dw-filled">승진을 축하드립니다</div>' +
    '<div class="dw-fm-lab">왼쪽 리본 (보내는 분)</div><div class="dw-fm-in">○○주식회사 임직원 일동</div>' +
  '</div></div></div>' +
  '<p class="dw-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="dw-ex"><div><b>오른쪽</b>승진을 축하드립니다 · 축 승진</div><div><b>왼쪽</b>○○주식회사 임직원 일동 · ○○산업 대표 김○○</div></div>' +
  '<p class="dw-body" style="margin-top:12px">리본과 카드 문구는 따로 비용 없이 넣어 드립니다</p>' +
  cta() +
'</section>' +
/* 5. 도착 사진 (결정 2: 사진 없이 글만) */
'<section class="dw-sec dw-pad dw-s5">' +
  '<h2 class="dw-t">배송이 끝나면<br><span class="dw-box">도착 사진을 보내 드립니다</span></h2>' +
  '<p class="dw-body dw-sub">몇천 원 아끼고 갔는지도 모르는 선물보다,<br>도착 사진까지 확인하세요</p>' +
'</section>' +
/* 6. 혜택 */
'<section class="dw-sec dw-pad dw-gray dw-s6">' +
  '<h2 class="dw-t">주문하시면<br><span class="dw-box">챙겨 드리는 혜택</span></h2>' +
  '<div class="dw-gets">' +
    qa('delivery_truck_3d.png', '트럭', '배송비 <em>무료</em>', '일부 도서산간 지역만 추가 배송비가 있습니다') +
    qa('ribbon_3d.png', '리본', '리본·카드 문구 <em>무료</em>', '리본 또는 축하카드 중 골라 적으실 수 있습니다') +
    qa('camera_with_flash_3d.png', '카메라', '도착 사진', '도착하면 사진을 보내 드립니다') +
    qa('receipt_3d.png', '영수증', '증빙', '카드 결제는 카드 영수증') +
    qa('ticket_3d.png', '쿠폰', '카카오 가입 <em>5,000원</em> 쿠폰', '최소 주문금액 없음 · 가입 후 30일') +
  '</div>' +
'</section>' +
/* 7. 옵션 + 쿠폰 + 날짜 안내 (등급 비교 블록 없음) */
'<section class="dw-sec dw-pad dw-s7">' +
  '<h3 class="dw-t">승진 축하 난 <span class="dw-box">세 가지 옵션</span></h3>' +
  '<div class="dw-cards">' + card('F056') + card('F030', true) + card('E046') + '</div>' +
  '<p class="dw-ex-note">※ 동양란은 품종마다 꽃 피는 시기가 달라 꽃대가 없을 수 있습니다.</p>' +
  '<div class="dw-ticket"><div class="dw-tk-main"><span class="dw-tk-cap">신규 회원 쿠폰</span><b class="dw-tk-amt">5,000<small>원</small></b><span class="dw-tk-note">카카오 가입 즉시 지급 · 최소 주문금액 없음 · 30일</span></div>' +
    '<a class="dw-tk-stub" href="#" data-dw="coupon"><img class="dw-tk-emo" src="' + emo('ticket_3d.png') + '" alt="쿠폰"><span>쿠폰<br>받기</span></a></div>' +
  '<p class="dw-cp-msg" data-dw="cpmsg" role="status" hidden></p>' +
  '<p class="dw-deadline">희망 배송일은 주문서에서 오늘부터 7일 뒤까지 고를 수 있습니다<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small></p>' +
  cta(' dw-cta-s') +
'</section>' +
/* 8. 주문 전 Check */
'<section class="dw-sec dw-pad dw-s8">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">승진 축하 난,<br>알고 주문하세요!</h2>' +
  '<div class="dw-faq">' +
    fq('원하는 날에 받을 수 있나요?', '주문서에서 희망 배송일(오늘부터 7일 뒤까지)과 시간을 고를 수 있습니다. 사진과 최대한 비슷한 난을 원하시면 2일 전에 미리 예약하시기를 권합니다.') +
    fq('받는 곳은 어떻게 적나요? 배송비는요?', '받는 분 회사(건물) 이름과 주소, 층·호실까지 적어 주세요. 기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.') +
    fq('리본이나 카드에는 어떻게 적나요?', '주문서에서 리본 메시지와 축하카드 메시지 중 하나를 고릅니다. 리본은 오른쪽에 축하 문구(예: 승진을 축하드립니다), 왼쪽에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 문구는 따로 비용 없이 넣어 드립니다.') +
    fq('사진과 똑같은 난이 가나요?', '계절과 지역 사정에 따라 같은 품종이 없거나 화분·장식이 바뀔 수 있습니다. 동양란은 품종마다 꽃 피는 시기가 달라 꽃대가 없을 수 있습니다.') +
    fq('주문한 뒤에는 어디로 연락하나요?', '카카오톡 채널 채팅으로 적어 주세요. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a>') +
    fq('결제와 증빙은 어떻게 하나요?', '신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 준비합니다. 카드 결제는 카드 영수증을 드립니다.') +
  '</div>' +
'</section>' +
/* 9. 마지막 */
'<section class="dw-sec dw-pad dw-gray dw-final dw-s9">' +
  '<p class="dw-brush">원하는 날짜로 <span class="dw-o">주문하세요</span></p>' +
  '<p class="dw-body">희망 배송일은 오늘부터 7일 뒤까지 고를 수 있습니다.<br>고르기 어려우시면 카톡으로 물어보세요.</p>' +
  cta() +
'</section>' +
'</div>';
    }

    function goBuy(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      var target = document.getElementById('sit_ov') || document.getElementById('sit_ov_btn') || document.getElementById('sit');
      if (!target) return;
      var off = 12;
      var hd = document.querySelector('#header_compact, .site_header_bar');
      try {
        var pos = hd ? window.getComputedStyle(hd).position : '';
        if (pos === 'fixed' || pos === 'sticky') off += hd.offsetHeight;
      } catch (e) { /* 무시 */ }
      var y = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      var hl = [document.getElementById('sit_sel_option'), document.getElementById('sit_ov_btn')];
      for (var i = 0; i < hl.length; i++) {
        (function (n) {
          if (!n) return;
          n.className = n.className.replace(/\s*dmf-wed-focus/g, '');
          void n.offsetWidth;
          n.className += ' dmf-wed-focus';
          setTimeout(function () { n.className = n.className.replace(/\s*dmf-wed-focus/g, ''); }, 2600);
        })(hl[i]);
      }
    }

    function onCoupon(ev, msg) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (isMember()) {
        msg.textContent = '로그인되어 있습니다. 신규 회원 쿠폰은 주문서(결제 화면)의 \'쿠폰적용\'에서 쓰실 수 있습니다.';
        msg.hidden = false;
        return;
      }
      try { window.localStorage.setItem(RET_KEY, JSON.stringify({ it: itId, ts: Date.now() })); } catch (e) { /* 무시 */ }
      var back = '/shop/item.php?it_id=' + itId + '&need=' + NEED + '&dg=' + DG;
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-dw-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-' + NEED)) return;
      var anchor = document.getElementById('sit');
      if (!anchor || !anchor.parentNode) return;
      if (isMember()) delRet();

      if (!document.getElementById('dmf-wed-font')) {
        var lk = document.createElement('link');
        lk.id = 'dmf-wed-font';
        lk.rel = 'stylesheet';
        lk.href = 'https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&display=swap';
        (document.head || document.documentElement).appendChild(lk);
      }

      var box = document.createElement('div');
      box.id = 'dmf-' + NEED;
      box.className = 'dmfw';
      box.setAttribute('data-it', itId);
      box.setAttribute('data-dg', DG);
      box.innerHTML = html();

      var buys = box.querySelectorAll('[data-dw="buy"]');
      for (var b = 0; b < buys.length; b++) buys[b].addEventListener('click', goBuy);
      var msg = box.querySelector('[data-dw="cpmsg"]');
      var cp = box.querySelector('[data-dw="coupon"]');
      if (cp && msg) cp.addEventListener('click', function (ev) { onCoupon(ev, msg); });

      anchor.parentNode.insertBefore(box, anchor);
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/detail_grade.js ===== */
  add('detail_grade', function () {
/* 다모아플라워 등급 비교 블록 (v1.0.10, 2026-12-07, PM 12-07 승인 시안 그대로 / v1.0.11 기본·특대 페이지로 확장, PM 12-07)
 * 하는 일
 *  - /shop/item.php 에서 it_id 가 축하 C200·C203·C204(주황) 또는 근조 B200·B203·B205(남색)일 때만 '등급 비교' 섹션 하나를 넣는다.
 *    need 가 있든 없든 나온다. 다른 상품(C201·C202 등)·페이지에서는 아무것도 하지 않는다.
 *  - 디자인·문구·사진·비교표는 어느 페이지에서나 같다. 고급 카드 강조색·표의 고급 칸·'추천'은 늘 고급에 둔다(승인 디자인).
 *    페이지마다 바뀌는 것은 '현재 상품' 표시뿐: 사진 카드의 '지금 보는 상품' 알약, 등급별 줄의 '지금 보고 계신 상품'.
 *    v1.0.13(PM 12-07): 블록 안에는 이동이 하나도 없다 — '○○ 보기 ›' 버튼·사진 카드 링크 모두 없앰(카드는 링크 아닌 상자).
 *  - 넣는 자리(need·dg 와 상관없이 모두 같음, 메인 결정 12-07 — 승인된 상세 블록 첫 화면·당근 dg 섹션은 v1.0.9 그대로):
 *    상품 가격·구매 영역 아래, 상품정보 탭 머리(#sit_tab) 바로 위(없으면 #sit_inf_explan 앞).
 *    틀은 #dmf-gcc(축하 색)·#dmf-gcf(근조 색) — 상세 블록(#dmf-wedding 등)과 id 가 겹치지 않게 따로 둠.
 *  - 개업(need=opening)·행사(need=event)는 상세 블록과 같은 '리본 글씨만 바꾼' 사진(C200_1_opening.webp 등)을 쓴다(PM 12-04 결정과 같게).
 * 문구·배치·색 정본: 기획 저장소 assets/site_fix/grade_compare_mock/gen.py (wedding_C203.html·funeral_B203.html). 지시 외 변경 금지.
 * 사실 기준: plan/손님안내문구_목록.md F1(가격 69,000/95,000/120,000), F41(생화 비중 표기 — PM 12-07: 중/중상/상 비교 허용, 혼합 각주 필수).
 *  - v1.0.13(PM 12-07): 상세 블록이 뜨는 need 페이지는 7번 섹션 카드 뒤·쿠폰 앞에 사진 카드 없이 넣고 구매 영역 아래 블록은 없앰.
 *    축하 고급 줄 장소 낱말 = need 따라(식장·매장·행사장·없음).
 *  - v1.0.13(PM 12-07): 주소에 need 가 아예 없으면 상세 블록이 need_ref.js 가 정한 니즈(같은 탭 2시간 안 기억한 광고 니즈, 없으면 축하=wedding·근조=funeral)로
 *    뜨므로 여기서도 같은 니즈로 7번 섹션 안에 넣는다(고급 줄 낱말도 그 니즈). 주소는 바꾸지 않는다.
 *    need 가 있는데 이 상품에 안 맞는 값(예: C204&need=funeral)이면 상세 블록이 없으므로 v1.0.11 자리(구매 영역 아래)·모양(사진 카드 포함) 그대로.
 * 오류가 나거나 자리를 못 찾으면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfGradeV1) return;
    window.__dmfGradeV1 = true;

    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    var itId = (window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id')); // v1.0.18: 당근 특별가 K 번호(B203K 등)는 원본과 같은 짝
    var KPR = function (id, t) { return window.__dmfK ? window.__dmfK.price(id, t) : t; }; // K 페이지면 당근 특별가(원래 가격 빗금)

    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.11/';
    var GRADE = [['기본', '69,000원'], ['고급', '95,000원'], ['특대', '120,000원']];
    // 사진 위 표시 위치(%) = 시안 gen.py 의 pct() 결과 그대로(700×700 원본 → 3:4 칸)
    var CFG = {
      C203: {
        box: 'dmf-gcc', needs: ['wedding', 'opening', 'event'], dir: 'detail_wedding/', ids: ['C200', 'C203', 'C204'],
        names: { C200: '축하 3단 화환', C203: '축하 고급 3단 화환', C204: '축하 특대 3단 화환' },
        marks: {
          C200: [],
          C203: [[51.0, 37.9, '포인트 꽃 여러 곳'], [46.2, 74.3, '꽃이 더 촘촘']],
          C204: [[17.6, 40.0, '테두리 장식'], [40.5, 54.3, '흰·보라 꽃 섞임']]
        },
        results: { C200: '정갈하게 마음을 전하는 표준 구성', C203: '식장 입구 화환 줄에서 비어 보이지 않는 구성', C204: '여러 화환 사이에서도 가장 먼저 눈에 띄는 구성' }
      },
      B203: {
        box: 'dmf-gcf', needs: ['funeral'], dir: 'detail_funeral/', ids: ['B200', 'B203', 'B205'],
        names: { B200: '근조 3단 화환', B203: '근조 고급 3단 화환', B205: '근조 특대 3단 화환' },
        marks: {
          B200: [],
          B203: [[50.0, 12.1, '꼭대기 장식·꽃대 추가'], [51.0, 39.3, '포인트 꽃 추가']],
          B205: [[46.2, 8.9, '노란 꼭대기 장식'], [18.6, 42.9, '테두리 장식']]
        },
        results: { B200: '정갈하게 마음을 전하는 표준 구성', B203: '빈소 앞 화환 줄에서 비어 보이지 않는 구성', B205: '여러 화환 사이에서도 가장 먼저 눈에 띄는 구성' }
      }
    };
    // 페이지 상품 → 같은 계열 설정(기본·고급·특대 모두 같은 블록, v1.0.11)
    var FAM = { C200: 'C203', C203: 'C203', C204: 'C203', B200: 'B203', B203: 'B203', B205: 'B203' };
    var c = FAM.hasOwnProperty(itId) ? CFG[FAM[itId]] : null;
    if (!c) return;

    // need: 이 상품에 맞는 값만(모르는 값은 버림). 주소에 need 가 없으면 상세 블록과 같은 기본값(축하=wedding, 근조=funeral, v1.0.13).
    //   need_ref.js(window.__dmfNeed)가 있으면 그 값(기억한 광고 니즈 포함)을 그대로 따른다 — 상세 블록과 늘 같은 니즈.
    var NR = window.__dmfNeed && window.__dmfNeed.itId === itId ? window.__dmfNeed : null;
    var rawNeed = getParam('need');
    var need = NR ? NR.need : (rawNeed ? (c.needs.indexOf(rawNeed) === -1 ? '' : rawNeed) : c.needs[0]);
    if (c.needs.indexOf(need) === -1) need = '';
    var suffix = (need === 'opening' || need === 'event') ? '_' + need : '';
    // v1.0.13(PM 12-07): 축하 고급 줄의 장소 낱말만 need 따라(결혼식=식장·개업=매장·행사=행사장·need 없음=낱말 없음). 근조는 그대로.
    if (FAM[itId] === 'C203') {
      var PLACE = { wedding: '식장 ', opening: '매장 ', event: '행사장 ' };
      c.results.C203 = (PLACE[need] || '') + '입구 화환 줄에서 비어 보이지 않는 구성';
    }

    function sectionHTML(lazy, noPhotos) {
      var ld = lazy ? ' loading="lazy"' : '';
      var cards = '', gets = '';
      for (var k = 0; k < c.ids.length; k++) {
        // hi = 고급(강조색, 승인 디자인 그대로 늘 고급) / cur = 지금 페이지 상품(알약·'지금 보고 계신 상품'). 링크는 없음(v1.0.13)
        var id = c.ids[k], hi = (k === 1), cur = (id === itId), mk = '', cap = '', ms = c.marks[id];
        for (var n = 0; n < ms.length; n++) {
          mk += '<span class="dw-mk" style="left:' + ms[n][0].toFixed(1) + '%;top:' + ms[n][1].toFixed(1) + '%"><i>' + (n + 1) + '</i></span>';
          cap += '<li><i>' + (n + 1) + '</i><span>' + ms[n][2] + '</span></li>';
        }
        if (!cap) cap = '<li class="dw-none">표준 구성</li>';
        cards += '<div class="dw-card' + (hi ? ' dw-main' : '') + (cur ? ' dw-cur' : '') + '">' +
          '<div class="dw-ph"><img' + ld + ' decoding="async" width="1000" height="1000" src="' + BASE + 'img/' + c.dir + id + '_1' + suffix + '.webp" alt="' + c.names[id] + '">' + mk + '</div>' +
          (cur ? '<span class="dw-pick">지금 보는 상품</span>' : '') +
          '<div class="dw-nm">' + GRADE[k][0] + '</div><div class="dw-pr">' + KPR(id, GRADE[k][1]) + '</div>' +
          '<ul class="dw-gcap">' + cap + '</ul></div>';
        gets += '<div class="dw-get"><div><b>' + GRADE[k][0] + ' 3단<small>' + KPR(id, GRADE[k][1]).replace(/<del[^>]*>[^<]*<\/del> /, '') + '</small></b>' +
          '<span>' + c.results[id] + '</span></div>' +
          (cur ? '<span class="dw-now">지금 보고<br>계신 상품</span>' : '') + '</div>';
      }
      var hi = ' class="dw-hi"';
      var tab = '<table class="dw-gtab"><colgroup><col class="dw-c0"><col><col><col></colgroup>' +
        '<thead><tr><th></th><th>기본</th><th' + hi + '>고급<small>추천</small></th><th>특대</th></tr></thead>' +
        '<tbody>' +
        '<tr><th>생화 비중</th><td>중</td><td' + hi + '>중상</td><td>상</td></tr>' +
        '<tr><th>꽃 풍성도</th><td class="dw-dots">●○○</td><td class="dw-hi dw-dots">●●○</td><td class="dw-dots">●●●</td></tr>' +
        '<tr><th>포인트 꽃</th><td>기본</td><td' + hi + '>추가</td><td>추가</td></tr>' +
        '<tr><th>테두리 장식</th><td class="dw-off">–</td><td class="dw-hi dw-off">–</td><td>있음</td></tr>' +
        '<tr><th>가격</th><td class="dw-price">' + KPR(c.ids[0], '69,000원') + '</td><td class="dw-hi dw-price">' + KPR(c.ids[1], '95,000원') + '</td><td class="dw-price">' + KPR(c.ids[2], '120,000원') + '</td></tr>' +
        '</tbody></table>';
      return '<section class="dw-sec dw-gc" aria-label="등급 비교">' +
        '<span class="dw-label">등급 비교</span>' +
        '<h2 class="dw-t">같은 3단 화환,<br>무엇이 다를까요?</h2>' +
        (noPhotos ? '' : '<div class="dw-cards">' + cards + '</div>') + tab +
        '<div class="dw-gets">' + gets + '</div>' +
        '<p class="dw-ex-note">※ 생화와 조화를 함께 써서 만들며, 꽃 구성은 지역·계절에 따라 조금씩 다를 수 있습니다.</p>' +
        '</section>';
    }

    function build() {
      if (document.querySelector('.dw-gc')) return;
      var tp = document.createElement('template');
      if (!('content' in tp)) return;
      if (document.getElementById(c.box)) return;
      // v1.0.13(PM 12-07): 상세 블록(need=wedding·opening·event·funeral, need 없으면 기본값)이 떠 있으면 7번 섹션 '세 가지 옵션' 카드 바로 뒤·쿠폰 앞에 넣는다.
      // 7번 카드가 이미 사진·가격을 보여 주므로 이 자리에서는 비교 블록의 사진 카드를 뺀다(배지·제목·표·등급별 줄·각주는 그대로).
      // 이때 구매 영역 아래 블록은 만들지 않는다(중복 없음). 7번 자리를 못 찾으면 아래 원래 자리(v1.0.11)로.
      var s7 = need ? document.querySelector('#dmf-' + need + ' .dw-s7') : null;
      var s7cards = s7 && s7.querySelector(':scope > .dw-cards');
      var s7next = s7cards && s7cards.nextElementSibling;
      if (s7next) {
        var inf = document.createElement('div');
        inf.id = c.box;
        inf.className = 'dmfw dmf-gc-inflow';
        inf.setAttribute('data-it', itId);
        tp.innerHTML = sectionHTML(false, true);
        inf.appendChild(tp.content);
        s7.insertBefore(inf, s7next);
        return;
      }
      // 모든 경우 같은 자리: 상품 가격·구매 영역 아래, 상품정보 탭 머리(상품정보·사용후기…) 바로 위(메인 결정 12-07 — 상세 블록·당근 첫 화면은 그대로 둠).
      // 화면 폭 그대로·어느 탭을 보든 보임. 탭 구조가 없으면 상세설명 바로 위. 틀은 상세 블록과 겹치지 않는 #dmf-gcc(축하)·#dmf-gcf(근조).
      var anchor = document.getElementById('sit_tab') || document.getElementById('sit_inf_explan');
      if (!anchor || !anchor.parentNode) return;
      var own = document.createElement('div');
      own.id = c.box;
      own.className = 'dmfw dmf-gc-only';
      own.setAttribute('data-it', itId);
      tp.innerHTML = '<div class="dw-wrap">' + sectionHTML(true) + '</div>';
      own.appendChild(tp.content);
      anchor.parentNode.insertBefore(own, anchor);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { build(); } catch (e) { /* 원래대로 */ } });
    else build();
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/notice_cutoff.js ===== */
  add('notice_cutoff', function () {
/* 다모아플라워 상품 페이지 '주문 안내' 당일 마감 문구 (v1.0.12, PM 결정 — 당일 배송 마감 저녁 7시)
 * 하는 일
 *  - /shop/item.php 의 테마 고정 '주문 안내'(.gt-notice, 호스팅 업체가 박아 둔 것이라 관리자 칸 없음) 중
 *    제목(.gt-notice__tit)에 '9시'가 들어 있는 줄 하나만 글을 바꾼다. 다른 줄·아이콘·디자인(<b> 굵게 방식)은 그대로.
 *      제목: <b>저녁 7시</b> 이후 주문은 <b>다음 날 배송</b>됩니다.
 *      설명: 평일 저녁 7시 이후 주문은 다음 날 오전 중, 주말·공휴일은 다음 날 오후 1시 전후에 배송됩니다.
 *  - 근거: 사실표 당일 마감 저녁 7시, 19시 이후 평일 다음 날 오전 중 / 주말·공휴일 다음 날 오후 1시 전후(PM 확정).
 *  - 깜빡임: 이 안내는 상품정보 탭 안 아래쪽(첫 화면 밖)이라 숨김 CSS 를 쓰지 않는다 → 스크립트가 실패해도 원래 글이 그대로 보임.
 *  - 휴대폰·PC 같은 마크업. 두 번 실행되어도 한 번만 바뀜('9시'가 없어지므로).
 * 오류가 나면 아무것도 하지 않는다(테마 원래 글 그대로).
 */
(function () {
  'use strict';
  try {
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    var TIT = '<b>저녁 7시</b> 이후 주문은 <b>다음 날 배송</b>됩니다.';
    var DSC = '평일 저녁 7시 이후 주문은 다음 날 오전 중, 주말·공휴일은 다음 날 오후 1시 전후에 배송됩니다.';
    var tits = document.querySelectorAll('.gt-notice .gt-notice__row .gt-notice__tit');
    for (var i = 0; i < tits.length; i++) {
      var t = tits[i];
      if ((t.textContent || '').indexOf('9시') === -1) continue;
      var row = t.closest ? t.closest('.gt-notice__row') : t.parentNode && t.parentNode.parentNode;
      if (!row) continue;
      t.innerHTML = TIT;
      var d = row.querySelector('.gt-notice__dsc');
      if (d) d.textContent = DSC;
      row.setAttribute('data-dmf-notice', 'cutoff7');
    }
  } catch (e) { /* 무시 — 원래 글 그대로 */ }
})();

  });

  /* ===== src/order_summary_sync.js ===== */
  add('order_summary_sync', function () {
/* 다모아플라워 주문서 위쪽 요약(배송비·총계)을 아래쪽 실제 금액과 맞추기 (v1.0.19, PM 12-09 "고쳐줘")
 * 배경: 주문서(/shop/orderform.php)에서 받는 분 주소를 넣어 추가 배송비(도서산간 등)가 붙으면, 테마는 아래쪽 결제 정보
 *       '추가배송비'(#od_send_cost2)와 '총 주문금액'(#od_tot_price)만 바꾸고, 상품 카드 아래 위쪽 요약
 *       (휴대폰 #m_sod_bsk_tot / PC #sod_bsk_tot 의 '배송비'·'총계' #ct_tot_price)은 처음 값(배송비 0원·총계 95,000원)으로 남겼다.
 *       손님이 위아래 금액이 달라 헷갈리므로, 위쪽 요약의 글자만 아래쪽 실제 값과 같게 바꾼다.
 * 하는 일
 *  - 위쪽 '총계' 숫자 = 아래쪽 '총 주문금액' 표시 숫자 그대로(쿠폰 할인·추가 배송비가 이미 들어간 테마 계산 결과를 읽기만 함).
 *  - 위쪽 '배송비' 숫자 = 처음 화면에 찍힌 위쪽 배송비(서버가 계산한 기본 배송비) + 숨은 칸 od_send_cost2(테마가 받은 추가 배송비).
 *  - 숫자 부분만 바꾸고 '원'·'점' 같은 글자, 글꼴·색·자리 등 디자인은 기존 칸 그대로 둔다.
 * 감시 방식 = MutationObserver(아래쪽 두 칸 + 위쪽 두 칸의 글자 변화). 이유:
 *  - 테마 함수(calculate_sendcost·calculate_order_price·쿠폰 적용) 뒤에 붙이는 방식은 테마 전역 함수를 바꿔 끼워야 하고,
 *    우리 코드에 오류가 나면 결제 금액 계산 자체를 멈출 수 있다. 감시 방식은 테마 함수를 건드리지 않는다.
 *  - 주소 찾기·우편번호 직접 입력·쿠폰·우리 되살리기(checkout_choice·karrot_pay 의 calculate_sendcost) 어느 경로든
 *    아래쪽 글자가 바뀌기만 하면 따라간다. 테마가 상품 쿠폰 적용 때 위쪽 총계를 다시 쓰면 위쪽 감시로 다시 맞춘다.
 *  - 바꿀 값이 이미 같으면 쓰지 않으므로 감시가 되풀이되지 않는다.
 * 절대 안 하는 것: od_price·od_send_cost2·good_mny 등 숨은 입력값과 실제 결제 금액은 바꾸지 않는다(화면 글자만).
 * 요소를 못 찾거나 숫자를 못 읽으면 아무것도 하지 않는다(원래 화면 그대로). 두 번 실행되어도 한 번만.
 * 시험용 기록: window.__dmfOssLog (맞춘 횟수·마지막 값)
 */
(function () {
  'use strict';
  try {
    if (window.__dmfOss) return;
    var path = (location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/orderform.php') === -1) return;
    var f = document.forms.forderform;
    if (!f || !f.od_send_cost2 || typeof window.MutationObserver !== 'function') return;

    var top = document.getElementById('m_sod_bsk_tot') || document.getElementById('sod_bsk_tot');
    var topTot = document.getElementById('ct_tot_price');
    var topDvr = top && top.querySelector('.sod_bsk_dvr strong');
    var botTotBox = document.getElementById('od_tot_price');
    var botTot = botTotBox && (botTotBox.querySelector('.print_price') || botTotBox);
    var botSend2 = document.getElementById('od_send_cost2');
    if (!top || !topTot || !topDvr || !botTot || !top.contains(topTot)) return;

    var numOf = function (s) {
      var m = /\d[\d,]*/.exec(s || '');
      return m ? parseInt(m[0].replace(/,/g, ''), 10) : NaN;
    };
    var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
    // 칸 안 첫 숫자 글자만 바꿈(뒤 '원' 등은 그대로). 이미 같으면 쓰지 않음.
    var setNum = function (el, n) {
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), t;
      while ((t = w.nextNode())) {
        var m = /\d[\d,]*/.exec(t.nodeValue);
        if (!m) continue;
        var s = fmt(n);
        if (m[0] === s) return false;
        t.nodeValue = t.nodeValue.slice(0, m.index) + s + t.nodeValue.slice(m.index + m[0].length);
        return true;
      }
      return false;
    };

    var baseDvr = numOf(topDvr.textContent); // 처음 화면의 위쪽 배송비(기본 배송비)
    if (isNaN(baseDvr) || isNaN(numOf(topTot.textContent))) return;
    window.__dmfOss = true;
    var log = window.__dmfOssLog = { base: baseDvr, n: 0, last: null };

    var sync = function () {
      try {
        var send2 = parseInt(f.od_send_cost2.value, 10);
        var tot = numOf(botTot.textContent);
        if (isNaN(send2) || send2 < 0 || isNaN(tot) || tot < 0) return;
        var a = setNum(topDvr, baseDvr + send2);
        var b = setNum(topTot, tot);
        if (a || b) { log.n++; log.last = { dvr: baseDvr + send2, tot: tot }; }
      } catch (e) { /* 원래 화면 그대로 */ }
    };

    var mo = new MutationObserver(sync);
    var opt = { childList: true, characterData: true, subtree: true };
    mo.observe(botTotBox, opt);
    if (botSend2) mo.observe(botSend2, opt);
    mo.observe(topTot, opt);
    mo.observe(topDvr, opt);
    sync(); // 처음(되살리기 등으로 이미 바뀐 경우 대비)
  } catch (e) { /* 원래 화면 그대로 */ }
})();

  });

  /* ===== src/room_ask.js ===== */
  add('room_ask', function () {
/* 다모아플라워 주문서 — 전화 주문 링크(po)의 층·호실·홀 따로 묻기 (v1.0.29, PM 12-24)
 * 왜: 전화 주문 링크는 상세주소 칸에 장소 이름을 미리 넣는다. 그러면 테마의 '상세주소 필수' 검사가 통과되어,
 *     손님이 호실·홀을 안 적고 넘어간다(기사는 호실·홀과 이름을 보고 놓음, 사실표 F15·F67).
 * 하는 일(karrot_pay.js 가 전화 주문서를 채운 뒤 window.__dmfRoomAsk(form, 장소이름, 상품코드) 로 부른다. 그 밖의 주문서에는 아무 일도 없음)
 *  1) 주소 칸 바로 아래에 '층·호실·홀을 적어 주세요 (필수)' 칸을 넣는다(모르면 손님이 '모름'이라고 적으면 됨 — '모르겠습니다' 버튼은 PM 12-24에 뺌).
 *  2) 적으면 상세주소가 "장소 이름 3호실" 이 된다.
 *  3) 비어 있으면 결제 버튼을 막고 이 자리로 옮긴다.
 *  손님이 주소를 다른 곳으로 바꿨으면(상세주소가 장소 이름으로 시작하지 않으면) 묻지 않고 원래 검사에 맡긴다.
 *  통화에서 호실까지 들은 주문(장소 이름에 이미 있음)에는 나타나지 않는다.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfRoomAsk) return;
    // '홀'은 넣지 않는다 — '○○웨딩홀'처럼 장소 이름일 때가 많다(그러면 칸이 안 나옴)
    var ROOM_RE = /\d+\s*(호|층|관)|특\s*\d*\s*호?실|\d+\s*빈소/;
    // 문구는 장례식·결혼식·개업·전시 공통(PM 12-24). 예시만 근조(B)·축하(C)로 다르다
    var TEXT = {
      title: '층·호실·홀을 적어 주세요',
      help: '적어 주신 위치와 받으시는 분 이름을 보고 화환을 놓아 드립니다.',
      error: '층·호실·홀을 적어 주세요.'
    };
    var PH = { B: '예: 3호실, 특1호실', C: '예: 3층 그랜드볼룸, 2층 201호' };

    window.__dmfRoomAsk = function (form, place, itId) {
      var a2 = form && form.od_b_addr2;
      place = String(place || '').trim();
      if (!a2 || !place || document.getElementById('dmf-rm')) return false;
      var ph = PH[String(itId || '').charAt(0).toUpperCase()];
      if (!ph || ROOM_RE.test(place)) return false;
      var wrap = document.getElementById('sod_frm_addr') || a2.parentNode;
      if (!wrap || !wrap.contains(a2)) return false;

      addStyle();
      var box = document.createElement('div');
      box.id = 'dmf-rm';
      box.className = 'dmf-rm';
      var title = document.createElement('label');
      title.className = 'dmf-rm-title';
      title.setAttribute('for', 'dmf-rm-input');
      title.textContent = TEXT.title;
      var req = document.createElement('span');
      req.className = 'dmf-rm-req';
      req.textContent = ' (필수)';
      title.appendChild(req);
      var input = document.createElement('input'); // name 없음 = 서버로 따로 안 보냄(상세주소에 합침)
      input.type = 'text';
      input.id = 'dmf-rm-input';
      input.className = 'dmf-rm-input';
      input.maxLength = 30;
      input.placeholder = ph;
      input.autocomplete = 'off';
      input.setAttribute('aria-describedby', 'dmf-rm-err');
      var err = document.createElement('p');
      err.className = 'dmf-rm-err';
      err.id = 'dmf-rm-err';
      err.setAttribute('role', 'alert');
      err.textContent = TEXT.error;
      var help = document.createElement('p');
      help.className = 'dmf-rm-help';
      help.textContent = TEXT.help;
      [title, input, err, help].forEach(function (el) { box.appendChild(el); });
      wrap.appendChild(box);

      function ours() { return String(a2.value || '').trim().indexOf(place) === 0; }
      function rest() { return String(a2.value || '').trim().slice(place.length).trim(); }
      function paint() {
        box.style.display = ours() ? '' : 'none';
      }
      function sync() { // 칸 → 상세주소
        if (!ours()) { paint(); return; }
        var v = input.value.trim();
        a2.value = place + (v ? ' ' + v : '');
        if (v) box.className = 'dmf-rm';
        paint();
      }
      function read() { // 상세주소 → 칸(카카오 왕복으로 되살아난 값, 손님이 상세주소에 직접 적은 값)
        if (ours()) {
          var r = rest();
          input.value = r.slice(0, 30);
          if (r) box.className = 'dmf-rm';
        }
        paint();
      }
      read();
      input.addEventListener('input', sync);
      input.addEventListener('change', sync);
      a2.addEventListener('input', read);
      a2.addEventListener('change', read);

      // 결제 버튼: 원래 검사보다 먼저(문서 캡처 단계). 주소 검색으로 값이 이벤트 없이 바뀌었을 수 있어 지금 값으로 본다
      document.addEventListener('click', function (e) {
        var t = e.target;
        if (!(t && t.closest && t.closest('[onclick*="pay_approval"], [onclick*="forderform_check"]'))) return;
        paint();
        if (!ours() || rest()) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        box.className = 'dmf-rm dmf-rm-invalid';
        try { box.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e2) { box.scrollIntoView(); }
        try { input.focus({ preventScroll: true }); } catch (e3) { /* 무시 */ }
      }, true);
      return true;
    };

    function addStyle() {
      if (document.getElementById('dmf-rm-style')) return;
      var css = [
        '.dmf-rm{box-sizing:border-box;margin:10px 0 0;padding:14px;border:1px solid var(--main-color,#e07a5f);border-radius:8px;background:#fff;text-align:left}',
        '.dmf-rm-title{display:block;margin:0 0 8px;font-size:15px;font-weight:700;color:#333;line-height:1.4}',
        '.dmf-rm-req{font-weight:400;color:#888;font-size:12px}',
        '.dmf-rm .dmf-rm-input{display:block;box-sizing:border-box;width:100%;height:44px;margin:0;padding:0 12px;border:1px solid #ddd;border-radius:6px;background:#fff;color:#333;font-family:inherit;font-size:16px}',
        '.dmf-rm-err{display:none;margin:6px 0 0;font-size:13px;font-weight:700;color:#d93025;line-height:1.4}',
        '.dmf-rm-invalid .dmf-rm-err{display:block}',
        '.dmf-rm-invalid,.dmf-rm-invalid .dmf-rm-input{border-color:#d93025}',
        '.dmf-rm-help{margin:8px 0 0;font-size:12px;color:#666;line-height:1.4;word-break:keep-all}'
      ].join('\n');
      var st = document.createElement('style');
      st.id = 'dmf-rm-style';
      st.appendChild(document.createTextNode(css));
      (document.head || document.documentElement).appendChild(st);
    }
  } catch (e) { /* 어떤 경우에도 주문서를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/karrot_pay.js ===== */
  add('karrot_pay', function () {
/* 다모아플라워 당근 채팅 주문 → 사이트 결제 '미리 채운 주문서' (v1.0.16, PM 12-08 "네, 시작해")
 * v1.0.26(PM 12-18): 070 전화 주문도 같은 길을 쓴다 — 주소 구분값 po=<토큰>(당근 kc 와 따로). 다른 점(아래 CH.po):
 *   탭 기록 'dmf_po_v1'(24시간, 서버가 링크 24시간·결제 1번을 따로 막음), 서버 GET <API_PO><토큰>(/karrot/po/),
 *   당근 손님 표시·당근 특별가 K 상품 이동 없음(karrot_ref 는 kc·dmf_kc_v1 만 봄), 결제수단을 고르지 않음(카드·무통장 모두),
 *   카카오 가입 쿠폰 블록 그대로, 로그인 화면 손대지 않음(비회원은 로더가 로그인 화면을 건너뜀). 주문자 이름·받는 분은 서버가 주지 않음(통화로 안 받음).
 *   주문서 채우기는 카카오 왕복 되살리기(checkout_choice) 다음 차례에 한다(같은 토큰으로 이미 채웠으면 빈 칸만).
 *   주소의 po 는 관리자 칸 로더 한 줄이 분석 도구보다 먼저 지우고 window.__dmfPo0 에 맡긴다(없으면 여기서 지움).
 *   주문 완료 때 first_touch 가 /ft 에 이 토큰을 같이 보내 서버가 토큰과 주문번호를 잇는다.
 * 손님이 문자로 받은 주소(/shop/item.php?it_id=…&kc=<토큰>)를 열면:
 *  1) 상품 페이지: kc 를 탭 sessionStorage('dmf_kc_v1', 2시간)에 맡기고 주소에서 kc 를 지운다(공유·추적 코드에 남지 않게, 당근 픽셀보다 먼저 실행).
 *     우리 서버(GET <API><토큰>)에서 주문 내용을 받아, 상품이 맞으면 원래 '바로구매' 버튼을 한 번 누른다(같은 탭·같은 토큰 1번).
 *     상품이 다르면 맞는 상품 주소로 옮긴다. 만료·결제됨·못 읽음이면 안내 한 줄만 보이고 아무것도 누르지 않는다.
 *  2) 로그인 화면(주문서로 가는 길): 카카오 가입 쿠폰 블록을 숨기고 '비회원 바로구매' 위에 안내 한 줄. 동의 칸은 손님이 직접 누른다.
 *     v1.0.16b: 아이디 로그인 폼(hidden url)과 카카오·네이버 링크(url=)의 돌아갈 주문서 주소에 kc=<토큰> 을 붙인다.
 *     v1.0.17: 누르거나 제출하는 순간에만 붙이고 곧바로 되돌린다(화면이 열릴 때는 링크·숨은 칸에 토큰 없음).
 *     로그인 뒤 새 탭·팝업 뒤 창으로 돌아와 탭 기록이 없어도 주소의 kc 로 채우게(소셜은 url 값이 OAuth 왕복 동안 서버 세션에 실려 돌아옴).
 *  3) 주문서: 주소에 kc 가 있으면(로그인 뒤 복귀) 탭에 맡기고 주소에서 지운다. 다시 서버에서 받아 장바구니 상품이 같을 때만 칸을 채운다 —
 *     희망배송일·시간(또는 즉시배송), 리본 오른쪽(문구)·왼쪽(보내는 분), 받는 분 이름(결혼식은 신랑측·신부측 버튼을 대신 누름 →
 *     wedding_side 가 이름 앞에 붙임, 결혼식 아닌 축하는 '결혼식 아님'), 받는 분 전화번호(비어 있을 때만, 당근 양식에 칸이 없어 주문자 번호),
 *     받는 분 주소(우편번호·주소·상세), 주문자 이름·휴대폰(비어 있을 때만),
 *     결제수단 신용카드. 주소를 넣은 뒤 테마의 추가 배송비 계산(calculate_sendcost)을 부른다.
 *     비밀번호·이메일·개인정보 동의·결제는 손님이 직접 한다. 칸을 채운 뒤 맨 위에 안내 한 줄.
 *     v1.0.16b: 같은 토큰으로 한 번 채운 뒤 다시 열리면(새로 고침·뒤로 가기·로그인 왕복) 브라우저가 값을 되살렸으면 빈 칸만 채우고
 *     신랑측·신부측·즉시배송·결제수단은 건드리지 않는다(손님이 바꾼 값 유지). 배송비는 지금 칸의 우편번호로 다시 계산만 한다.
 *     되살린 값이 하나도 없으면(새 페이지) 처음처럼 다 채운다.
 *  4) 주문 완료 화면(orderinquiryview): 맡긴 kc 를 지운다.
 * 손님 정보는 저장하지 않는다(탭 sessionStorage 에는 토큰·상품코드·시각만). 서버 주소는 window.__DMF_KC_API 로 바꿀 수 있다(시험용).
 * 요소를 못 찾거나 오류면 아무것도 하지 않는다(원래 주문 흐름 그대로). 시험용 기록 window.__dmfKcLog.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfKc) return;
    window.__dmfKc = true;
    var TOKEN_RE = /^[A-Za-z0-9_-]{22,64}$/;
    // 채널: kc = 당근 채팅(v1.0.16~), po = 070 전화 주문(v1.0.26). 탭 기록·서버 주소·안내 글이 다르다.
    var CH = {
      kc: { name: 'kc', key: 'dmf_kc_v1', ttl: 2 * 60 * 60 * 1000, api: window.__DMF_KC_API || 'https://kakao-bot.viewcorelab.com/karrot/order/' },
      po: { name: 'po', key: 'dmf_po_v1', ttl: 24 * 60 * 60 * 1000, api: window.__DMF_PO_API || 'https://kakao-bot.viewcorelab.com/karrot/po/' }
    };
    var ch = CH.kc; // 지금 다루는 채널(아래에서 정함). 당근 코드는 이 값 그대로
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    var klog = window.__dmfKcLog = window.__dmfKcLog || [];
    var SS = null;
    try { SS = window.sessionStorage; } catch (e) { /* 없음 */ }

    var TEXT = {
      loading: '당근 채팅에서 주문하신 내용으로 주문서를 준비하고 있습니다.',
      gone: '이 결제 주소는 이미 결제되었거나 48시간이 지나 쓸 수 없습니다. 당근 채팅으로 말씀해 주시면 다시 안내드리겠습니다.',
      fail: '주문 내용을 불러오지 못했습니다. 잠시 뒤 문자 속 주소를 다시 눌러 주세요.',
      login: '회원가입 없이 바로 결제하실 수 있습니다. 아래 개인정보 수집에 동의하신 뒤 비회원으로 구매해 주세요.',
      filledGuest: '당근 채팅에서 받은 주문 내용을 미리 채웠습니다. 내용을 확인하시고 맨 아래에서 개인정보 수집에 동의하신 뒤 카드로 결제해 주세요.', // v1.0.18 PM 12-09 승인
      filledMember: '당근 채팅에서 받은 주문 내용을 미리 채웠습니다. 내용을 확인하시고 맨 아래에서 카드로 결제해 주세요.' // v1.0.18: 회원은 동의 칸 없음
    };
    var TEXT_PO = { // v1.0.26 전화 주문(PM 12-18) — 손님안내문구 목록 사실표 후보 W1~W4
      loading: '전화로 말씀해 주신 주문 내용으로 주문서를 준비하고 있습니다.',
      gone: '이 주문서 주소는 이미 결제되었거나 24시간이 지나 쓸 수 없습니다. 전화나 카카오톡으로 말씀해 주시면 다시 안내드리겠습니다.',
      fail: '주문 내용을 불러오지 못했습니다. 잠시 뒤 받으신 주소를 다시 눌러 주세요.',
      filledGuest: '전화로 말씀해 주신 주문 내용을 미리 채웠습니다. 남은 칸을 적고 내용을 확인하신 뒤 맨 아래에서 결제 방법을 골라 결제해 주세요.',
      filledMember: '전화로 말씀해 주신 주문 내용을 미리 채웠습니다. 남은 칸을 적고 내용을 확인하신 뒤 결제해 주세요.'
    };

    function ssGetOf(c) {
      try {
        var v = SS ? JSON.parse(SS.getItem(c.key) || 'null') : null;
        if (!v || !TOKEN_RE.test(v.t || '') || Date.now() - (v.ts || 0) > c.ttl) return null;
        return v;
      } catch (e) { return null; }
    }
    function ssGet() { return ssGetOf(ch); }
    function ssSet(v) { try { if (SS) SS.setItem(ch.key, JSON.stringify(v)); } catch (e) { /* 무시 */ } }
    function ssDel() { try { if (SS) SS.removeItem(ch.key); } catch (e) { /* 무시 */ } }
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      // 관리자 '추가 script' 맨 위 한 줄이 분석 도구보다 먼저 주소에서 kc·po 를 지우고 window.__dmfKc0·__dmfPo0 에 맡겨 둔다
      if (!m) {
        if (name === 'kc' && typeof window.__dmfKc0 === 'string') return window.__dmfKc0;
        if (name === 'po' && typeof window.__dmfPo0 === 'string') return window.__dmfPo0;
        return '';
      }
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function kb(id) { return window.__dmfK ? window.__dmfK.base(id) : String(id || '').replace(/^([BC]\d{3})K$/, '$1'); } // v1.0.18 당근 특별가 K = 원본 짝
    function dec(v) { // 한두 번 인코딩된 주소 풀기
      v = v || '';
      for (var i = 0; i < 2 && /%[0-9A-Fa-f]{2}/.test(v); i++) { try { v = decodeURIComponent(v); } catch (e) { break; } }
      return v;
    }
    function dropParam(name) {
      try {
        var q = (location.search || '').replace(/^\?/, '').split('&').filter(function (p) { return p && p.split('=')[0] !== name; });
        history.replaceState(history.state, '', location.pathname + (q.length ? '?' + q.join('&') : '') + location.hash);
      } catch (e) { /* 무시 */ }
    }
    function fetchOrder(tok, cb) {
      var done = false;
      function fin(err, data) { if (done) return; done = true; cb(err, data); }
      try {
        var x = new XMLHttpRequest();
        x.open('GET', ch.api + encodeURIComponent(tok), true);
        x.timeout = 8000;
        x.onload = function () {
          var d = null;
          try { d = JSON.parse(x.responseText || 'null'); } catch (e) { d = null; }
          if (x.status === 200 && d && d.ok) fin(null, d);
          else fin(x.status === 404 || x.status === 410 ? 'gone' : 'fail');
        };
        x.onerror = function () { fin('fail'); };
        x.ontimeout = function () { fin('fail'); };
        x.send();
      } catch (e) { fin('fail'); }
    }
    function addStyle() {
      if (document.getElementById('dmf-kc-style')) return;
      var css = [
        '.dmf-kc-note{box-sizing:border-box;margin:12px 16px;padding:12px 14px;border:1px solid #eee;border-left:4px solid var(--main-color,#e07a5f);border-radius:8px;background:#fff;color:#333;font-size:14px;line-height:1.5;text-align:left;word-break:keep-all}',
        '.dmf-kc-note.dmf-kc-warn{border-left-color:#d93025}',
        'form[name="forderform"] .dmf-kc-note{margin:0 0 16px}',
        'html.dmf-kc #gw_login .dmf-co,html.dmf-kc #gw_login .dmf-or{display:none !important}'
      ].join('\n');
      var st = document.createElement('style');
      st.id = 'dmf-kc-style';
      st.appendChild(document.createTextNode(css));
      (document.head || document.documentElement).appendChild(st);
    }
    function note(text, warn, where, before) {
      addStyle();
      var old = document.getElementById('dmf-kc-note');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var p = document.createElement('div');
      p.id = 'dmf-kc-note';
      p.className = 'dmf-kc-note' + (warn ? ' dmf-kc-warn' : '');
      p.setAttribute('role', warn ? 'alert' : 'status');
      p.textContent = text;
      var box = where || document.getElementById('sit') || document.getElementById('container') || document.body;
      if (!box) return;
      box.insertBefore(p, before || box.firstChild);
    }
    function fire(el, type) {
      try { el.dispatchEvent(new Event(type, { bubbles: true })); } catch (e) {
        try { var ev = document.createEvent('HTMLEvents'); ev.initEvent(type, true, false); el.dispatchEvent(ev); } catch (e2) { /* 무시 */ }
      }
    }
    function setVal(el, v, onlyEmpty) {
      if (!el || v == null || v === '') return false;
      if (onlyEmpty && el.value) return false;
      el.value = String(v);
      fire(el, 'input'); fire(el, 'change');
      return true;
    }

    /* ---------- 1) 상품 페이지 ---------- */
    if (path.indexOf('/shop/item.php') !== -1) {
      var kc = getParam('kc');
      if (!kc) { // v1.0.26: 전화 주문 po(kc 가 있으면 당근이 먼저)
        kc = getParam('po');
        if (!kc) return;
        ch = CH.po;
        TEXT = TEXT_PO;
      }
      dropParam(ch.name);
      if (!TOKEN_RE.test(kc)) return;
      var itId = getParam('it_id');
      var prev = ssGet();
      var went = prev && prev.t === kc && prev.went;
      ssSet({ t: kc, it: itId, ts: prev && prev.t === kc ? prev.ts : Date.now(), went: !!went });
      if (went) { klog.push('item:already'); return; } // 같은 탭에서 이미 바로구매를 눌렀으면 다시 안 누름(뒤로 가기)
      note(TEXT.loading, false);
      fetchOrder(kc, function (err, d) {
        if (err) {
          klog.push('item:' + err);
          if (err === 'gone') ssDel();
          note(err === 'gone' ? TEXT.gone : TEXT.fail, true);
          return;
        }
        if (d.it_id && kb(d.it_id) !== kb(itId)) { // 문자 주소의 상품과 주문 상품이 다르면 맞는 상품으로(v1.0.18: B203 과 당근 특별가 B203K 는 같은 상품으로 봄 — 로더가 당근 손님을 K 로 옮기므로 되돌리면 맴돎)
          klog.push('item:redirect');
          location.replace('/shop/item.php?it_id=' + encodeURIComponent(d.it_id) + '&' + ch.name + '=' + encodeURIComponent(kc));
          return;
        }
        var form = document.forms.fitem;
        var btn = form ? form.querySelector('button.sit_btn_buy, input.sit_btn_buy') : null;
        if (!form || !btn) { klog.push('item:nobtn'); note(TEXT.fail, true); return; }
        var s = ssGet() || { t: kc, it: itId, ts: Date.now() };
        s.went = true;
        ssSet(s);
        klog.push('item:buy');
        btn.click();
      });
      return;
    }

    /* ---------- 2) 로그인 화면(주문서로 가는 길) — 당근만(v1.0.26 전화 po 는 손대지 않음) ---------- */
    if (path.indexOf('/bbs/login.php') !== -1) {
      if (getParam('provider')) return; // 소셜 로그인 처리 중 화면은 건드리지 않음
      var lurl = dec(getParam('url'));
      if (!/orderform\.php/i.test(lurl)) return;
      var ls = ssGet();
      // 돌아갈 주소에 kc 가 실려 온 경우(새 탭·PC 팝업 뒤 창). 관리자 칸 맨 위 한 줄이 url 값 안의 kc 를 먼저 지웠으면 window.__dmfKc0 에 있음
      var lk = /[?&]kc=([A-Za-z0-9_-]{22,64})(?:&|#|$)/.exec(lurl);
      var lt = lk ? lk[1] : (typeof window.__dmfKc0 === 'string' && TOKEN_RE.test(window.__dmfKc0) ? window.__dmfKc0 : '');
      if (lt && (!ls || ls.t !== lt)) { ls = { t: lt, it: '', ts: Date.now(), went: true }; ssSet(ls); }
      if (!ls) return;
      document.documentElement.className += ' dmf-kc';
      addStyle();
      var guest = document.getElementById('mb_login_od_wr');
      if (guest) note(TEXT.login, false, guest, guest.firstChild);
      klog.push('login:note');
      // 돌아갈 주소에 kc 붙이기: 아이디 로그인 hidden url + 카카오·네이버 링크(테마 원래 링크·login_fix 대신 버튼 모두)
      var withKc = function (u) {
        if (!/orderform\.php/i.test(u) || /[?&]kc=/.test(u)) return u;
        var h = u.indexOf('#');
        var hash = h >= 0 ? u.slice(h) : '';
        var b = h >= 0 ? u.slice(0, h) : u;
        return b + (b.indexOf('?') >= 0 ? '&' : '?') + 'kc=' + encodeURIComponent(ls.t) + hash;
      };
      // 누르거나 제출하는 순간에만 붙이고, 그 클릭·제출 처리가 끝나면(다음 차례) 원래 값으로 되돌린다.
      // 화면에는 토큰이 남지 않는다(Clarity 화면 기록 대비). 테마 PC 팝업(.sns-wrap 위임, 거품 단계에서 href 를 읽어 window.open)·
      // 휴대폰 링크 이동(기본 동작)·login_fix 대신 버튼(orig.click())·'주문 계속하기' 기억(카카오 링크 캡처 리스너가 form.url.value 를 읽음)은
      // 모두 이 문서 캡처 단계 뒤, 같은 처리 안에서 값을 읽는다.
      // 서버가 받은 url 값에 kc 가 있었으면(새 탭·PC 팝업 뒤 창) 숨은 칸·소셜 링크에 토큰이 찍혀 온다 → 화면에서는 먼저 지움
      // (관리자 칸 맨 위 한 줄이 화면이 그려질 때 이미 지움. 이 정리는 그 한 줄이 없을 때를 위한 것)
      var noKc = function (u) {
        var h = u.indexOf('#');
        var hash = h >= 0 ? u.slice(h) : '';
        var b = h >= 0 ? u.slice(0, h) : u;
        var j = b.indexOf('?');
        if (j < 0) return u;
        var qs = b.slice(j + 1).split('&').filter(function (x) { return x && x.split('=')[0] !== 'kc'; });
        return b.slice(0, j) + (qs.length ? '?' + qs.join('&') : '') + hash;
      };
      try {
        var sf = document.forms.flogin;
        if (sf && sf.url && /kc=/.test(dec(sf.url.value))) sf.url.value = encodeURIComponent(noKc(dec(sf.url.value)));
        var sa = document.querySelectorAll('a[href*="provider="]');
        for (var si = 0; si < sa.length; si++) {
          var sh = sa[si].getAttribute('href') || '';
          var sm = /([?&]url=)([^&#]*)/.exec(sh);
          if (sm && /kc=/.test(dec(sm[2]))) sa[si].setAttribute('href', sh.slice(0, sm.index) + sm[1] + encodeURIComponent(noKc(dec(sm[2]))) + sh.slice(sm.index + sm[0].length));
        }
      } catch (e) { /* 무시 */ }
      var undo = [];
      var restore = function () {
        for (var i = 0; i < undo.length; i++) { try { undo[i](); } catch (e) { /* 무시 */ } }
        undo = [];
      };
      var patchLinks = function () {
        var n = 0;
        try {
          var lf = document.forms.flogin;
          if (lf && lf.url && lf.url.value) {
            var v0 = lf.url.value;
            var v1 = dec(v0);
            var v2 = withKc(v1);
            if (v2 !== v1) {
              lf.url.value = encodeURIComponent(v2);
              undo.push(function () { lf.url.value = v0; });
              n++;
            }
          }
          var as = document.querySelectorAll('a[href*="provider="]');
          for (var i = 0; i < as.length; i++) {
            var href = as[i].getAttribute('href') || '';
            var m = /([?&]url=)([^&#]*)/.exec(href);
            if (!m) continue;
            var u1 = dec(m[2]);
            var u2 = withKc(u1);
            if (u2 === u1) continue;
            as[i].setAttribute('href', href.slice(0, m.index) + m[1] + encodeURIComponent(u2) + href.slice(m.index + m[0].length));
            (function (a, h) { undo.push(function () { a.setAttribute('href', h); }); })(as[i], href);
            n++;
          }
        } catch (e) { /* 무시 */ }
        if (n) setTimeout(restore, 0);
        return n;
      };
      document.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest('a[href*="provider="]')) klog.push('login:kc-click' + patchLinks());
      }, true);
      document.addEventListener('submit', function (ev) {
        if (ev.target && ev.target.name === 'flogin') klog.push('login:kc-submit' + patchLinks());
      }, true);
      return;
    }

    /* ---------- 4) 주문 완료 ---------- */
    if (path.indexOf('/shop/orderinquiryview.php') !== -1) {
      // first_touch(먼저 실행)가 /ft 에 po 토큰을 실어 보낸 뒤 지운다
      if (getParam('od_id')) { ssDel(); try { if (SS) SS.removeItem(CH.po.key); } catch (e) { /* 무시 */ } }
      return;
    }

    /* ---------- 3) 주문서 ---------- */
    if (path.indexOf('/shop/orderform.php') === -1) return;
    var ukc = getParam('kc');
    if (ukc) { // 로그인 뒤 돌아온 주소(새 탭일 수 있음): 탭에 맡기고 주소에서 지움
      dropParam('kc');
      if (TOKEN_RE.test(ukc)) {
        var cur = ssGet();
        if (!cur || cur.t !== ukc) ssSet({ t: ukc, it: '', ts: Date.now(), went: true });
        klog.push('of:url-kc');
      }
    }
    var ukp = getParam('po');
    if (ukp) { // v1.0.26: 주소에 po 가 실려 온 경우(드묾 — 보통 탭 기록으로 옴)
      dropParam('po');
      if (TOKEN_RE.test(ukp)) {
        var curp = ssGetOf(CH.po);
        if (!curp || curp.t !== ukp) { try { if (SS) SS.setItem(CH.po.key, JSON.stringify({ t: ukp, it: '', ts: Date.now(), went: true })); } catch (e) { /* 무시 */ } }
        klog.push('of:url-po');
      }
    }
    var st = ssGet();
    var sp = ssGetOf(CH.po);
    // 둘 다 있으면 나중에 연 쪽(같은 탭에서 당근 주소와 전화 주소를 차례로 연 드문 경우)
    if (sp && (!st || (sp.ts || 0) > (st.ts || 0))) { ch = CH.po; TEXT = TEXT_PO; st = sp; }
    if (!st) return;
    var isPo = ch === CH.po;
    var f = document.forms.forderform;
    if (!f || !f.od_b_name) return;
    fetchOrder(st.t, function (err, d) {
      // 전화(po)는 카카오 왕복 되살리기(checkout_choice, DOMContentLoaded 다음 차례) 뒤에 채운다 — 되살린 값이 있으면 빈 칸만
      if (isPo) setTimeout(function () { try { fillOrder(err, d); } catch (e) { klog.push('of:po-err'); } }, 0);
      else fillOrder(err, d);
    });
    function fillOrder(err, d) {
      if (err) {
        klog.push('of:' + err);
        if (err === 'gone') ssDel();
        return; // 주문서는 그대로(손님이 직접 씀)
      }
      // 장바구니 상품이 주문 상품과 같을 때만(다른 상품을 담았으면 채우지 않음)
      var ids = f.querySelectorAll('input[name^="it_id["]');
      var same = ids.length === 1 && kb(ids[0].value) === kb(d.it_id); // v1.0.18: K 번호도 같은 상품
      if (!same) { klog.push('of:other-item'); return; }
      var rights = f.querySelectorAll('input[name^="rb_right_content["]');
      var lefts = f.querySelectorAll('input[name^="rb_left_content["]');
      var rR = rights.length === 1 ? rights[0] : null;
      var rL = lefts.length === 1 ? lefts[0] : null;
      // 이미 한 번 채웠고 브라우저가 칸 값을 되살렸으면 '빈 칸만' 모드(손님이 고친 값 유지)
      var kept = !!(f.od_b_name.value || (rR && rR.value) || (rL && rL.value) || (f.od_b_zip && f.od_b_zip.value) || (f.od_b_addr1 && f.od_b_addr1.value));
      var soft = !!(st.filled && kept);
      var r = { mode: soft ? 'empty-only' : 'full' };
      // 희망배송일·시간(빈 칸만 모드: 날짜도 즉시배송도 비어 있을 때만)
      var hopeEmpty = !(f.od_hope_now && f.od_hope_now.checked) && !(f.od_hope_date && f.od_hope_date.value);
      if (!soft || hopeEmpty) {
        if (d.hope_now && f.od_hope_now) {
          if (!f.od_hope_now.checked) f.od_hope_now.click();
          r.hope = 'now';
        } else {
          if (f.od_hope_now && f.od_hope_now.checked) f.od_hope_now.click();
          r.date = setVal(f.od_hope_date, d.hope_date);
        }
      }
      if (!d.hope_now && d.hope_time && f.od_hope_time && !(f.od_hope_now && f.od_hope_now.checked)
        && f.od_hope_time.querySelector('option[value="' + d.hope_time + '"]')) r.time = setVal(f.od_hope_time, d.hope_time, soft);
      // 리본
      if (rR) r.rbR = setVal(rR, d.rb_right, soft);
      if (rL) r.rbL = setVal(rL, d.rb_left, soft);
      // 주문자(회원이면 이미 차 있으므로 비어 있을 때만)
      r.odName = setVal(f.od_name, d.od_name, true);
      r.odHp = setVal(f.od_hp, d.od_hp, true);
      // 받는 분
      r.bName = setVal(f.od_b_name, d.b_name, soft);
      r.bHp = setVal(f.od_b_hp, d.b_hp, true); // 받는 분 전화번호(필수 칸) — 당근 양식엔 없어 주문자 번호, 손님이 바꿀 수 있음
      if (d.side) {
        var picked = document.querySelector('#dmf-ws .dmf-ws-btn[aria-checked="true"]');
        // 빈 칸만 모드: 손님이 이미 고른 쪽이 있거나 이름을 손님 값으로 둔 경우는 누르지 않음
        if (!soft || (!picked && r.bName)) {
          var sb = document.querySelector('#dmf-ws .dmf-ws-btn[data-side="' + d.side + '"]');
          if (sb) { sb.click(); r.side = d.side; }
        }
      }
      // 주소 + 추가 배송비 계산(테마 함수)
      var addrEmpty = !(f.od_b_zip && f.od_b_zip.value) && !(f.od_b_addr1 && f.od_b_addr1.value);
      if (d.zip && d.addr1 && (!soft || addrEmpty)) {
        setVal(f.od_b_zip, d.zip);
        setVal(f.od_b_addr1, d.addr1);
        setVal(f.od_b_addr2, d.addr2);
        if (f.od_b_addr3) f.od_b_addr3.value = d.addr3 || '';
        if (f.od_b_addr_jibeon) f.od_b_addr_jibeon.value = d.jibeon || 'R';
        r.addr = true;
      } else if (soft) {
        r.addr2 = setVal(f.od_b_addr2, d.addr2, true);
      }
      // v1.0.29: 장소 이름을 미리 넣은 전화 주문서는 층·호실·홀을 따로 묻는다(room_ask.js)
      if (isPo && d.addr2 && typeof window.__dmfRoomAsk === 'function') r.room = window.__dmfRoomAsk(f, d.addr2, d.it_id);
      // 배송비는 지금 칸의 우편번호로 다시 계산(되살린 주소·손님이 바꾼 주소 그대로, 값만 맞춤)
      var zipNow = f.od_b_zip && f.od_b_zip.value;
      try { if (zipNow && typeof window.calculate_sendcost === 'function') { window.calculate_sendcost(String(zipNow)); r.sendcost = true; } } catch (e) { /* 무시 */ }
      // 결제수단 신용카드(테마 클릭 처리로 결제 버튼도 바뀜) — 빈 칸만 모드에서는 손님 선택 유지
      var card = document.getElementById('od_settle_card');
      var anySettle = f.querySelector('input[name="od_settle_case"]:checked');
      if (!isPo && card && !card.checked && (!soft || !anySettle)) { card.click(); r.card = true; } // 전화(po)는 결제수단을 손님이 고름(카드·무통장)
      var member = typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member;
      var top = f.firstElementChild;
      note(member ? TEXT.filledMember : TEXT.filledGuest, false, f, top);
      var s2 = ssGet() || st;
      s2.filled = true;
      ssSet(s2);
      klog.push(isPo ? 'of:filled-po' : 'of:filled');
      klog.push(r);
    }
  } catch (e) { /* 어떤 경우에도 상품 페이지·주문서를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/checkout_choice.js ===== */
  add('checkout_choice', function () {
/* 다모아플라워 주문서 '카카오 가입 또는 비회원 구매' 고르기 블록 + 카카오 로그인 왕복 뒤 주문서 되살리기 (v1.0.18, PM 12-09)
 * 배경: 비회원이 바로구매·장바구니 '주문하기'를 누르면 로그인 화면이 먼저 떴다. v1.0.18 부터 관리자 칸 로더 인라인이 그 로그인 화면을
 *       그리기 전에 주문서로 바로 보낸다(로더 참고). 그래서 로그인 화면에 있던 '카카오 가입 / 비회원 동의'를 주문서 맨 아래에서 고른다.
 * 하는 일 (주문서 /shop/orderform.php, 비회원만 블록 표시 — 회원은 되살리기만)
 *  1) 결제 버튼 바로 위(휴대폰) / 왼쪽 단 맨 아래(PC — 결제 버튼이 있는 오른쪽 단은 폭이 좁음)에 블록:
 *     (가) 카카오로 가입하고 5,000원 쿠폰 받기(F22) — 누르면 지금 쓴 주문서 칸을 탭 sessionStorage 'dmf_of_save_v1'(30분)에 맡기고
 *         카카오 로그인으로 간다(휴대폰 같은 창 /bbs/login.php?provider=kakao&url=주문서, PC 테마와 같은 팝업 /plugin/social/popup.php).
 *         login_fix 의 가입완료 '주문 계속하기'도 주문서로 오게 'dmf_order_return_v1' 을 같이 적는다. 비밀번호는 맡기지 않는다.
 *     (나) 비회원으로 구매 — 고르면 [필수] 개인정보 수집·이용 동의 칸(미리 체크 안 함). '보기' = 로그인 화면 동의 창과 같은 글(그 화면에서 읽어 옴,
 *         비어 있으면 개인정보처리방침 링크).
 *     아무것도 안 고르거나 동의 전에 결제 버튼을 누르면 결제창을 열지 않고 블록으로 옮겨 안내한다.
 *     당근 손님(karrot_ref.js)에게는 (가)를 만들지 않고 (나)만, 동의 칸이 처음부터 보인다. 이미 회원이면 블록 없음.
 *  2) 주문서가 열릴 때 맡긴 칸이 있고(30분 안) 장바구니 상품이 같으면 칸을 다시 채우고(신랑측·신부측 버튼·즉시배송·결제수단·영수증 포함)
 *     추가 배송비를 다시 계산(calculate_sendcost)한 뒤 맡긴 것을 지운다. 상품이 다르면 상품별 칸(리본 등)은 빼고 채운다.
 *  3) AUTO_PWD(PM 12-09 켬, 일반·당근 비회원 모두): (나)를 고르면(당근 손님은 처음부터) 비밀번호 칸이 비어 있을 때 주문자 휴대폰 뒤 4자리를 넣고
 *     칸 아래 안내 한 줄. 휴대폰이 바뀌면 자동으로 넣은 값만 따라 바꾼다(손님이 고친 비밀번호는 그대로). 휴대폰이 비어 있으면 넣지 않는다.
 *  4) NOTE: 블록 안 한 줄 자리(비우면 안 보임). 나중 문구(예: 당근 손님 할인 안내)용.
 * 시험용: window.__DMF_NO_NAV 면 이동·팝업 대신 블록에 data-dmf-dest 를 적음. 기록 window.__dmfCkLog.
 * 요소를 못 찾으면 아무것도 하지 않는다(원래 주문서 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfCk) return;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    var SAVE_KEY = 'dmf_of_save_v1', SAVE_TTL = 30 * 60 * 1000;
    var SS = null;
    try { SS = window.sessionStorage; } catch (e) { /* 없음 */ }
    if (path.indexOf('/shop/orderinquiryview.php') !== -1) { try { SS.removeItem(SAVE_KEY); } catch (e) { /* 무시 */ } return; }
    if (path.indexOf('/shop/orderform.php') === -1) return;
    var f = document.forms.forderform;
    if (!f || !f.od_b_name) return;
    window.__dmfCk = true;

    var AUTO_PWD = true; // PM 12-09 켬 — (나)에서 비밀번호 칸이 비어 있으면 휴대폰 뒤 4자리(영숫자 3~20자 규칙 안)
    var NOTE = { all: '', karrot: '' }; // 블록 안 한 줄(비우면 안 보임). karrot = 당근 손님에게만
    var TEXT = {
      title: '결제 전에 하나를 골라 주세요',
      titleKarrot: '회원가입 없이 바로 결제하실 수 있습니다',
      kakaoA: '카카오로 가입하고 ', kakaoB: '5,000원 쿠폰', kakaoC: ' 받기',
      kakaoSub: '가입하면 바로 지급되어 이 주문 결제에서 쓰실 수 있습니다. 지금까지 쓰신 내용은 돌아오면 다시 채워 드립니다.',
      or: '또는',
      guest: '회원가입 없이 비회원으로 구매',
      guestSub: '비회원 주문에는 쿠폰을 쓰실 수 없습니다.',
      agree: '[필수] 비회원 구매 개인정보 수집·이용 동의',
      view: '보기', close: '닫기',
      termsEmpty: '자세한 내용은 개인정보처리방침에서 보실 수 있습니다.',
      termsLink: '개인정보처리방침 보기',
      errChoose: '카카오 가입 또는 비회원 구매 중 하나를 골라 주세요.',
      errAgree: '비회원 구매는 개인정보 수집·이용에 동의하셔야 결제하실 수 있습니다.',
      popup: '팝업이 막혀 카카오 로그인 창을 열지 못했습니다. 팝업을 허용한 뒤 다시 눌러 주세요.',
      restored: '카카오 로그인 전에 쓰신 주문 내용을 다시 채웠습니다. 내용을 확인하시고 결제해 주세요.',
      pwdNote: '휴대폰 번호 뒤 4자리로 넣어 두었습니다. 주문 조회 때 쓰입니다.'
    };
    var log = window.__dmfCkLog = window.__dmfCkLog || [];
    var member = typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member;
    var karrot = !!(window.__dmfKarrot && window.__dmfKarrot.is());
    // 휴대폰/PC 는 주문서 모양으로 판단(이 사이트는 PC 화면에서도 g5_is_mobile 이 "1" — 12-09 실측). PC 주문서 = #sod_frm.sod_frm_pc, 저장 주소에 /mobile/ 없음
    var mobile = !document.querySelector('#sod_frm.sod_frm_pc') && (/\/mobile\//.test(f.getAttribute('action') || '') || !!document.querySelector('#sod_frm.sod_frm_mobile'));

    function fire(el, type) {
      try { el.dispatchEvent(new Event(type, { bubbles: true })); } catch (e) {
        try { var ev = document.createEvent('HTMLEvents'); ev.initEvent(type, true, false); el.dispatchEvent(ev); } catch (e2) { /* 무시 */ }
      }
    }
    function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
    function itemIds() { var a = [], n = f.querySelectorAll('input[name^="it_id["]'); for (var i = 0; i < n.length; i++) a.push(n[i].value); return a.join(','); }

    /* ---------- 칸 맡기기·되살리기 ---------- */
    var KEEP_HIDDEN = { od_b_addr_jibeon: 1 };
    var SKIP_RE = /^(od_pwd|ad_sel_addr|ad_default|ad_subject|submitChecked)$/;
    function collect() {
      var out = {}, els = f.elements;
      for (var i = 0; i < els.length; i++) {
        var e = els[i], nm = e.name, t = (e.type || '').toLowerCase();
        if (!nm || SKIP_RE.test(nm) || /^(password|file|button|submit|reset|image)$/.test(t)) continue;
        if (t === 'hidden' && !KEEP_HIDDEN[nm]) continue;
        if (t === 'radio' || t === 'checkbox') { var o = out[nm] || (out[nm] = { c: [] }); if (e.checked) o.c.push(e.value); }
        else { var o2 = out[nm] || (out[nm] = { v: [] }); o2.v.push(e.value); }
      }
      var side = document.querySelector('#dmf-ws .dmf-ws-btn[aria-checked="true"]');
      return { v: 1, ts: Date.now(), items: itemIds(), f: out, side: side ? side.getAttribute('data-side') : '' };
    }
    function save() {
      try { SS.setItem(SAVE_KEY, JSON.stringify(collect())); return true; } catch (e) { return false; }
    }
    function drop() { try { SS.removeItem(SAVE_KEY); } catch (e) { /* 무시 */ } }
    function restore() {
      var s = null;
      try { s = JSON.parse(SS.getItem(SAVE_KEY) || 'null'); } catch (e) { s = null; }
      if (!s) return;
      drop(); // 한 번 보면 지움
      if (!s.f || typeof s.ts !== 'number' || Date.now() - s.ts > SAVE_TTL || Date.now() < s.ts) { log.push('restore:stale'); return; }
      var sameItems = s.items === itemIds();
      var els = f.elements, idx = {}, n = 0;
      for (var i = 0; i < els.length; i++) {
        var e = els[i], nm = e.name, t = (e.type || '').toLowerCase();
        if (!nm || !s.f.hasOwnProperty(nm)) continue;
        if (!sameItems && nm.indexOf('[') !== -1) continue; // 상품이 달라졌으면 상품별 칸(리본 등)은 안 채움
        if (t === 'hidden' && !KEEP_HIDDEN[nm]) continue;
        var d = s.f[nm];
        try {
          if ((t === 'radio' || t === 'checkbox') && d.c) {
            var want = d.c.indexOf(e.value) !== -1;
            if (t === 'radio' && !want) continue; // 라디오는 고른 것만 누름
            if (e.checked !== want) { e.click(); n++; }
          } else if (d.v) {
            var k = idx[nm] = (idx[nm] || 0);
            idx[nm] = k + 1;
            var v = d.v[k];
            if (v == null || v === '' || e.value === v) continue;
            e.value = v; fire(e, 'input'); fire(e, 'change'); n++;
          }
        } catch (e2) { /* 이 칸만 건너뜀 */ }
      }
      if (s.side) {
        var sb = document.querySelector('#dmf-ws .dmf-ws-btn[data-side="' + s.side + '"]');
        if (sb && sb.getAttribute('aria-checked') !== 'true') { sb.click(); n++; }
      }
      // 영수증: '필요 없음' 말고 다른 것을 골랐으면 접힌 줄을 펼침(ux_round2)
      var rc = f.querySelector('input[name="od_receipt_type"]:checked');
      var tg = document.querySelector('#dmf-rc .dmf-rc-toggle');
      if (rc && rc.value && tg && tg.getAttribute('aria-expanded') === 'false') tg.click();
      var zip = f.od_b_zip && f.od_b_zip.value;
      var sc = false;
      try { if (zip && typeof window.calculate_sendcost === 'function') { window.calculate_sendcost(String(zip)); sc = true; } } catch (e3) { /* 무시 */ }
      log.push({ restored: n, sameItems: sameItems, sendcost: sc });
      if (n) {
        var p = el('div', 'dmf-ck-note', TEXT.restored);
        p.id = 'dmf-ck-note';
        p.setAttribute('role', 'status');
        f.insertBefore(p, f.firstElementChild);
      }
    }
    // 테마의 jQuery 준비 동작(결제수단·즉시배송 클릭 처리 등)이 붙은 뒤에 되살림
    function later(fn) {
      var run = function () { setTimeout(function () { try { fn(); } catch (e) { /* 무시 */ } }, 0); };
      if (window.jQuery) { try { window.jQuery(run); return; } catch (e) { /* 아래로 */ } }
      run();
    }
    later(restore);

    if (member) return; // 회원에게는 블록 없음

    /* ---------- 블록 ---------- */
    var chosen = karrot ? 'guest' : '';
    var box = el('section', 'dmf-ck' + (karrot ? ' dmf-ck-karrot' : ''));
    box.id = 'dmf-ck';
    box.setAttribute('aria-label', '주문 방식 고르기');
    box.appendChild(el('h2', 'dmf-ck-title', karrot ? TEXT.titleKarrot : TEXT.title));
    var noteText = karrot ? (NOTE.karrot || NOTE.all) : NOTE.all;
    var slot = el('p', 'dmf-ck-slot', noteText);
    slot.setAttribute('data-dmf', 'ck-note');
    slot.hidden = !noteText;
    box.appendChild(slot);

    var kb = null;
    if (!karrot) {
      var kw = el('div', 'dmf-ck-kakao');
      kb = el('a', 'dmf-kakao');
      kb.setAttribute('data-dmf', 'ck-kakao');
      kb.setAttribute('role', 'button');
      var logo = el('span', 'dmf-kakao-logo'); logo.setAttribute('aria-hidden', 'true');
      var kt = el('span', 'dmf-kakao-text');
      kt.appendChild(document.createTextNode(TEXT.kakaoA));
      kt.appendChild(el('b', '', TEXT.kakaoB));
      kt.appendChild(document.createTextNode(TEXT.kakaoC));
      kb.appendChild(logo); kb.appendChild(kt);
      kw.appendChild(kb);
      kw.appendChild(el('p', 'dmf-ck-sub', TEXT.kakaoSub));
      box.appendChild(kw);
      box.appendChild(el('p', 'dmf-ck-or', TEXT.or));
    }

    var gb = el('button', 'dmf-ck-guest', TEXT.guest);
    gb.type = 'button';
    gb.setAttribute('data-dmf', 'ck-guest');
    gb.setAttribute('aria-pressed', karrot ? 'true' : 'false');
    if (karrot) gb.hidden = true; // 하나뿐이면 고를 필요 없음 — 동의 칸부터
    box.appendChild(gb);

    var ag = el('div', 'dmf-ck-agree');
    ag.hidden = !karrot;
    // 테마 체크 모양 그대로: input[type=checkbox] + label (테마 gw_shop.css 가 둥근 체크·--main-color 를 그림, 즉시배송 칸과 같음)
    var cb = document.createElement('input');
    cb.type = 'checkbox'; cb.id = 'dmf_ck_agree'; // name 없음 → 주문 저장에 안 실림
    var lb = el('label', 'dmf-ck-agree-row', TEXT.agree);
    lb.setAttribute('for', 'dmf_ck_agree');
    var vw = el('button', 'dmf-ck-view', TEXT.view);
    vw.type = 'button';
    vw.setAttribute('aria-expanded', 'false');
    var row = el('div', 'dmf-ck-agree-line');
    var lw = el('span', 'dmf-ck-agree-wrap');
    lw.appendChild(cb); lw.appendChild(lb);
    row.appendChild(lw); row.appendChild(vw);
    ag.appendChild(row);
    var terms = el('div', 'dmf-ck-terms');
    terms.hidden = true;
    ag.appendChild(terms);
    if (!karrot) ag.appendChild(el('p', 'dmf-ck-sub', TEXT.guestSub));
    box.appendChild(ag);

    var err = el('p', 'dmf-ck-err');
    err.setAttribute('role', 'alert');
    err.hidden = true;
    box.appendChild(err);

    var payBox = document.getElementById('display_pay_button');
    var left = f.querySelector('.sod_left');
    if (!mobile && left) left.appendChild(box);
    else if (payBox && payBox.parentNode) payBox.parentNode.insertBefore(box, payBox);
    else return;

    function showErr(msg) {
      err.textContent = msg; err.hidden = !msg;
      box.className = box.className.replace(/\s*dmf-ck-invalid/g, '') + (msg ? ' dmf-ck-invalid' : '');
    }
    // 비밀번호 자동 넣기: autoVal = 이 스크립트가 넣은 값(손님이 바꾸면 더는 건드리지 않음)
    var autoVal = '', pwdNote = null;
    function last4() { var d = String((f.od_hp && f.od_hp.value) || '').replace(/\D/g, ''); return d.length >= 4 ? d.slice(-4) : ''; }
    function showPwdNote(on) {
      if (!f.od_pwd) return;
      if (!pwdNote) {
        pwdNote = el('p', 'dmf-ck-pwd-note', TEXT.pwdNote);
        pwdNote.id = 'dmf-ck-pwd-note';
        f.od_pwd.parentNode.insertBefore(pwdNote, f.od_pwd.nextSibling);
      }
      pwdNote.hidden = !on;
    }
    function autoPwd() {
      if (!AUTO_PWD || !f.od_pwd || chosen !== 'guest') return;
      var cur = f.od_pwd.value;
      if (cur && cur !== autoVal) { showPwdNote(false); return; } // 손님이 직접 쓴 값
      var v = last4();
      f.od_pwd.value = v;
      autoVal = v;
      showPwdNote(!!v);
      if (v) log.push('pwd:auto');
    }
    if (f.od_hp) { f.od_hp.addEventListener('input', autoPwd); f.od_hp.addEventListener('change', autoPwd); }
    if (f.od_pwd) f.od_pwd.addEventListener('input', function () { if (f.od_pwd.value !== autoVal) { autoVal = ''; showPwdNote(false); } });
    gb.addEventListener('click', function () {
      chosen = 'guest';
      gb.setAttribute('aria-pressed', 'true');
      box.className = box.className.replace(/\s*dmf-ck-guest-on/g, '') + ' dmf-ck-guest-on';
      ag.hidden = false;
      showErr('');
      drop(); // 비회원으로 정했으면 맡긴 칸은 필요 없음
      autoPwd();
      log.push('guest');
    });
    cb.addEventListener('change', function () { if (cb.checked) showErr(''); });

    var loaded = false;
    vw.addEventListener('click', function () {
      var open = terms.hidden;
      terms.hidden = !open;
      vw.textContent = open ? TEXT.close : TEXT.view;
      vw.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open || loaded) return;
      loaded = true;
      terms.textContent = '…';
      var fallback = function () {
        terms.textContent = '';
        terms.appendChild(el('p', '', TEXT.termsEmpty));
        var a = el('a', 'dmf-ck-terms-link', TEXT.termsLink);
        a.href = '/page/privacy.php'; a.target = '_blank'; a.rel = 'noopener';
        terms.appendChild(a);
        log.push('terms:empty');
      };
      // 로그인 화면의 동의 창(#modal01 .modal-content)과 같은 글 — 그 화면을 읽기만 함(스크립트 실행 없음)
      try {
        var x = new XMLHttpRequest();
        x.open('GET', (window.g5_bbs_url || '/bbs') + '/login.php?url=' + encodeURIComponent(location.pathname + location.search), true);
        x.timeout = 5000;
        x.onload = function () {
          try {
            var doc = new DOMParser().parseFromString(x.responseText || '', 'text/html');
            var mc = doc.querySelector('#modal01 .modal-content');
            var tx = mc ? (mc.innerText || mc.textContent || '').replace(/[ \t]+\n/g, '\n').trim() : '';
            if (!tx) return fallback();
            terms.textContent = tx;
            log.push('terms:site');
          } catch (e) { fallback(); }
        };
        x.onerror = fallback; x.ontimeout = fallback;
        x.send();
      } catch (e) { fallback(); }
    });

    if (kb) {
      var abs = location.protocol + '//' + location.host + location.pathname + location.search;
      var enc = encodeURIComponent(abs);
      var g5 = window.g5_url || (location.protocol + '//' + location.host);
      kb.href = mobile ? (window.g5_bbs_url || g5 + '/bbs') + '/login.php?provider=kakao&url=' + enc : g5 + '/plugin/social/popup.php?provider=kakao&url=' + enc;
      kb.addEventListener('click', function (ev) {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button > 0) return;
        ev.preventDefault();
        var ok = save();
        // login_fix 가입완료 '주문 계속하기'가 이 주문서로 오게(같은 형식)
        try {
          var ids = f.querySelectorAll('input[name^="it_id["]');
          window.localStorage.setItem('dmf_order_return_v1', JSON.stringify({ returnTo: location.pathname + location.search, item: ids.length === 1 ? ids[0].value : '', ts: Date.now() }));
        } catch (e) { /* 무시 */ }
        log.push('kakao:' + (ok ? 'saved' : 'nosave'));
        var dest = kb.getAttribute('href');
        if (window.__DMF_NO_NAV) { box.setAttribute('data-dmf-dest', (mobile ? 'nav ' : 'popup ') + dest); return; }
        if (mobile) { location.href = dest; return; }
        var w = window.open(dest, 'social_sing_on', 'location=0,status=0,scrollbars=1,width=600,height=500'); // 테마 로그인 화면과 같은 팝업
        if (!w || w.closed || typeof w.closed === 'undefined') showErr(TEXT.popup);
      });
    }

    // 결제 버튼: 원래 onclick(pay_approval / forderform_check)보다 먼저(문서 캡처 단계) 확인
    document.addEventListener('click', function (e) {
      var t = e.target;
      var btn = t && t.closest ? t.closest('[onclick*="pay_approval"], [onclick*="forderform_check"]') : null;
      if (!btn) return;
      var msg = chosen !== 'guest' ? TEXT.errChoose : (!cb.checked ? TEXT.errAgree : '');
      if (msg) {
        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        showErr(msg);
        try { box.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e2) { box.scrollIntoView(); }
        log.push('block:' + (chosen ? 'agree' : 'choose'));
        return;
      }
      autoPwd();
      drop();
    }, true);
    if (karrot) later(autoPwd); // 당근 손님은 처음부터 비회원(당근 결제 미리 채우기가 휴대폰을 넣으면 input 으로 따라 넣음)
    log.push('built:' + (karrot ? 'karrot' : 'all') + ':' + (mobile ? 'm' : 'pc'));
  } catch (e) { /* 어떤 경우에도 주문서를 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/bank_wait.js ===== */
  add('bank_wait', function () {
/* 다모아플라워 주문 완료 화면 '입금 대기' 안내 (v1.0.21, PM 12-10 — 설계 ax-flower plan/무통장_입금대기_처리_설계_2026-12-10.md 5-5)
 * 대상: 손님 주문상세 /shop/orderinquiryview.php (주문 직후 이동하는 화면). PC·휴대폰 같은 HTML(반응형 gw 테마, 12-10 실측).
 * 언제만: 결제정보 표 '결제방식' 칸 = '무통장' 이고 '결제금액' 칸에 "아직 입금되지 않았거나" 글자가 있을 때.
 *         단, 취소된 주문(취소 안내 문구·'취소금액' 줄·상품 상태 '취소'), 총계 0원, 입금계좌 칸 없음 → 아무것도 안 바꿈(애매하면 그대로).
 * 하는 일
 *  1) 화면 제목(#wrapper_title '주문상세내역') 글자 → "주문 접수 · 입금 대기".
 *  2) (v1.0.23, PM 12-10 3차 "결제 정보가 위에 있어야") 주문번호 상자 바로 아래에 '입금 안내' 카드 1개:
 *     주황 줄 "입금이 확인되면 주문이 진행됩니다."(사실표 F25) → 입금 금액(총계 칸 글자)+'금액 복사' → 입금 계좌(입금계좌 칸 글자 그대로)
 *     +'계좌번호 복사' → (있으면) 입금자명. 아래 원래 표에는 아무것도 넣지 않음(v1.0.21 의 표 안 상자·버튼은 이 카드로 옮김).
 *  3) 복사 값 = 원래 표 칸에 이미 있는 글자에서
 *     계좌는 숫자·하이픈만, 금액은 숫자만 읽음(스크립트에 계좌번호를 적지 않음). 누르면 "복사했습니다" 잠깐.
 *     navigator.clipboard 가 안 되면 textarea + execCommand('copy'). 둘 다 안 되면 "복사하지 못했습니다".
 *  4) '주문 취소하기' 버튼과 취소 사유 창 숨김(PM 12-10 "굳이 필요없잖아") — 이 화면에서만. 카드·입금 완료 화면은 그대로.
 * 원래 표의 계좌·금액 글자는 그대로 둔다(카드에 같은 글자를 옮겨 보일 뿐). 주문 데이터·전환 추적은 건드리지 않는다.
 * 시험용: window.__dmfBwLog 에 판정 결과를 적는다.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfBw) return;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/orderinquiryview.php') === -1) return;
    window.__dmfBw = true;
    var log = window.__dmfBwLog = { applied: false, why: '' };
    function stop(why) { log.why = why; }

    var TEXT = {
      title: '주문 접수 · 입금 대기',
      box: '입금이 확인되면 주문이 진행됩니다.',
      cardLabel: '입금 안내',
      amtLabel: '입금 금액',
      acctLabel: '입금 계좌',
      payerLabel: '입금자명',
      copyAcct: '계좌번호 복사',
      copyAmt: '금액 복사',
      done: '복사했습니다',
      fail: '복사하지 못했습니다'
    };
    function txt(el) { return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
    // 표 안 '<th>이름</th><td>' 줄 찾기(scope 안에서, 첫 번째만)
    function rowOf(scope, label) {
      if (!scope) return null;
      var ths = scope.querySelectorAll('th');
      for (var i = 0; i < ths.length; i++) {
        if (txt(ths[i]) === label) {
          var tr = ths[i].parentNode, td = tr && tr.querySelector('td');
          if (td) return { tr: tr, td: td };
        }
      }
      return null;
    }

    var pay = document.getElementById('gw-sod-fin-pay');
    var tot = document.getElementById('gw-sod-bsk-tot2');
    if (!pay) return stop('결제정보 칸 없음');
    var method = rowOf(pay, '결제방식'), paid = rowOf(pay, '결제금액'), acct = rowOf(pay, '입금계좌');
    if (!method || txt(method.td) !== '무통장') return stop('무통장 아님');
    if (!paid || txt(paid.td).indexOf('아직 입금되지 않았거나') === -1) return stop('입금됨');
    if (!acct) return stop('입금계좌 칸 없음');
    // 취소된 주문은 그대로(12-10 실측: 취소된 무통장 주문도 '아직 입금되지 않았거나'가 보임)
    if (document.querySelector('.gw-sod-fin-cancle-text')) return stop('취소 안내 있음');
    if (rowOf(tot, '취소금액')) return stop('취소금액 줄 있음');
    var sts = document.querySelectorAll('#gw-fin-list td[data-label="상태"]');
    for (var s = 0; s < sts.length; s++) if (txt(sts[s]).indexOf('취소') !== -1) return stop('상품 상태 취소');
    var total = rowOf(tot, '총계');
    var amt = total ? txt(total.td).replace(/[^0-9]/g, '') : '';
    if (!amt || parseInt(amt, 10) <= 0) return stop('총계 0원 또는 없음');

    // 계좌번호: 입금계좌 칸 글자에서 숫자·하이픈 덩어리 하나(두 개 이상이면 애매 → 버튼 없음)
    var nums = txt(acct.td).match(/\d[\d-]{5,}\d/g) || [];
    var acctNo = nums.length === 1 ? nums[0] : '';

    function copy(value, btn) {
      function show(ok) {
        var tip = btn.parentNode.querySelector('.dmf-bw-tip');
        if (!tip) return;
        tip.textContent = ok ? TEXT.done : TEXT.fail;
        tip.hidden = false;
        clearTimeout(tip.__t);
        tip.__t = setTimeout(function () { tip.hidden = true; }, 2000);
      }
      function legacy() {
        var ok = false;
        try {
          var ta = document.createElement('textarea');
          ta.value = value;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
          document.body.appendChild(ta);
          ta.select();
          try { ta.setSelectionRange(0, value.length); } catch (e) { /* 무시 */ }
          ok = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (e) { ok = false; }
        show(ok);
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false) {
          navigator.clipboard.writeText(value).then(function () { show(true); }, legacy);
          return;
        }
      } catch (e) { /* 아래로 */ }
      legacy();
    }
    function addCopy(td, label, value, kind) {
      if (!value || td.querySelector('.dmf-bw-copy')) return;
      var wrap = document.createElement('span');
      wrap.className = 'dmf-bw-cp';
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dmf-bw-copy';
      b.setAttribute('data-dmf-bw', kind);
      b.textContent = label;
      var tip = document.createElement('span');
      tip.className = 'dmf-bw-tip';
      tip.setAttribute('role', 'status');
      tip.hidden = true;
      b.addEventListener('click', function (e) { e.preventDefault(); copy(value, b); });
      wrap.appendChild(b);
      wrap.appendChild(tip);
      td.appendChild(wrap);
    }

    // 카드 자리: 주문번호 상자(#gw-sod-fin-no) 바로 아래, 없으면 주문 상품 정보(#gw-fin-list) 바로 위. 둘 다 없으면 아무것도 안 바꿈
    var anchor = document.getElementById('gw-sod-fin-no'), anchorBefore = false;
    if (!anchor) { anchor = document.getElementById('gw-fin-list'); anchorBefore = true; }
    if (!anchor || !anchor.parentNode) return stop('카드 자리 없음');

    // 1) 제목
    var title = document.getElementById('wrapper_title');
    if (title && txt(title) === '주문상세내역') title.textContent = TEXT.title;
    // 2) 입금 안내 카드(v1.0.23, PM 12-10 3차): 주문번호 상자 바로 아래(주문 상품 정보 위). 값은 아래 원래 표 글자를 textContent 로 옮김.
    if (!document.getElementById('dmf-bw-card')) {
      var card = document.createElement('section');
      card.id = 'dmf-bw-card';
      card.setAttribute('aria-label', TEXT.cardLabel);
      var note = document.createElement('p');
      note.className = 'dmf-bw-note';
      note.textContent = TEXT.box;
      card.appendChild(note);
      var dl = document.createElement('dl');
      dl.className = 'dmf-bw-rows';
      function line(label, value, kind) {
        var row = document.createElement('div');
        row.className = 'dmf-bw-row';
        var dt = document.createElement('dt');
        dt.textContent = label;
        var dd = document.createElement('dd');
        var v = document.createElement('span');
        v.className = 'dmf-bw-val';
        if (kind) v.setAttribute('data-dmf-bw-val', kind);
        v.textContent = value;
        dd.appendChild(v);
        row.appendChild(dt);
        row.appendChild(dd);
        dl.appendChild(row);
        return dd;
      }
      var ddAmt = line(TEXT.amtLabel, txt(total.td), 'amt');
      var ddAcct = line(TEXT.acctLabel, txt(acct.td), 'acct');
      var payer = rowOf(pay, '입금자명');
      if (payer && txt(payer.td)) line(TEXT.payerLabel, txt(payer.td), 'payer');
      card.appendChild(dl);
      // 3) 복사 버튼(카드 안에만 — 아래 원래 표에는 넣지 않음)
      addCopy(ddAmt, TEXT.copyAmt, amt, 'amt');
      addCopy(ddAcct, TEXT.copyAcct, acctNo, 'acct');
      anchor.parentNode.insertBefore(card, anchorBefore ? anchor : anchor.nextSibling);
    }
    // 4) 주문 취소 버튼·취소 사유 창 숨김
    var hid = 0;
    function hide(el) { if (el && !el.hasAttribute('data-dmf-bw-hide')) { el.setAttribute('data-dmf-bw-hide', ''); hid++; } }
    var sec = document.getElementById('gw-sod-fin-cancel');
    var memo = document.querySelectorAll('input[name="cancel_memo"], textarea[name="cancel_memo"]');
    if (sec && (sec.querySelector('[name="cancel_memo"]') || /주문\s*취소하기/.test(txt(sec)))) hide(sec);
    for (var m = 0; m < memo.length; m++) {
      var f = memo[m].form || memo[m].closest('form');
      var box = f;
      // 취소 창 틀(팝업·배경)이 있으면 그 틀째로 — 결제정보 표를 품은 큰 틀은 제외
      var up = f && f.parentNode;
      for (var k = 0; k < 3 && up && up !== document.body; k++, up = up.parentNode) {
        if (up.querySelector('#gw-sod-fin-pay, #gw-fin-list')) break;
        if (/cancel|cancle|pop/i.test((up.id || '') + ' ' + (typeof up.className === 'string' ? up.className : ''))) box = up;
      }
      hide(box);
    }
    var btns = document.querySelectorAll('button, a, input[type="button"]');
    for (var j = 0; j < btns.length; j++) if (/^주문\s*취소하기$/.test(txt(btns[j]) || btns[j].value || '')) hide(btns[j]);

    document.documentElement.classList.add('dmf-bw');
    log.applied = true;
    log.why = 'ok';
    log.acctBtn = !!acctNo;
    log.hidden = hid;
  } catch (e) {
    try { console.warn('[다모아] bank_wait 건너뜀', e); } catch (e2) { /* 무시 */ }
  }
})();

  });

  /* ===== src/receipt_link.js ===== */
  add('receipt_link', function () {
/* 다모아플라워 주문상세 '영수증 출력'(카드 매출전표) 버튼을 일반 링크로 (v1.0.25, PM 12-17 "확인하고 고쳐줘")
 * 배경: 12-17 비회원 카드 결제 손님(아이폰, 사파리 아님)이 결제 직후 주문상세에서 '영수증 출력'을 눌렀는데 아무 반응이 없었다
 *       (클러리티 Dead click). 테마 버튼은 <a href="javascript:;" onclick="window.open('https://cp.mainpay.co.kr/card/cardReceipt_popup.do?…',
 *       'popupIssue', 'toolbar=no,…,width=480,height=800,…')"> — 팝업 창(window.open)이라 앱 안 브라우저(카카오톡·네이버 등)나
 *       팝업 차단에서는 말없이 안 열린다. 일반 링크(href + 새 탭)는 앱 안 브라우저가 대부분 처리한다.
 * 대상: /shop/orderinquiryview.php 에서 onclick 안에 cp.mainpay.co.kr/card/cardReceipt 주소가 있는 a 만. 다른 페이지·다른 버튼은 안 건드림.
 * 하는 일: onclick 의 window.open('주소' 첫 인자를 그대로 읽어 href 에 넣고 target="_blank", rel="noopener", onclick 제거.
 *          주소는 새로 만들지 않는다(onclick 에서 읽은 글자만, https://cp.mainpay.co.kr/ 로 시작할 때만). 못 읽으면 버튼 그대로.
 *          글자·모양은 그대로. 나중에 테마가 버튼을 다시 그려도 한 번 더 돌도록 load 때 한 번 더 확인.
 * 시험용: window.__dmfRcLog 에 결과(found·fixed·skip 이유)를 적는다. 주소(주문 정보 포함)는 기록하지 않는다.
 */
(function () {
  'use strict';
  try {
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/orderinquiryview.php') === -1) return;
    if (window.__dmfRc) return;
    window.__dmfRc = true;
    var log = window.__dmfRcLog = { found: 0, fixed: 0, skip: [] };
    var RE = /window\.open\(\s*(['"])(https:\/\/cp\.mainpay\.co\.kr\/card\/cardReceipt[^'"]*)\1/;

    function fix() {
      var as = document.querySelectorAll('a[onclick*="cp.mainpay.co.kr/card/cardReceipt"]');
      for (var i = 0; i < as.length; i++) {
        var a = as[i];
        if (a.getAttribute('data-dmf-rc')) continue;
        log.found++;
        var m = RE.exec(a.getAttribute('onclick') || '');
        if (!m) { log.skip.push('no-url'); continue; }
        var url = m[2].replace(/&amp;/g, '&');
        a.setAttribute('href', url);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
        a.removeAttribute('onclick');
        a.onclick = null;
        a.setAttribute('data-dmf-rc', '1');
        log.fixed++;
      }
    }
    fix();
    window.addEventListener('load', function () { try { fix(); } catch (e) { /* 무시 */ } });
  } catch (e) { /* 어떤 경우에도 화면을 깨뜨리지 않음 */ }
})();

  });

  /* ===== src/required_mark.js ===== */
  add('required_mark', function () {
/* [다모아] 주문서 필수 표시 맞추기 (v1.0.22, PM 12-10 "필수는 그대로, 표시만 다른 필수 칸과 똑같이")
 * 배경(12-10 실측, PC sod_frm_pc·휴대폰 sod_frm_mobile 두 HTML 모두):
 *   - 이름·비밀번호·E-mail·받는 분 이름·우편번호·기본주소 칸은 input class 'required' → 테마 default_shop.css
 *     '.required { background-image: url(../img/require.png) !important; no-repeat; right top }' 로 칸 오른쪽 위 빨간 '*' 가 붙고,
 *     label 안에 <strong class="sound_only"> 필수</strong>(화면엔 안 보이는 읽기용 글자)가 있다.
 *   - 주문자 핸드폰(od_hp)·받는 분 핸드폰(od_b_hp)·상세주소(od_b_addr2)는 class 'frm_input' 뿐이라 '*' 가 없다.
 *     그런데 테마 forderform_check 는 od_hp→od_tel, od_b_hp→od_b_tel 로 복사해 check_field 로, od_b_addr2 는 바로 check_field 로 필수 검사한다.
 * 하는 일: 세 칸에 class 'required' 를 더한다(테마 CSS 가 같은 '*' 를 같은 자리에 그림). label 이 있으면 테마와 같은 숨은 글자
 *   <strong class="sound_only"> 필수</strong> 를 끝에 붙인다(이미 있으면 안 붙임). PC 상세주소는 기본주소처럼 label 이 없어 class 만.
 * 하지 않는 것:
 *   - HTML required 속성은 넣지 않는다(브라우저 기본 검사 말풍선이 테마 경고창과 겹칠 수 있음. '*' 는 class 만으로 그려짐 — 테마 CSS 에 [required] 규칙 없음).
 *   - 필수 검사 규칙은 바꾸지 않는다. class 'required' 는 테마 wrest.js(form onsubmit) 의 빈 칸 검사에도 걸리지만,
 *     그 검사는 forderform_check 를 통과한 뒤에만 돌고 세 칸은 이미 forderform_check 에서 빈 칸이면 막히므로 새로 막히는 경우가 없다.
 *   - 다른 칸·디자인은 그대로. 새 색·그림 없음(테마 require.png 그대로).
 */
(function () {
  'use strict';
  try {
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('orderform.php') === -1) return;
    var f = document.forms && document.forms.forderform;
    if (!f || f.__dmfReqMark) return;
    f.__dmfReqMark = true;
    var names = ['od_hp', 'od_b_hp', 'od_b_addr2'];
    for (var i = 0; i < names.length; i++) {
      var el = f[names[i]];
      if (!el || !el.tagName || el.type === 'hidden') continue;
      if (!/(^|\s)required(\s|$)/.test(el.className)) el.className = (el.className ? el.className + ' ' : '') + 'required';
      var lab = el.id ? document.querySelector('label[for="' + el.id + '"]') : null;
      if (lab && !lab.querySelector('strong.sound_only')) {
        var s = document.createElement('strong');
        s.className = 'sound_only';
        s.textContent = ' 필수';
        lab.appendChild(s);
      }
    }
  } catch (e) { /* 무시: 표시만 안 붙음 */ }
})();

  });

  /* ===== src/karrot_pixel.js ===== */
  add('karrot_pixel', function () {
/* 다모아플라워 당근 전환 추적 코드(당근 픽셀) (v1.0.14, PM 12-08 '당근 픽셀 설치')
 * 픽셀: 당근비즈니스 전문가모드 > 광고 도구 > 전환 추적 관리 '다모아플라워' (코드 ID 아래 PIXEL_ID, 공개 값)
 * 하는 일
 *  1) 모든 사이트 화면: 당근 공식 기본 코드(stub + karrot-pixel.js 비동기) → init(PIXEL_ID) → ViewPage.
 *  2) 상품 페이지 /shop/item.php?it_id=… : ViewContent { id, products:[{id,name,quantity,price}] } (가격 = #it_price).
 *  3) AddToCart { products:[{id,name,quantity,price}] }:
 *     - 장바구니: 테마가 ajax(theme/…/ajax.cartupdate.php)로 담음 → jQuery ajaxSuccess 에서 응답 status 'success' 일 때만.
 *     - 바로구매: 테마 검사(fitem_submit) 통과해 실제 제출될 때만(막힌 제출은 안 셈). 아래 고정 바로구매 바도 원래 버튼을 누르므로 같이 잡힘.
 *     픽셀 파일이 아직 안 받아져(stub) 화면이 넘어가면 사라지므로, 그때는 sessionStorage 에 맡겨 다음 화면에서 보냄.
 *  4) 주문서 /shop/orderform.php : 결제 버튼(pay_approval·forderform_check)을 누를 때 금액·상품을 sessionStorage 에 적어 둠(보내지 않음).
 *     금액 = 화면 '총 주문금액'(#od_tot_price) 숫자, 없으면 od_price + od_send_cost + od_send_cost2 - od_send_coupon.
 *  5) 주문 완료 /shop/orderinquiryview.php?od_id=… : Purchase { total_price, total_quantity, products }.
 *     - 같은 주문번호는 한 번만(localStorage 'dmf_kp_buy' 최근 30건 + sessionStorage). 주문번호는 당근에 보내지 않음(문서에 칸 없음).
 *     - 마이페이지에서 옛 주문을 다시 볼 때 세지 않도록: 3시간 안 주문서 기록이 있거나, 이전 화면이 우리 사이트의
 *       주문서가 아닌 곳(카드사 등 외부)·주문서일 때만 보냄. 우리 사이트 다른 화면(주문조회 목록 등)에서 온 건 안 보냄.
 *     - 금액: 주문서 기록 우선, 없으면 완료 화면에서 '결제금액·주문총액·총계' 칸 숫자. 둘 다 없으면 금액 없이 보냄.
 * 손님 화면은 바꾸지 않는다. 오류가 나면 아무것도 안 함(다른 블록·주문에 영향 없음). 관리자(/adm) 화면에서는 안 돎.
 * 시험용: window.__dmfKpLog 에 보낸 이벤트를 쌓는다(화면 영향 없음).
 */
(function () {
  'use strict';
  try {
    var PIXEL_ID = '1796696734972862001';
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/adm') === 0) return;
    if (window.__dmfKpDone) return;
    window.__dmfKpDone = true;
    var log = window.__dmfKpLog = window.__dmfKpLog || [];
    var SS = null, LS = null;
    try { SS = window.sessionStorage; } catch (e) { /* 없음 */ }
    try { LS = window.localStorage; } catch (e) { /* 없음 */ }

    /* ---- 당근 공식 기본 코드(전환 추적 관리 화면의 코드 그대로) ---- */
    (function (w, d) {
      if (w.karrotPixel) return;
      var k = { stub: true, queue: [] };
      k.init = function () { k.queue.push(['init', arguments, Date.now()]); };
      k.track = function () { k.queue.push(['track', arguments, Date.now()]); };
      w.karrotPixel = k;
      var s = d.createElement('script');
      s.async = true;
      s.src = 'https://karrot-pixel.business.daangn.com/karrot-pixel.js';
      var f = d.getElementsByTagName('script')[0];
      f && f.parentNode ? f.parentNode.insertBefore(s, f) : d.head.appendChild(s);
    })(window, document);

    function track(name, payload) {
      try {
        if (payload) window.karrotPixel.track(name, payload); else window.karrotPixel.track(name);
        log.push([name, payload || null]);
      } catch (e) { /* 무시 */ }
    }
    function num(s) { var n = parseInt(String(s == null ? '' : s).replace(/[^0-9]/g, ''), 10); return isNaN(n) ? 0 : n; }
    function txt(el) { return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function ssGet(k) { try { return SS ? JSON.parse(SS.getItem(k) || 'null') : null; } catch (e) { return null; } }
    function ssSet(k, v) { try { if (SS) { if (v == null) SS.removeItem(k); else SS.setItem(k, JSON.stringify(v)); } } catch (e) { /* 무시 */ } }

    window.karrotPixel.init(PIXEL_ID);
    track('ViewPage');

    // 앞 화면에서 맡겨 둔 AddToCart(픽셀 파일이 받아지기 전에 화면이 넘어간 경우)
    var pend = ssGet('dmf_kp_pending');
    if (pend && pend.ev && Date.now() - (pend.ts || 0) < 10 * 60 * 1000) track(pend.ev, pend.pl);
    if (pend) ssSet('dmf_kp_pending', null);

    /* ---- 상품 페이지 ---- */
    if (path.indexOf('/shop/item.php') !== -1) {
      var form = document.forms.fitem;
      var itId = (form && form.querySelector('input[name="it_id[]"]') || {}).value || getParam('it_id');
      if (itId) {
        var pe = document.getElementById('it_price');
        var price = num(pe && pe.value);
        var tEl = document.getElementById('sit_title'), name = '';
        if (tEl) for (var tn = 0; tn < tEl.childNodes.length; tn++) if (tEl.childNodes[tn].nodeType === 3) name += tEl.childNodes[tn].nodeValue;
        name = name.replace(/\s+/g, ' ').trim(); // 제목 글자만(안 보이는 '[C203] 요약정보 및 구매' 등 빼고)
        var prod = { id: String(itId), name: name, quantity: '1', price: price };
        track('ViewContent', { id: String(itId), products: [prod] });
        var cartPl = function () {
          var qty = 0;
          var qs = form ? form.querySelectorAll('input[name^="ct_qty"]') : [];
          for (var i = 0; i < qs.length; i++) qty += num(qs[i].value);
          if (!qty) qty = 1;
          return { products: [{ id: String(itId), name: name, quantity: String(qty), price: price * qty }] };
        };
        // 바로구매: 테마 검사(fitem_submit)를 통과해 실제로 제출될 때만(막힌 제출 = defaultPrevented 는 세지 않음)
        if (form) {
          document.addEventListener('submit', function (e) {
            try {
              if (e.target !== form || e.defaultPrevented) return;
              if (form.sw_direct && String(form.sw_direct.value) !== '1') return;
              var pl = cartPl();
              if (window.karrotPixel && window.karrotPixel.stub) ssSet('dmf_kp_pending', { ev: 'AddToCart', pl: pl, ts: Date.now() });
              else track('AddToCart', pl);
            } catch (e2) { /* 무시 */ }
          }, false);
        }
        // 장바구니: 테마가 화면 이동 없이 ajax.cartupdate.php 로 담음 → 응답 status 'success' 일 때만
        var jq = window.jQuery;
        if (jq && jq(document).ajaxSuccess) {
          jq(document).ajaxSuccess(function (ev, xhr, settings) {
            try {
              if (!settings || !/ajax\.cartupdate\.php/.test(settings.url || '')) return;
              var r = xhr && xhr.responseJSON;
              if (!r) { try { r = JSON.parse(xhr.responseText); } catch (e3) { r = null; } }
              if (r && r.status === 'success') track('AddToCart', cartPl());
            } catch (e2) { /* 무시 */ }
          });
        }
      }
    }

    /* ---- 주문서: 결제 버튼 누를 때 금액 기록 ---- */
    if (path.indexOf('/shop/orderform.php') !== -1) {
      var snap = function () {
        try {
          var f = document.forms.forderform;
          if (!f) return;
          var tot = num(txt(document.getElementById('od_tot_price')));
          if (!tot) {
            var v = function (n) { return f[n] ? num(f[n].value) : 0; };
            tot = v('od_price') + v('od_send_cost') + v('od_send_cost2') - v('od_send_coupon');
          }
          var prods = [], tq = 0;
          for (var i = 0; i < 50; i++) {
            var idEl = f['it_id[' + i + ']'];
            if (!idEl) break;
            var nm = f['it_name[' + i + ']'], pr = f['it_price[' + i + ']'];
            prods.push({ id: String(idEl.value), name: nm ? String(nm.value) : '', quantity: '1', price: pr ? num(pr.value) : 0 });
            tq += 1;
          }
          ssSet('dmf_kp_checkout', { total: tot, qty: tq, products: prods, ts: Date.now() });
        } catch (e) { /* 무시 */ }
      };
      // window 캡처: 주문서 신랑측·신부측 블록(document 캡처)이 결제 버튼을 막아도 기록은 남김(다시 누를 때 덮어씀)
      window.addEventListener('click', function (e) {
        var t = e.target;
        var b = t && t.closest ? t.closest('[onclick*="pay_approval"], [onclick*="forderform_check"]') : null;
        if (b) snap();
      }, true);
      window.addEventListener('submit', function (e) { if (e.target && e.target.name === 'forderform') snap(); }, true);
    }

    /* ---- 주문 완료 ---- */
    if (path.indexOf('/orderinquiryview.php') !== -1) {
      var odId = getParam('od_id');
      if (odId) {
        var done = [];
        try { done = JSON.parse((LS && LS.getItem('dmf_kp_buy')) || '[]') || []; } catch (e) { done = []; }
        var ssDone = ssGet('dmf_kp_buy_s') || [];
        if (done.indexOf(odId) === -1 && ssDone.indexOf(odId) === -1) {
          var ck = ssGet('dmf_kp_checkout');
          if (ck && Date.now() - (ck.ts || 0) > 3 * 60 * 60 * 1000) ck = null;
          var ref = document.referrer || '', refOwn = false, refHost = '';
          try { var ru = new URL(ref); refHost = ru.host; refOwn = ru.host === location.host; } catch (e) { /* 없음 */ }
          var fromOrder = refOwn && /orderform/i.test(ref);
          var fromOutside = !!refHost && !refOwn; // 카드사·간편결제 화면에서 돌아옴
          if (ck || fromOrder || fromOutside) {
            var total = ck ? ck.total : 0, src = ck ? 'checkout' : '';
            if (!total) {
              // 완료 화면에서 금액 칸 찾기(표 th/td, dt/dd, li 안 span/strong)
              var LABELS = ['총 결제금액', '총결제금액', '결제금액', '결제액', '주문총액', '주문 총액', '총 주문금액', '총계'];
              var cells = document.querySelectorAll('th, dt, .sod_bsk_cnt span, li > span');
              for (var li = 0; li < LABELS.length && !total; li++) {
                for (var ci = 0; ci < cells.length; ci++) {
                  if (txt(cells[ci]) !== LABELS[li]) continue;
                  var val = cells[ci].nextElementSibling;
                  var n = num(txt(val));
                  if (n > 0) { total = n; src = 'page:' + LABELS[li]; break; }
                }
              }
            }
            var pl = {};
            if (total) pl.total_price = String(total);
            if (ck && ck.qty) pl.total_quantity = String(ck.qty);
            if (ck && ck.products && ck.products.length) pl.products = ck.products;
            track('Purchase', pl);
            window.__dmfKpPurchaseSrc = src || 'none';
            done.push(odId); if (done.length > 30) done = done.slice(-30);
            try { if (LS) LS.setItem('dmf_kp_buy', JSON.stringify(done)); } catch (e) { /* 무시 */ }
            ssDone.push(odId); ssSet('dmf_kp_buy_s', ssDone.slice(-30));
            ssSet('dmf_kp_checkout', null);
          }
        }
      }
    }
  } catch (e) { /* 무시 — 화면·주문 영향 없음 */ }
})();

  });

  /* 실행 시점: 예전에는 <head> 안에서 바로 실행되며 DOMContentLoaded 때 화면을 고쳤다.
     defer 로 받은 이 파일은 그보다 앞서(문서 다 읽은 직후) 실행되므로, 테마 스크립트(jQuery ready 등)와 순서를 예전과
     맞추려고 블록 전체를 DOMContentLoaded 에 실행한다. 블록 하나가 오류 나도 다른 블록은 실행된다. */
  var ran = false;
  function runAll() {
    if (ran) return;
    ran = true;
    for (var i = 0; i < blocks.length; i++) {
      try { blocks[i][1](); } catch (e) { try { console.warn('[다모아] ' + blocks[i][0] + ' 건너뜀', e); } catch (e2) { /* 무시 */ } }
    }
  }
  if (window.__dmfDCL || document.readyState === 'complete') runAll();
  else {
    document.addEventListener('DOMContentLoaded', runAll);
    window.addEventListener('load', runAll); // 이미 DOMContentLoaded 가 지난 경우 대비
  }
})();
