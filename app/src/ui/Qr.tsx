import { useEffect, useRef } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import { t } from '../core/messages';

/** The invite link as a QR code (lobby), drawn as one SVG path: dark modules on a light card. */
export function QrCode({ text, size = 168 }: { text: string; size?: number }) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
  return (
    <svg class="qr" width={size} height={size} viewBox={`0 0 ${n + 4} ${n + 4}`} role="img" aria-label={t('qrLabel')} shape-rendering="crispEdges">
      <rect width={n + 4} height={n + 4} fill="#ecebf5" /><path d={d} fill="#0f0f1c" />
    </svg>
  );
}

interface Detector { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> }
declare global { interface Window { BarcodeDetector?: new (options: { formats: string[] }) => Detector } }

/** The camera can read QR codes here (BarcodeDetector: Chrome on Android and desktop; not Safari). */
export const canScan = () => typeof window !== 'undefined' && !!window.BarcodeDetector && !!navigator.mediaDevices?.getUserMedia;

/** A room code read from a QR code: an invite link (#/join/CODE or ?join=CODE) or the bare code. */
export function codeFromQr(text: string): string | null {
  const m = /(?:#\/join\/|[?&]join=)([A-Za-z0-9 -]{12,20})/.exec(text) ?? /^([A-Za-z0-9 -]{12,20})$/.exec(text.trim());
  return m ? decodeURIComponent(m[1]!) : null;
}

/** The back camera, looking for a QR code with a room code; stops when it finds one or closes. */
export function QrScanner({ onCode, onFail }: { onCode: (code: string) => void; onFail: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let stop = false;
    const detector = new window.BarcodeDetector!({ formats: ['qr_code'] });
    const look = async () => {
      if (stop || !video.current) return;
      try {
        for (const found of await detector.detect(video.current)) {
          const code = codeFromQr(found.rawValue);
          if (code) { stop = true; onCode(code); return; }
        }
      } catch { /* not ready yet */ }
      setTimeout(() => void look(), 250);
    };
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        stream = s;
        if (stop || !video.current) { s.getTracks().forEach((tr) => tr.stop()); return; }
        video.current.srcObject = s;
        void video.current.play().then(() => void look());
      })
      .catch(onFail);
    return () => { stop = true; stream?.getTracks().forEach((tr) => tr.stop()); };
  }, []);
  return (
    <div class="scanner">
      <video ref={video} muted playsInline aria-label={t('scanHint')} />
      <span class="note">{t('scanHint')}</span>
    </div>
  );
}
