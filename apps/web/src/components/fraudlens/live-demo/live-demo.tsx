"use client";

import { useEffect, useRef, useState } from "react";
import { DEMO_TRANSACTIONS } from "@/lib/demo/data";
import {
  ANALYSIS_MS, ARRIVAL_EVERY_MS, NO_QUICK_FILTERS, OUTCOME_LABELS, addToFeed, applyQuickFilters, countByDecision, formatClock,
  nextArrival, rebaseTimeline, type QuickFilters,
} from "@/lib/demo/live";
import { EXAMPLE_CONFIG, LEVEL_LABELS, formatArs, type DemoDecision, type DemoTransaction, type LevelFilter } from "@/lib/demo/rules";
import LiveDetail from "./live-detail";
import { DecisionIcon, LevelShape, LevelTag, OutcomeTag } from "./risk-marks";

/** The first arrival comes quickly so whoever scans the QR sees the flow right away. */
const FIRST_ARRIVAL_MS = 1500;

const DECISION_FILTERS: { value: DemoDecision; label: string }[] = [
  { value: "APPROVE", label: "Aprobadas" },
  { value: "REVIEW", label: "En revisión" },
  { value: "BLOCK", label: "Bloqueadas" },
];

const LEVEL_FILTERS: { value: Exclude<LevelFilter, "">; label: string }[] = [
  ...(Object.entries(LEVEL_LABELS) as [Exclude<LevelFilter, "" | "NONE">, string][]).map(([value, label]) => ({ value, label })),
  { value: "NONE", label: "Sin análisis" },
];

function FeedCard({ item, analyzing, fresh, onOpen }: { item: DemoTransaction; analyzing: boolean; fresh: boolean; onOpen: () => void }) {
  const head = (
    <>
      <span className="ld-card-row">
        <span className="ld-merchant">{item.merchant}</span>
        <span className="ld-amount">{formatArs(item.amount)}</span>
      </span>
      <span className="ld-card-row ld-card-meta">
        <span className="mono">{item.id}</span>
        <time dateTime={item.datetime}>{formatClock(item.datetime)}</time>
      </span>
    </>
  );
  if (analyzing) {
    return (
      <div className="ld-card" data-state="analyzing" aria-busy="true">
        <DecisionIcon decision="ANALYZING" />
        <span className="ld-card-body">
          {head}
          <span className="ld-card-row ld-card-tags"><span className="ld-analyzing">Analizando…</span></span>
        </span>
      </div>
    );
  }
  return (
    <button type="button" className="ld-card" data-decision={item.decision.toLowerCase()} data-fresh={fresh || undefined} onClick={onOpen}>
      <DecisionIcon decision={item.decision} />
      <span className="ld-card-body">
        {head}
        <span className="ld-card-row ld-card-tags">
          <LevelTag item={item} />
          <OutcomeTag decision={item.decision} />
        </span>
      </span>
      <span className="sr-only">. Ver detalle</span>
    </button>
  );
}

