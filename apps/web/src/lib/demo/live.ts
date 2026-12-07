import { INCOMING_TEMPLATES } from "./data.ts";
import {
  EMPTY_FILTERS, EXAMPLE_CONFIG, evaluateIncoming, filterTransactions, formatArs,
  type DemoConfig, type DemoDecision, type DemoTransaction, type LevelFilter,
} from "./rules.ts";

/**
 * Read-only live feed for the mobile demo (/demo). It reuses the preview's fictitious data and
 * rules; nothing here calls the API or changes the configuration.
 */
export const ARRIVAL_EVERY_MS = 4500;
/** How long a new arrival shows as "Analizando…" before its decision appears. */
export const ANALYSIS_MS = 1400;
export const MAX_FEED = 40;

/** Outcome wording for the client panel (the preview uses the imperative "Aprobar/Revisar/Bloquear"). */
export const OUTCOME_LABELS: Record<DemoDecision, string> = { APPROVE: "Aprobada", REVIEW: "En revisión", BLOCK: "Bloqueada" };

export function arrivalId(index: number): string {
  return `TX-V${String(index + 1).padStart(3, "0")}`;
}

/** The index-th simulated arrival, cycling the preview's templates and evaluated with the example config. */
export function nextArrival(index: number, now: Date, config: DemoConfig = EXAMPLE_CONFIG): DemoTransaction {
  const template = INCOMING_TEMPLATES[index % INCOMING_TEMPLATES.length];
  return evaluateIncoming(template, config, now, arrivalId(index));
}

/** Newest first, without duplicates, capped so the feed does not grow forever. */
export function addToFeed(feed: readonly DemoTransaction[], item: DemoTransaction, max = MAX_FEED): DemoTransaction[] {
  return [item, ...feed.filter(existing => existing.id !== item.id)].slice(0, max);
}

/**
 * Moves the fictitious seed timeline so its newest transaction happened `leadMs` before `now`,
 * keeping the gaps between them. Only dates change; amounts, scores and decisions stay as they are.
 */
export function rebaseTimeline(list: readonly DemoTransaction[], now: Date, leadMs = 60_000): DemoTransaction[] {
  if (list.length === 0) return [];
  const newest = Math.max(...list.map(item => Date.parse(item.datetime)));
  const shift = now.getTime() - leadMs - newest;
  const move = (value: string) => new Date(Date.parse(value) + shift).toISOString();
  return list.map(item => ({ ...item, datetime: move(item.datetime), analyzedAt: move(item.analyzedAt) }));
}

export function countByDecision(list: readonly DemoTransaction[]): Record<DemoDecision, number> {
  const counts: Record<DemoDecision, number> = { APPROVE: 0, REVIEW: 0, BLOCK: 0 };
  for (const item of list) counts[item.decision] += 1;
  return counts;
}

export type QuickFilters = { level: LevelFilter; decision: DemoDecision | "" };
export const NO_QUICK_FILTERS: QuickFilters = Object.freeze({ level: "", decision: "" });

/** The demo only filters by risk level and decision; it reuses the preview's CU-05 filter. */
export function applyQuickFilters(list: readonly DemoTransaction[], filters: QuickFilters): DemoTransaction[] {
  return filterTransactions(list, { ...EMPTY_FILTERS, ...filters });
}

/** Plain-language reason for the decision, built only from the score and the config used. */
export function explainDecision(item: DemoTransaction): string {
  const { config } = item;
  if (item.status === "RULE_APPROVED") {
    return `Se aprobó sin ejecutar el modelo: el monto es menor al mínimo configurado (${formatArs(config.minAmount)}).`;
  }
  if (item.decision === "BLOCK") {
    return `Se bloqueó porque el puntaje de riesgo (${item.score}) alcanzó el umbral de bloqueo (${config.blockThreshold}).`;
  }
  if (item.decision === "REVIEW") {
    return `Se envió a revisión porque el puntaje de riesgo (${item.score}) alcanzó el umbral de revisión (${config.reviewThreshold}), sin llegar al de bloqueo (${config.blockThreshold}).`;
  }
  return `Se aprobó porque el puntaje de riesgo (${item.score}) es menor al umbral de revisión (${config.reviewThreshold}).`;
}

/** Local clock time, e.g. "14:58". */
export function formatClock(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "--:--"
    : new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}
