export const fmt = (n: number): string => String(Math.round(n * 100) / 100).replace('.', ',');

export function speak(text: string): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  u.volume = 0.8;
  u.rate = 1;
  window.speechSynthesis.speak(u);
}

export function vibrate(pattern: number | number[]): void {
  if ('vibrate' in navigator) navigator.vibrate(pattern);
}
