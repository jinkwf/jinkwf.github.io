/* 처음 설치하면 보관함을 열어 주고, 위프 화면의 ‘보관함에 넣기’를 누르면 보관함 탭을 열어요. */
const open = async page => {
  const url = chrome.runtime.getURL(page), tabs = await chrome.tabs.query({ url: chrome.runtime.getURL('vault.html') + '*' }).catch(() => []);
  if (page.startsWith('vault') && tabs[0]) { await chrome.tabs.update(tabs[0].id, { active: true }); return chrome.tabs.reload(tabs[0].id); }
  return chrome.tabs.create({ url });
};
chrome.runtime.onInstalled.addListener(d => { if (d.reason === 'install') open('vault.html'); });
chrome.runtime.onMessage.addListener(m => { if (m && m.t === 'open' && /^(vault|guide)\.html$/.test(m.page)) open(m.page); });
