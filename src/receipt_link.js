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
