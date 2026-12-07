import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from "react";

type Tag = "h1" | "h2" | "h3" | "h4" | "p" | "div" | "span";
type Phase =
  | "idle"
  | "typing"
  | "thinking"
  | "streaming"
  | "suggested"
  | "accepted"
  | "selecting"
  | "clearing"
  | "done";

export type GhostTypeHandle = {
  /** Accept the current suggestion. */
  accept: () => void;
  /** Skip to the next suggestion. */
  next: () => void;
  /** Start over from an empty headline. */
  restart: () => void;
};

export interface GhostTypeProps {
  /** Headline text that types first and stays. */
  text?: string;
  /** Ghost endings shown in sequence. Start each with a space. */
  completions?: string[];
  as?: Tag;
  id?: string;
  textColor?: string;
  /** Caret, accept sweep and selection colour. */
  accentColor?: string;
  /** Ghost text opacity relative to the text colour. */
  ghostOpacity?: number;
  fontFamily?: string;
  /** Px. Scales down on narrow screens (never wider than 11vw). */
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  /** Em. */
  letterSpacing?: number;
  /** Where the headline sits; the text inside stays left-aligned. */
  align?: "left" | "center" | "right";
  /** Ms per typed character, with natural variation. */
  typeSpeed?: number;
  /** Ms between streamed ghost words (characters stream 3x faster). */
  streamSpeed?: number;
  streamBy?: "word" | "char";
  /** Ms before a suggestion appears. */
  thinkDelay?: number;
  /** Ms a full suggestion waits before it is accepted. */
  acceptDelay?: number;
  /** Ms the accepted sentence stays before the next suggestion. */
  holdDelay?: number;
  clearStyle?: "select" | "backspace";
  caret?: "bar" | "block" | "underscore";
  caretBlink?: boolean;
  hint?: boolean;
  hintLabel?: string;
  /** Sweep the accent colour through an accepted ending. */
  sweep?: boolean;
  /** Cycle completions forever; off stops on the last one. */
  loop?: boolean;
  startOnView?: boolean;
  pauseOnHover?: boolean;
  /** Click accepts the suggestion, or skips to the next one. */
  clickToAccept?: boolean;
  paused?: boolean;
  /**
   * Render the text and first completion already in place (no initial typing),
   * then start cycling. Best for above-the-fold headlines: the full sentence is
   * in the server HTML, so it paints immediately.
   */
  prefill?: boolean;
  onAccept?: (completion: string, index: number) => void;
  ref?: Ref<GhostTypeHandle>;
  className?: string;
  style?: CSSProperties;
}

interface State {
  phase: Phase;
  typed: number; // characters of `text` shown
  index: number; // current completion
  shown: number; // streamed units of the current completion
  kept: number; // characters of the accepted ending left while backspacing
  quiet: boolean; // accepted without the sweep (prefilled first sentence)
}

const START: State = { phase: "idle", typed: 0, index: 0, shown: 0, kept: 0, quiet: false };
const SELECT_MS = 420;
const SWEEP_SPREAD_MS = 600;

const splitUnits = (s: string, by: "word" | "char") =>
  by === "char" ? Array.from(s) : (s.match(/\s*\S+\s*$|\s*\S+/g) ?? []);

/**
 * A headline that types itself, then offers editor-style ghost completions
 * that get accepted, cleared and replaced. Screen readers get one static
 * sentence (text + first completion); the animation is aria-hidden.
 * Space for the longest sentence is reserved up front, so nothing shifts.
 */
