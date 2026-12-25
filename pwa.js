/* Solo en la versión instalable: guarda la app en el móvil para que abra sin conexión. */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
/* Antes de iOS 18.4 la pantalla encendida fallaba en apps instaladas aunque dijera que sí: se usa el vídeo mudo. */
{
  const v = /OS (\d+)_(\d+)/.exec(navigator.userAgent);
  if (navigator.standalone && v && (+v[1] < 18 || (+v[1] === 18 && +v[2] < 4))) try { Object.defineProperty(navigator, 'wakeLock', { value: undefined }); } catch {}
}
