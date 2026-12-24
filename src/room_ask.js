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
