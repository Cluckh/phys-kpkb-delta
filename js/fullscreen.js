// Повний екран. Android/ПК: Fullscreen API (гра сама розгортається, коли натискаєш «Грати»).
// iPhone/iPad: браузер не дає сторінці стати на весь екран, тож підказуємо «На початковий екран» —
// звідти гра відкривається як застосунок, без панелей браузера.
const el = document.documentElement;
export const isIOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const inTelegram = /Telegram/i.test(navigator.userAgent) || 'TelegramWebview' in window || 'TelegramWebviewProxy' in window;
export const canFullscreen = () => !!(el.requestFullscreen || el.webkitRequestFullscreen) && !isIOS;
export const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

export function enterFullscreen() {
  if (!canFullscreen() || isFullscreen() || isStandalone()) return;
  try {
    const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* браузер відмовив: граємо як є */ }
}
export function exitFullscreen() {
  if (!isFullscreen()) return;
  try {
    const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
export function toggleFullscreen() { if (isFullscreen()) exitFullscreen(); else enterFullscreen(); }

// текст підказки для iPhone (або null, якщо не потрібна)
export function iosHint() {
  if (!isIOS || isStandalone()) return null;
  if (inTelegram) return 'На iPhone гра відкриється на весь екран, якщо додати її на головний екран: натисни <b>⋯</b> → <b>Відкрити в Safari</b>, потім <b>Поділитися</b> → <b>На початковий екран</b>.';
  return 'Щоб грати на весь екран, додай гру на головний екран: <b>Поділитися</b> → <b>На початковий екран</b>. Відкривай її звідти, як звичайний застосунок.';
}