/** Read-only client panel preview: fictitious transactions arrive, get a decision and can be inspected. */
export default function LiveDemo() {
  const [feed, setFeed] = useState<DemoTransaction[]>(() => rebaseTimeline(DEMO_TRANSACTIONS, new Date()));
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [lastDecided, setLastDecided] = useState<DemoTransaction | null>(null);
  const [live, setLive] = useState(true);
  const [filters, setFilters] = useState<QuickFilters>(NO_QUICK_FILTERS);
  const [selected, setSelected] = useState<DemoTransaction | null>(null);
  const arrivals = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!live) return;
    let timer: ReturnType<typeof setTimeout>;
    const arrive = (delay: number) => {
      timer = setTimeout(() => {
        const item = nextArrival(arrivals.current++, new Date());
        setFeed(current => addToFeed(current, item));
        setAnalyzingId(item.id);
        // Not cleared on pause: an arrival already under analysis always gets its decision.
        setTimeout(() => {
          setAnalyzingId(current => (current === item.id ? null : current));
          setLastDecided(item);
        }, ANALYSIS_MS);
        arrive(ARRIVAL_EVERY_MS);
      }, delay);
    };
    arrive(arrivals.current === 0 ? FIRST_ARRIVAL_MS : ARRIVAL_EVERY_MS);
    return () => clearTimeout(timer);
  }, [live]);

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  const decided = feed.filter(item => item.id !== analyzingId);
  const analyzing = feed.find(item => item.id === analyzingId) ?? null;
  const counts = countByDecision(decided);
  const visible = applyQuickFilters(decided, filters);
  const filtered = Boolean(filters.level || filters.decision);

  const toggle = <K extends keyof QuickFilters>(key: K, value: QuickFilters[K]) =>
    setFilters(current => ({ ...current, [key]: current[key] === value ? "" : value }));

  return (
    <div className="ld-body">
      <aside className="ld-side" aria-label="Resumen y filtros">
        <div className="ld-live-row">
          <button type="button" className="ld-live" aria-pressed={live} onClick={() => setLive(value => !value)}>
            <span className="ld-live-dot" aria-hidden="true" />
            {live ? "En vivo" : "En pausa"}
            <span className="ld-live-action">{live ? "Pausar" : "Reanudar"}</span>
          </button>
          <p className="ld-rules">Revisar desde {EXAMPLE_CONFIG.reviewThreshold} · bloquear desde {EXAMPLE_CONFIG.blockThreshold}</p>
        </div>

        <div className="ld-counters" role="group" aria-label="Filtrar por decisión">
          {DECISION_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={`ld-counter ld-counter-${value.toLowerCase()}`}
              aria-pressed={filters.decision === value}
              onClick={() => toggle("decision", value)}
            >
              <DecisionIcon decision={value} />
              <span className="ld-counter-value mono">{counts[value]}</span>
              <span className="ld-counter-label">{label}</span>
            </button>
          ))}
        </div>

        <div className="ld-levels" role="group" aria-labelledby="ld-levels-title">
          <span id="ld-levels-title" className="ld-levels-title">Nivel de riesgo</span>
          <div className="ld-chips">
            {LEVEL_FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={`ld-chip ld-level-${value.toLowerCase()}`}
                aria-pressed={filters.level === value}
                onClick={() => toggle("level", value)}
              >
                <LevelShape level={value} />{label}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <section className="ld-feed" aria-labelledby="ld-feed-title">
        <header className="ld-feed-head">
          <h2 id="ld-feed-title" className="ld-feed-title">Últimas transacciones</h2>
          <p className="ld-feed-count">
            {filtered ? `${visible.length} de ${decided.length}` : `${decided.length} analizadas`}
            {filtered && <button type="button" className="ld-clear" onClick={() => setFilters(NO_QUICK_FILTERS)}>Quitar filtros</button>}
          </p>
        </header>
        <p className="sr-only" aria-live="polite">
          {lastDecided ? `Nueva transacción ${lastDecided.id}, ${lastDecided.merchant}: ${OUTCOME_LABELS[lastDecided.decision]}.` : ""}
        </p>
        <ul className="ld-list">
          {analyzing && (
            <li key={analyzing.id} className="ld-item ld-item-new">
              <FeedCard item={analyzing} analyzing fresh={false} onOpen={() => undefined} />
            </li>
          )}
          {visible.map(item => (
            <li key={item.id} className="ld-item">
              <FeedCard item={item} analyzing={false} fresh={item.id === lastDecided?.id} onOpen={() => setSelected(item)} />
            </li>
          ))}
        </ul>
        {visible.length === 0 && (
          <div className="ld-empty">
            <p>Ninguna transacción coincide con los filtros.</p>
            <button type="button" className="ld-clear" onClick={() => setFilters(NO_QUICK_FILTERS)}>Ver todas</button>
          </div>
        )}
      </section>

      <dialog
        ref={dialog}
        className="ld-sheet"
        aria-labelledby="ld-sheet-title"
        onClose={() => setSelected(null)}
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      >
        {selected && (
          <>
            <header className="ld-sheet-head">
              <div>
                <p className="ld-sheet-eyebrow">Detalle de la transacción</p>
                <h2 id="ld-sheet-title" className="ld-sheet-title mono">{selected.id}</h2>
              </div>
              <button type="button" className="ld-close" onClick={() => dialog.current?.close()} aria-label="Cerrar detalle">
                <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              </button>
            </header>
            <LiveDetail item={selected} />
          </>
        )}
      </dialog>
    </div>
  );
}
