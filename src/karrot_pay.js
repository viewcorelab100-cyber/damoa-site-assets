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
