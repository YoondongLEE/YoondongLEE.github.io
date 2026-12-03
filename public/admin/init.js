(() => {
  // Prevent embedded admin pages from loading an authenticated CMS session.
  if (window.top !== window.self) {
    document.getElementById('status').textContent = '관리자 페이지를 새 탭에서 직접 열어주세요.';
    return;
  }
  window.CMS_MANUAL_INIT = true;
  fetch('/admin/auth.json', { cache: 'no-store' })
    .then(response => { if (!response.ok) throw new Error(); return response.json(); })
    .then(config => {
      const status = document.getElementById('status');
      if (!config.base_url) {
        status.textContent = 'OAuth 인증 서버 설정이 필요합니다. 아직 로그인할 수 없습니다.';
        return;
      }
      if (config.base_url !== 'https://yoondong-cms-auth.lydok.workers.dev') {
        status.textContent = '인증 서버 주소가 승인된 설정과 다릅니다.';
        return;
      }
      const script = document.createElement('script');
      script.src = '/admin/vendor/decap-cms.js';
      script.integrity = 'sha384-zQmFlOQ/XomwFYm/TxeQ5kACvVVgZ/QRhxcvWOYmR2S1ruSgHYPc/XJYllIrLyIB';
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        document.getElementById('setup').remove();
        window.CMS.init({ config: { backend: { base_url: config.base_url } } });
      };
      script.onerror = () => { status.textContent = '관리 도구를 안전하게 불러오지 못했습니다. 새로고침 후 다시 시도하세요.'; };
      document.body.append(script);
    })
    .catch(() => { document.getElementById('status').textContent = '인증 설정을 불러오지 못했습니다.'; });
})();
