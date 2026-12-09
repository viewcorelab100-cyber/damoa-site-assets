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
