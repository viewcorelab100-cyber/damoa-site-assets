/* 다모아플라워 주문 완료 화면 '입금 대기' 안내 (v1.0.21, PM 12-10 — 설계 ax-flower plan/무통장_입금대기_처리_설계_2026-12-10.md 5-5)
 * 대상: 손님 주문상세 /shop/orderinquiryview.php (주문 직후 이동하는 화면). PC·휴대폰 같은 HTML(반응형 gw 테마, 12-10 실측).
 * 언제만: 결제정보 표 '결제방식' 칸 = '무통장' 이고 '결제금액' 칸에 "아직 입금되지 않았거나" 글자가 있을 때.
 *         단, 취소된 주문(취소 안내 문구·'취소금액' 줄·상품 상태 '취소'), 총계 0원, 입금계좌 칸 없음 → 아무것도 안 바꿈(애매하면 그대로).
 * 하는 일
 *  1) 화면 제목(#wrapper_title '주문상세내역') 글자 → "주문 접수 · 입금 대기".
 *  2) 결제정보 표 '입금계좌' 줄 바로 위에 큰 안내 상자 "입금이 확인되면 주문이 진행됩니다." (사실표 F25 '입금 확인 후 제작'. 다른 약속 문장 없음)
 *  3) '입금계좌' 칸에 '계좌번호 복사', 결제금액 '총계' 칸에 '금액 복사' 버튼. 복사 값 = 그 칸에 이미 있는 글자에서
 *     계좌는 숫자·하이픈만, 금액은 숫자만 읽음(스크립트에 계좌번호를 적지 않음). 누르면 "복사했습니다" 잠깐.
 *     navigator.clipboard 가 안 되면 textarea + execCommand('copy'). 둘 다 안 되면 "복사하지 못했습니다".
 *  4) '주문 취소하기' 버튼과 취소 사유 창 숨김(PM 12-10 "굳이 필요없잖아") — 이 화면에서만. 카드·입금 완료 화면은 그대로.
 * 계좌·금액 원본 글자는 다시 쓰지 않는다(버튼만 덧붙임). 주문 데이터·전환 추적은 건드리지 않는다.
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

    // 1) 제목
    var title = document.getElementById('wrapper_title');
    if (title && txt(title) === '주문상세내역') title.textContent = TEXT.title;
    // 2) 안내 상자(입금계좌 줄 바로 위, 표 안 한 줄로)
    if (!document.getElementById('dmf-bw-box')) {
      var tr = document.createElement('tr');
      tr.id = 'dmf-bw-box';
      var td = document.createElement('td');
      td.colSpan = 2;
      var p = document.createElement('p');
      p.className = 'dmf-bw-note';
      p.textContent = TEXT.box;
      td.appendChild(p);
      tr.appendChild(td);
      acct.tr.parentNode.insertBefore(tr, acct.tr);
    }
    // 3) 복사 버튼
    addCopy(acct.td, TEXT.copyAcct, acctNo, 'acct');
    addCopy(total.td, TEXT.copyAmt, amt, 'amt');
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