export default function GhostType({
  text = "Build anything",
  completions = [" with a single prompt.", " for your whole team."],
  as = "h2",
  id,
  textColor = "#FAFAFA",
  accentColor = "#8B5CF6",
  ghostOpacity = 0.38,
  fontFamily,
  fontSize = 58,
  fontWeight = 600,
  lineHeight = 1.08,
  letterSpacing = -0.03,
  align = "center",
  typeSpeed = 45,
  streamSpeed = 70,
  streamBy = "word",
  thinkDelay = 600,
  acceptDelay = 1200,
  holdDelay = 1800,
  clearStyle = "select",
  caret = "bar",
  caretBlink = true,
  hint = true,
  hintLabel = "Tab",
  sweep = true,
  loop = true,
  startOnView = true,
  pauseOnHover = true,
  clickToAccept = true,
  paused = false,
  prefill = false,
  onAccept,
  ref,
  className = "",
  style,
}: GhostTypeProps) {
  const Root = as as "div";
  const rootRef = useRef<HTMLDivElement>(null);
  const [s, setS] = useState<State>(() => (prefill ? { ...START, typed: text.length } : START));
  const [started, setStarted] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [reduced, setReduced] = useState(false);

  const count = completions.length;
  const current = completions[s.index] ?? "";
  const units = useMemo(() => splitUnits(current, streamBy), [current, streamBy]);
  const isLast = s.index >= count - 1;

  // Move on to the next completion (or stop on the last one when not looping).
  const advance = (st: State): State => {
    if (count === 0 || (st.index >= count - 1 && !loop)) return { ...st, phase: "done" };
    return { ...st, phase: "thinking", index: (st.index + 1) % count, shown: 0, kept: 0, quiet: false };
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Start right away, or the first time the headline scrolls into view.
  useEffect(() => {
    if (started) return;
    const el = rootRef.current;
    if (!startOnView || !el || !("IntersectionObserver" in window)) {
      setStarted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [started, startOnView]);

  useEffect(() => {
    if (!started || s.phase !== "idle") return;
    setS(prefill && count ? { ...START, typed: text.length, phase: "accepted", quiet: true } : { ...START, phase: "typing" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, s.phase]);

  const active = started && !paused && !(pauseOnHover && hovered) && !reduced;

  // One timer per step. Pausing clears it; resuming replays that step's delay.
  useEffect(() => {
    if (!active) return;
    let delay = 0;
    let next: State;
    switch (s.phase) {
      case "typing": {
        if (s.typed >= text.length) {
          next = count ? { ...s, phase: "thinking" } : { ...s, phase: "done" };
          break;
        }
        const prev = text[s.typed - 1] ?? "";
        delay = typeSpeed * (0.55 + Math.random() * 0.9) + (/[.,!?;:]/.test(prev) ? typeSpeed * 3 : 0);
        next = { ...s, typed: s.typed + 1 };
        break;
      }
      case "thinking":
        delay = thinkDelay;
        next = { ...s, phase: units.length ? "streaming" : "suggested", shown: units.length ? 1 : 0 };
        break;
      case "streaming":
        if (s.shown < units.length) {
          delay = streamBy === "word" ? streamSpeed : streamSpeed / 3;
          next = { ...s, shown: s.shown + 1 };
        } else {
          next = { ...s, phase: "suggested" };
        }
        break;
      case "suggested":
        delay = acceptDelay;
        next = { ...s, phase: "accepted" };
        break;
      case "accepted":
        if (isLast && !loop) {
          next = { ...s, phase: "done" };
          break;
        }
        delay = holdDelay;
        next = clearStyle === "select" ? { ...s, phase: "selecting" } : { ...s, phase: "clearing", kept: current.length };
        break;
      case "selecting":
        delay = SELECT_MS;
        next = advance(s);
        break;
      case "clearing":
        if (s.kept > 0) {
          delay = Math.max(16, typeSpeed * 0.5);
          next = { ...s, kept: s.kept - 1 };
        } else {
          next = advance(s);
        }
        break;
      default:
        return;
    }
    const t = window.setTimeout(() => setS(next), delay);
    return () => window.clearTimeout(t);
  });

  const onAcceptRef = useRef(onAccept);
  useEffect(() => {
    onAcceptRef.current = onAccept;
  });
  useEffect(() => {
    if (s.phase === "accepted") onAcceptRef.current?.(completions[s.index], s.index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.phase, s.index]);

  const accept = () =>
    setS((st) =>
      count && (st.phase === "thinking" || st.phase === "streaming" || st.phase === "suggested")
        ? { ...st, phase: "accepted" }
        : st,
    );
  const next = () =>
    setS((st) => {
      if (st.phase === "idle" || st.phase === "typing")
        return { ...st, typed: text.length, phase: count ? "thinking" : "done" };
      if (st.phase === "done") return st;
      return advance(st);
    });
  const restart = () => setS(started ? { ...START, phase: "typing" } : START);

  useImperativeHandle(ref, () => ({ accept, next, restart }));

  const handleClick = () => {
    if (!clickToAccept || reduced) return;
    if (s.phase === "streaming" || s.phase === "suggested") accept();
    else next();
  };

  // What to draw for the current step.
  let solid = text.slice(0, s.typed);
  let accepted = "";
  // The whole ghost ending is laid out from the start, with units not yet
  // streamed kept invisible, so each word wraps to its final line up front
  // instead of jumping down once it outgrows the line.
  let ghost: string[] = [];
  if (reduced) solid = text + (completions[0] ?? "");
  else if (s.phase === "streaming" || s.phase === "suggested") ghost = units;
  else if (s.phase === "idle" && prefill) accepted = completions[0] ?? "";
  else if (s.phase === "accepted" || s.phase === "selecting" || s.phase === "done") accepted = count ? current : "";
  else if (s.phase === "clearing") accepted = current.slice(0, s.kept);

  const showCaret = !reduced && s.phase !== "selecting";
  const blink = caretBlink && !["typing", "streaming", "clearing"].includes(s.phase);
  const sweeping = sweep && s.phase === "accepted" && !s.quiet;
  const charGap = Math.min(24, SWEEP_SPREAD_MS / Math.max(1, accepted.length));

  const rootStyle = {
    "--gt-accent": accentColor,
    "--gt-ghost": ghostOpacity,
    "--gt-size": `${fontSize}px`,
    color: textColor,
    fontFamily,
    fontWeight,
    lineHeight,
    letterSpacing: `${letterSpacing}em`,
    ...style,
  } as CSSProperties;

  const hintEl = (visible: boolean) => (
    <kbd className="gt-hint" style={visible ? undefined : { animation: "none" }}>
      {hintLabel}
    </kbd>
  );

  return (
    <Root
      ref={rootRef}
      id={id}
      className={`ghost-type ${className}`.trim()}
      style={rootStyle}
      data-align={align}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onClick={handleClick}
    >
      <span className="sr-only">{text + (completions[0] ?? "")}</span>
      <span className="gt-stage" aria-hidden="true">
        {(count ? completions : [""]).map((c, i) => (
          <span key={i} className="gt-sizer">
            {text + c}
            {hint && count > 0 && hintEl(false)}
          </span>
        ))}
        <span className="gt-live">
          {solid}
          {accepted &&
            (sweeping ? (
              <span className="gt-sweep" key={`sweep-${s.index}`}>
                {Array.from(accepted).map((ch, i) => (
                  <span key={i} style={{ animationDelay: `${Math.round(i * charGap)}ms` }}>
                    {ch}
                  </span>
                ))}
              </span>
            ) : (
              <SelectableEnding text={accepted} selected={s.phase === "selecting"} />
            ))}
          {showCaret && <span className="gt-caret" data-shape={caret} data-blink={blink || undefined} />}
          {ghost.length > 0 && (
            <span className="gt-ghost">
              {ghost.map((u, i) => (
                <span key={i} className={i < s.shown ? undefined : "gt-pending"}>
                  {u}
                </span>
              ))}
            </span>
          )}
          {hint && s.phase === "suggested" && !reduced && hintEl(true)}
        </span>
      </span>
    </Root>
  );
}

/** Accepted ending; when selected, the leading space stays outside the highlight. */
function SelectableEnding({ text, selected }: { text: string; selected: boolean }) {
  if (!selected) return <span>{text}</span>;
  const lead = text.match(/^\s*/)?.[0] ?? "";
  return (
    <span>
      {lead}
      <span className="gt-selected">{text.slice(lead.length)}</span>
    </span>
  );
}
