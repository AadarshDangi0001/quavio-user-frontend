import { Keyboard, ScanLine, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import scanBg from '@/assets/images/onboarding/scan-bg.webp';
import { Button, Sheet, TextField } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { scanTable } from '@/services/venue';
import { notify } from '@/utils/notify';

/**
 * 01 · QR scanner. Uses the camera + BarcodeDetector when the browser has them;
 * otherwise (desktop, iOS Safari) "Simulate scan" or "Enter table code" starts the session.
 */
export default function ScanPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { refreshDine, refreshCart, refreshTab } = useApp();
  const video = useRef(null);
  const [camera, setCamera] = useState('starting');
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const done = useRef(false);

  const start = async (payload) => {
    if (done.current) return;
    done.current = true;
    setBusy(true);
    try {
      const { venue, session } = await scanTable(payload);
      await Promise.all([refreshDine(), refreshCart(), refreshTab()]);
      notify(`Welcome to ${venue.name} · Table ${session.table}`);
      navigate(params.get('next') || '/menu', { replace: true });
    } catch (err) {
      done.current = false;
      setBusy(false);
      setError(err.message);
    }
  };

  useEffect(() => {
    let stream;
    let raf;
    let live = true;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (!live) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        await video.current.play();
        setCamera('on');
        if ('BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          const loop = async () => {
            if (!live || done.current) return;
            try {
              const codes = await detector.detect(video.current);
              if (codes[0]) return start(codes[0].rawValue);
            } catch {
              /* frame not ready */
            }
            raf = requestAnimationFrame(loop);
          };
          loop();
        }
      } catch {
        if (live) setCamera('off');
      }
    })();
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // `start` only reads refs/stable setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitManual = (e) => {
    e.preventDefault();
    const t = code
      .trim()
      .toUpperCase()
      .replace(/^T?-?/, 'T-')
      .replace(/^T-(\d)$/, 'T-0$1');
    if (!/^T-\d{2}$/.test(t))
      return setError('Enter the table number printed under the QR, e.g. 04');
    start(`quavio://skygarden/${t}`);
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black text-white">
      <img
        src={scanBg}
        alt=""
        className="absolute inset-0 size-full object-cover opacity-25 blur-sm"
        aria-hidden
      />
      <video
        ref={video}
        playsInline
        muted
        className={
          camera === 'on' ? 'absolute inset-0 size-full object-cover opacity-60' : 'hidden'
        }
      />
      <div className="relative flex items-center justify-between px-6 pt-[max(20px,env(safe-area-inset-top))]">
        <h1 className="text-32 font-semibold">Quavio</h1>
        <button
          type="button"
          aria-label="Close scanner"
          onClick={() => navigate(-1)}
          className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
        >
          <X size={22} />
        </button>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h2 className="text-28 font-medium">Scan the QR on your table</h2>
        <div className="relative mt-10 size-[220px]" aria-hidden>
          {[
            'top-0 left-0 border-t-4 border-l-4',
            'top-0 right-0 border-t-4 border-r-4',
            'bottom-0 left-0 border-b-4 border-l-4',
            'bottom-0 right-0 border-b-4 border-r-4',
          ].map((c) => (
            <span key={c} className={`absolute size-7 border-white ${c}`} />
          ))}
          <span className="absolute inset-3 rounded-20 border border-white/10 bg-black/40" />
          <span className="absolute inset-x-5 top-1/2 h-0.5 animate-scan bg-white shadow-[0_0_12px_rgb(255_255_255/0.8)]" />
        </div>
        <p className="mt-10 text-15 text-white/80">
          {camera === 'off'
            ? 'Camera unavailable — enter your table code instead'
            : 'Position the code within the frame'}
        </p>
        <p className="mt-6 text-16 text-white/90 italic">Every Quavio session begins with a scan</p>
        {error && (
          <p className="mt-4 rounded-10 bg-danger/20 px-3 py-2 text-13 text-white" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="relative flex flex-col gap-3 px-6 pb-[max(24px,env(safe-area-inset-bottom))]">
        <Button block variant="white" icon={Zap} onClick={() => start()} loading={busy}>
          Simulate scan · Skygarden T-04
        </Button>
        <Button
          block
          variant="link"
          icon={Keyboard}
          className="text-white"
          onClick={() => setManual(true)}
        >
          Enter table code instead
        </Button>
      </div>

      <Sheet
        open={manual}
        onClose={() => setManual(false)}
        title="Enter table code"
        subtitle="It’s printed under the QR code on your table."
        footer={
          <Button block icon={ScanLine} type="submit" form="manual-table" loading={busy}>
            Start ordering
          </Button>
        }
      >
        <form id="manual-table" onSubmit={submitManual}>
          <TextField
            label="Table number"
            placeholder="e.g. 04"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value.slice(0, 5))}
            error={manual ? error : ''}
            autoFocus
            prefix="T-"
          />
        </form>
      </Sheet>
    </div>
  );
}
