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
