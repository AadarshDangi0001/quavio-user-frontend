import { Keyboard, LoaderCircle, QrCode, ScanLine, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import scanBg from '@/assets/images/onboarding/scan-bg.webp';
import { Button, ErrorState, Sheet, TextField } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { scanTable } from '@/services/venue';
import { notify } from '@/utils/notify';

/** Starts the table session and opens the menu. Shared by the scanner and /t/:tableId. */
function useStartSession() {
  const { refreshDine, refreshCart, refreshTab } = useApp();
  return async (payload) => {
    const { venue, session } = await scanTable(payload);
    await Promise.all([refreshDine(), refreshCart(), refreshTab()]);
    notify(`Welcome to ${venue.name} · Table ${session.table}`);
    return { venue, session };
  };
}

/**
 * /t/:tableId — what a table's QR code opens (printed by the restaurant dashboard).
 * Starts the session at that table and goes straight to the menu; no sign-in needed to browse.
 */
export function TableEntryPage() {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const startSession = useStartSession();
  const [error, setError] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startSession(tableId)
      .then(() => navigate('/menu', { replace: true }))
      .catch(setError);
    // runs once per QR open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableId]);

  if (error)
    return (
      <ErrorState
        className="min-h-dvh justify-center px-6"
        error={
          error.status === 404
            ? Object.assign(
                new Error('This table QR isn’t valid any more. Ask the staff for help.'),
                {
                  status: 404,
                },
              )
            : error
        }
        onRetry={() => navigate('/scan', { replace: true })}
      />
    );
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 text-ink-2">
      <LoaderCircle size={28} className="animate-spin text-brand" aria-hidden />
      <p className="text-15">Opening your table…</p>
    </div>
  );
}

/** Returns detect(video) → QR text or null, using BarcodeDetector or jsQR. */
async function makeDetector() {
  if ('BarcodeDetector' in window) {
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    return async (video) => (await detector.detect(video))[0]?.rawValue || null;
  }
  const { default: jsQR } = await import('jsqr');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return async (video) => {
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return null;
    // Downscale big camera frames: faster, and QR codes are large on the screen.
    const scale = Math.min(1, 640 / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return (
      jsQR(data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' })?.data || null
    );
  };
}

/**
 * 01 · QR scanner. Uses the camera with BarcodeDetector (Chrome/Android) or jsQR (iOS Safari
 * and others). Without a camera, "Enter table number" works once you've scanned here before.
 */
export default function ScanPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { venue } = useApp();
  const startSession = useStartSession();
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
      await startSession(payload);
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
        // Chrome/Android have BarcodeDetector; iOS Safari doesn't, so decode frames with
        // jsQR there (loaded only when needed). A few frames a second is plenty.
        const detect = await makeDetector();
        let last = 0;
        const loop = async (t = 0) => {
          if (!live || done.current) return;
          if (t - last > 150) {
            last = t;
            try {
              const text = await detect(video.current);
              if (text) return start(text);
            } catch {
              /* frame not ready */
            }
          }
          raf = requestAnimationFrame(loop);
        };
        loop();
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

  /** Table number at the restaurant you're already at (a QR can't tell us the restaurant here). */
  const submitManual = (e) => {
    e.preventDefault();
    const number = String(Number(code.trim().replace(/^T-?/i, '')));
    const table = venue?.tableList?.find((t) => t.label === number);
    if (!venue) return setError('Scan the QR on your table to start');
    if (!table) return setError(`Table ${code} isn’t a table at ${venue.name}`);
    start(table.id);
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
        {busy && (
          <p className="flex items-center justify-center gap-2 text-15 text-white/90">
            <QrCode size={18} /> Opening your table…
          </p>
        )}
        {venue && (
          <Button
            block
            variant="link"
            icon={Keyboard}
            className="text-white"
            onClick={() => setManual(true)}
          >
            Enter table number at {venue.name}
          </Button>
        )}
      </div>

      <Sheet
        open={manual}
        onClose={() => setManual(false)}
        title="Enter table number"
        subtitle={`Moved tables at ${venue?.name || 'this restaurant'}? Type the number on your new table.`}
        footer={
          <Button block icon={ScanLine} type="submit" form="manual-table" loading={busy}>
            Start ordering
          </Button>
        }
      >
        <form id="manual-table" onSubmit={submitManual}>
          <TextField
            label="Table number"
            placeholder="e.g. 4"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
            error={manual ? error : ''}
            autoFocus
          />
        </form>
      </Sheet>
    </div>
  );
}
