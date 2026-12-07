"use client";

import dynamic from "next/dynamic";

function LiveDemoSkeleton() {
  return (
    <div className="ld-body" aria-busy="true">
      <p className="sr-only">Cargando la demostración…</p>
      <div className="ld-side skeleton" aria-hidden="true"><span /><span /><span /></div>
      <div className="ld-feed skeleton" aria-hidden="true"><span /><span /><span /><span /></div>
    </div>
  );
}

/**
 * Rendered only in the browser: the feed is built from the visitor's clock and time zone,
 * so server-rendered times would never match.
 */
const LiveDemo = dynamic(() => import("./live-demo"), { ssr: false, loading: LiveDemoSkeleton });

export default function LiveDemoLoader() {
  return <LiveDemo />;
}
