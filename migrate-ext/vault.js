/* 프롬프트 보관함 화면에서: 위프에서 모은 작품을 건네줘요. 보관함이 받았다고 하면 지워요. */
(() => {
  const TAG = 'jink-mig', get = () => new Promise(r => chrome.storage.local.get('toVault', o => r(o.toVault)));
  async function give() { const d = await get(); if (d && d.items && d.items.length) window.postMessage({ tag: TAG, from: 'ext', type: 'whif', items: d.items }, location.origin); }
  window.addEventListener('message', e => {
    if (e.source !== window || e.origin !== location.origin) return; const m = e.data; if (!m || m.tag !== TAG || m.from !== 'vault') return;
    if (m.type === 'ready') give();
    if (m.type === 'got') chrome.storage.local.remove('toVault');
  });

})();
