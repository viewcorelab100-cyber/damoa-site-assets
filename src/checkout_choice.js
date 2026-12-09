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
