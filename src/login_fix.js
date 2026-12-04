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
