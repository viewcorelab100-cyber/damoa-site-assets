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
