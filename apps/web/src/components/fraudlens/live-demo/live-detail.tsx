import { formatDateTime } from "@/lib/client/presentation";
import { OUTCOME_LABELS, explainDecision } from "@/lib/demo/live";
import { formatArs, type DemoTransaction } from "@/lib/demo/rules";
import { DecisionIcon, LevelTag } from "./risk-marks";

/** Score scale with the review and block thresholds marked; zones are labeled, not just colored. */
function ScoreScale({ item }: { item: DemoTransaction }) {
  const { reviewThreshold, blockThreshold } = item.config;
  return (
    <div className="ld-scale">
      <div className="ld-scale-track" aria-hidden="true">
        <span className="ld-zone ld-zone-ok" style={{ width: `${reviewThreshold}%` }} />
        <span className="ld-zone ld-zone-warn" style={{ width: `${blockThreshold - reviewThreshold}%` }} />
        <span className="ld-zone ld-zone-bad" style={{ width: `${100 - blockThreshold}%` }} />
        {item.score !== null && <span className="ld-scale-marker" style={{ left: `${item.score}%` }} />}
      </div>
      <div className="ld-scale-ticks" aria-hidden="true">
        <span style={{ left: "0%" }}>0</span>
        <span style={{ left: `${reviewThreshold}%` }}>{reviewThreshold}</span>
        <span style={{ left: `${blockThreshold}%` }}>{blockThreshold}</span>
        <span style={{ left: "100%" }}>100</span>
      </div>
      <div className="ld-scale-zones" aria-hidden="true">
        <span style={{ width: `${reviewThreshold}%` }}>Aprobar</span>
        <span style={{ width: `${blockThreshold - reviewThreshold}%` }}>Revisar</span>
        <span style={{ width: `${100 - blockThreshold}%` }}>Bloquear</span>
      </div>
      <p className="sr-only">Se revisa desde {reviewThreshold} y se bloquea desde {blockThreshold}, sobre 100.</p>
    </div>
  );
}

/** CU-06 for the client panel: why it was decided, signals, score and the data received. */
export default function LiveDetail({ item }: { item: DemoTransaction }) {
  const { config, history } = item;
  return (
    <div className="ld-detail">
      <div className={`ld-verdict ld-verdict-${item.decision.toLowerCase()}`}>
        <DecisionIcon decision={item.decision} />
        <div>
          <p className="ld-verdict-title">{OUTCOME_LABELS[item.decision]}</p>
          <p className="ld-verdict-meta">{item.merchant} · {formatArs(item.amount)}</p>
        </div>
      </div>

      <section className="ld-section" aria-labelledby="ld-why">
        <h3 id="ld-why" className="ld-section-title">Por qué</h3>
        <p>{explainDecision(item)}</p>
      </section>

      <section className="ld-section" aria-labelledby="ld-score">
        <h3 id="ld-score" className="ld-section-title">Puntaje de riesgo</h3>
        <div className="ld-score-row">
          <span className="ld-score-value mono">
            {item.score ?? "s/d"}{item.score !== null && <span className="ld-score-max"> / 100</span>}
          </span>
          <LevelTag item={item} />
        </div>
        {item.score === null
          ? <p className="muted">Sin puntaje: el modelo no se ejecutó.</p>
          : <ScoreScale item={item} />}
      </section>

      <section className="ld-section" aria-labelledby="ld-signals">
        <h3 id="ld-signals" className="ld-section-title">Señales detectadas</h3>
        {item.factors.length
          ? <ul className="ld-signals">{item.factors.map(factor => <li key={factor}>{factor}</li>)}</ul>
          : <p className="muted">{item.status === "RULE_APPROVED" ? "No se analizaron señales." : "Ninguna señal relevante."}</p>}
      </section>

      <section className="ld-section" aria-labelledby="ld-data">
        <h3 id="ld-data" className="ld-section-title">Datos de la compra</h3>
        <dl className="ld-data">
          <div><dt>Comercio</dt><dd>{item.merchant}</dd></div>
          <div><dt>Monto</dt><dd>{formatArs(item.amount)}</dd></div>
          <div><dt>Usuario</dt><dd className="mono">{item.userId}</dd></div>
          <div><dt>País compra / tarjeta</dt><dd>{item.country} / {item.cardCountry}</dd></div>
          <div className="ld-data-wide"><dt>Fecha</dt><dd>{formatDateTime(item.datetime)}</dd></div>
        </dl>
      </section>

      <section className="ld-section" aria-labelledby="ld-history">
        <h3 id="ld-history" className="ld-section-title">Historial del usuario</h3>
        <p>
          {history.count === 0
            ? "Sin compras previas: historial insuficiente."
            : `${history.count} compras, promedio ${history.averageAmount === null ? "s/d" : formatArs(history.averageAmount)}. Comercios habituales: ${history.usualMerchants.join(", ") || "s/d"}.`}
        </p>
      </section>

      <p className="ld-config">
        Reglas vigentes: {config.minAmountEnabled ? `menos de ${formatArs(config.minAmount)} se aprueba sin analizar · ` : ""}revisar desde {config.reviewThreshold} · bloquear desde {config.blockThreshold}.
      </p>
    </div>
  );
}
