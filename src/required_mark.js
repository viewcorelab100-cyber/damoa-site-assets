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
