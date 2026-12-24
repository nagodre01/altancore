(() => {
  'use strict';
  const endpoint = 'https://ziyaretci-sayaci.erdoganaltan.workers.dev/';
  const number = document.getElementById('visitCount');
  const caption = document.getElementById('visitStatus');
  if (!number || !caption) return;
  async function update() {
    let token = null;
    try {
      token = sessionStorage.getItem('bc-visit-v1');
      if (!token) {
        token = crypto.randomUUID();
        sessionStorage.setItem('bc-visit-v1', token);
      }
    } catch (_) { token = null; }
    try {
      const response = await fetch(endpoint, token ? {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({token}), cache:'no-store', credentials:'omit',
        signal: AbortSignal.timeout(8000)
      } : {cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw new Error('counter unavailable');
      const data = await response.json();
      if (!Number.isSafeInteger(data.total) || data.total < 0) throw new Error('invalid count');
      number.textContent = new Intl.NumberFormat('tr-TR').format(data.total);
      caption.textContent = 'Toplam ziyaret oturumu';
    } catch (_) {
      number.textContent = '—';
      caption.textContent = 'Sayaç geçici olarak kullanılamıyor';
    }
  }
  update();
})();
