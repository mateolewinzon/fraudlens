import type { Metadata } from "next";
import Image from "next/image";
import LiveDemoLoader from "@/components/fraudlens/live-demo/live-demo-loader";

export const metadata: Metadata = {
  title: "FraudLens | Demostración en vivo",
  description: "Así decide FraudLens: transacciones ficticias analizadas en tiempo real.",
};

/** Mobile-first, read-only demo reached from the QR in the final presentation. Never calls the API. */
export default function DemoPage() {
  return (
    <div className="ld">
      <header className="ld-header">
        <span className="ld-brand" role="img" aria-label="FraudLens">
          <Image className="ld-logo ld-logo-light" src="/brand/logo-completo-modo-claro.png" alt="" width={1429} height={370} priority />
          <Image className="ld-logo ld-logo-dark" src="/brand/logo-completo-modo-oscuro.png" alt="" width={1429} height={370} priority />
        </span>
        <p className="ld-notice">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 7v4.2M8 4.6v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          Datos ficticios · demostración
        </p>
      </header>
      <main className="ld-content">
        <div className="ld-intro">
          <h1 className="ld-title">Transacciones en tiempo real</h1>
          <p className="ld-lead">Cada compra recibe un puntaje de riesgo y FraudLens decide al instante: la aprueba, la envía a revisión o la bloquea. Tocá una para ver por qué.</p>
        </div>
        <LiveDemoLoader />
      </main>
      <footer className="ld-footer">FraudLens · MVP. Vista de demostración: no usa la API ni datos reales.</footer>
    </div>
  );
}
