const MAX_TABS = 5;

// Older Safari/WebKit fullscreen API — not in the standard lib.dom.d.ts types.
interface WebkitDocumentElement extends HTMLElement {
  webkitRequestFullscreen?: () => void;
}
interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
}

export const requestFullscreen = (): void | Promise<void> => {
  const el = document.documentElement as WebkitDocumentElement;
  if (el.requestFullscreen) return el.requestFullscreen().catch(() => {});
  if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
};

export const exitFullscreen = (): void => {
  try { if (document.exitFullscreen) document.exitFullscreen(); } catch { /* ignore */ }
};

export const isFullscreen = (): boolean =>
  !!(document.fullscreenElement || (document as WebkitDocument).webkitFullscreenElement);

export const disableContextMenu = (e: Event): void => e.preventDefault();

export const disableHotkeys = (e: KeyboardEvent): void => {
  if (e.key === 'F12' || (e.ctrlKey && ['c', 'v', 'u', 's', 'a'].includes(e.key.toLowerCase())))
    e.preventDefault();
};

export interface AntiCheatCallbacks {
  onTabSwitch?: () => void;
  onFullscreenExit?: () => void;
}

export const setupAntiCheat = ({ onTabSwitch, onFullscreenExit }: AntiCheatCallbacks): (() => void) => {
  const onVis = () => {
    if (document.hidden) onTabSwitch?.();
  };
  const onFS = () => {
    if (!isFullscreen()) onFullscreenExit?.();
  };
  document.addEventListener('visibilitychange', onVis);
  document.addEventListener('contextmenu', disableContextMenu);
  document.addEventListener('keydown', disableHotkeys);
  document.addEventListener('fullscreenchange', onFS);
  document.addEventListener('webkitfullscreenchange', onFS);
  requestFullscreen();
  return () => {
    document.removeEventListener('visibilitychange', onVis);
    document.removeEventListener('contextmenu', disableContextMenu);
    document.removeEventListener('keydown', disableHotkeys);
    document.removeEventListener('fullscreenchange', onFS);
    document.removeEventListener('webkitfullscreenchange', onFS);
  };
};

export { MAX_TABS };
