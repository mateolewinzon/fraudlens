import { LEVEL_LABELS, levelOf, type DemoDecision, type DemoTransaction, type RiskLevel } from "@/lib/demo/rules";
import { OUTCOME_LABELS } from "@/lib/demo/live";

/*
 * The color never goes alone: every risk level has its own shape and text, and every decision
 * its own icon and text. Shapes grow more angular as the risk rises.
 */
type Level = RiskLevel | "NONE";

const SHAPES: Record<Level, React.ReactNode> = {
  LOW: <circle cx="6" cy="6" r="5" />,
  MEDIUM: <path d="M6 .8 11.4 10.6H.6Z" />,
  HIGH: <path d="M6 .4 11.6 6 6 11.6.4 6Z" />,
  CRITICAL: <path d="M3.7.5h4.6l3.2 3.2v4.6l-3.2 3.2H3.7L.5 8.3V3.7Z" />,
  NONE: <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />,
};

export function LevelShape({ level }: { level: Level }) {
  return <svg className="ld-shape" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" fill="currentColor">{SHAPES[level]}</svg>;
}

export function levelText(item: DemoTransaction): string {
  const level = levelOf(item);
  return level === "NONE" ? "Sin análisis" : LEVEL_LABELS[level];
}

/** Risk level with shape, text and, when the model ran, the score. */
export function LevelTag({ item }: { item: DemoTransaction }) {
  const level = levelOf(item);
  return (
    <span className={`ld-level ld-level-${level.toLowerCase()}`}>
      <LevelShape level={level} />
      Riesgo {levelText(item).toLowerCase()}
      {item.score !== null && <span className="ld-level-score mono">{item.score}</span>}
    </span>
  );
}

const ICONS: Record<DemoDecision | "ANALYZING", React.ReactNode> = {
  APPROVE: <path d="m5 10.5 3.2 3.2L15 6.8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />,
  REVIEW: (
    <g fill="currentColor">
      <rect x="8.9" y="4.5" width="2.2" height="7.5" rx="1.1" />
      <circle cx="10" cy="15" r="1.3" />
    </g>
  ),
  BLOCK: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="10" cy="10" r="5.6" />
      <path d="m6 14 8-8" />
    </g>
  ),
  ANALYZING: <path className="ld-spinner" d="M10 3.5a6.5 6.5 0 1 1-6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
};

/** Round icon that leads every transaction: check, exclamation, prohibition or spinner. */
export function DecisionIcon({ decision }: { decision: DemoDecision | "ANALYZING" }) {
  return (
    <span className={`ld-icon ld-icon-${decision.toLowerCase()}`} aria-hidden="true">
      <svg viewBox="0 0 20 20" width="20" height="20">{ICONS[decision]}</svg>
    </span>
  );
}

export function OutcomeTag({ decision }: { decision: DemoDecision }) {
  return <span className={`ld-outcome ld-outcome-${decision.toLowerCase()}`}>{OUTCOME_LABELS[decision]}</span>;
}
