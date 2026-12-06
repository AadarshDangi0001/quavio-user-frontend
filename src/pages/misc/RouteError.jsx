import { TriangleAlert } from 'lucide-react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';

/** Shown when a screen throws while rendering (or a lazy chunk fails to load after a deploy). */
export default function RouteError() {
  const error = useRouteError();
  const chunk = /dynamically imported module|Failed to fetch/i.test(error?.message || '');
  const title = isRouteErrorResponse(error)
    ? `${error.status} · ${error.statusText}`
    : chunk
      ? 'A new version is available'
      : 'Something went wrong';
  return (
    <div className="frame flex min-h-dvh flex-col items-center justify-center gap-4 bg-white px-8 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-danger-wash text-danger">
        <TriangleAlert size={28} aria-hidden />
      </span>
      <h1 className="text-22 font-semibold text-ink-1">{title}</h1>
      <p className="text-15 text-ink-2">
        {chunk
          ? 'Reload to get the latest Quavio.'
          : 'Please try again. If it keeps happening, ask your server for help.'}
      </p>
      {import.meta.env.DEV && error?.message && (
        <pre className="max-w-full overflow-auto rounded-12 bg-sand p-3 text-left text-11 text-ink-2">
          {error.message}
        </pre>
      )}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-11 rounded-12 bg-brand px-5 text-15 font-semibold text-white"
        >
          Reload
        </button>
        <a
          href="/home"
          className="flex h-11 items-center rounded-12 border-[1.5px] border-brand px-5 text-15 font-semibold text-brand"
        >
          Go home
        </a>
      </div>
    </div>
  );
}
