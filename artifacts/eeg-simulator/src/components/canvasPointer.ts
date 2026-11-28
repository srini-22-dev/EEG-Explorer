import React, { useEffect, useRef, useState } from 'react';
import { isAux, type Montage } from '../utils/montages';
import { SENSITIVITY_VALUES, type Sensitivity, type SimSettings } from '../utils/simTypes';
import { setHoverChannels, toggleClickChannel } from '../utils/highlightStore';
import { PX_PER_MM_X, pxPerMmFromHeight, pxPerUV as calcPxPerUV, ecgScale } from '../utils/displayGeometry';
import { buildLayout, getChannelAtY, GAP_UNITS } from './canvasLayout';
import { FFT_BANDS } from '../utils/fftBands';
import { haptic } from '../utils/haptics';

/**
 * What the mouse and keyboard do on the trace (EEGCanvas): while running, hover and
 * click highlight a channel; while frozen, two clicks place a caliper and a drag
 * draws a measuring box; Space freezes and resumes, Escape clears the measurements.
 * The render loop draws the measurements with `drawMeasureTools`.
 */

type Point = { x: number, y: number, t: number, v: number, isEcg: boolean };
// Drag-to-measure (owner, 2026-11-16): while frozen, a drag draws a box whose
// width is a duration and whose height is a voltage, read on the row the drag
// started on. A plain click still places caliper points; the click that ends a
// drag is swallowed so it does not place one too.
type MeasureBox = { x0: number; y0: number; x1: number; y1: number; scale: number; isEcg: boolean };

/** The measurements on the page, read by the render loop every frame. */
export type MeasureTools = {
  points: { a: Point | null, b: Point | null };
  /** The box being dragged, if any. */
  drag: MeasureBox | null;
  /** The last box kept. */
  box: MeasureBox | null;
};

export function useCanvasPointer({
  canvasRef, montage, settingsRef, frozenRef, elapsedRef, isFrozen, setIsFrozen, graphHover,
  markHitsRef, onMarkClick, onSetSensitivity,
}: {
  /** A two-finger pinch on the trace chose this sensitivity. */
  onSetSensitivity?: (s: Sensitivity) => void;
  /** Where the marks were drawn last frame (EEGCanvas), for a click or tap on one. */
  markHitsRef: React.MutableRefObject<{ x0: number; y0: number; x1: number; y1: number; id: string; tag: boolean }[]>;
  onMarkClick?: (patternId: string) => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  montage: Montage;
  settingsRef: React.MutableRefObject<SimSettings>;
  frozenRef: React.MutableRefObject<boolean>;
  elapsedRef: React.MutableRefObject<number>;
  isFrozen: boolean;
  setIsFrozen: (b: boolean) => void;
  graphHover: boolean;
}) {
  const tools = useRef<MeasureTools>({ points: { a: null, b: null }, drag: null, box: null }).current;
  const [hasMeasurePoints, setHasMeasurePoints] = useState(false);
  const swallowClickRef = useRef(false);

  // Pinch to change sensitivity (owner, 2026-11-29), as a photo is zoomed: fingers
  // moving apart vertically make the waves taller (fewer µV per mm), together shorter.
  // Each 30% change in the fingers' vertical distance is one step of the top bar's
  // list, so the page only ever shows a calibrated sensitivity the bar also offers.
  const touchesY = useRef(new Map<number, number>()).current;
  const pinch = useRef<{ startDist: number; startIdx: number; idx: number } | null>(null);
  const fingerDist = () => {
    const [a, b] = [...touchesY.values()];
    return Math.max(40, Math.abs(a - b));
  };

  // A montage change redraws the page with other rows, so the calipers go.
  useEffect(() => {
    tools.points = { a: null, b: null };
    setHasMeasurePoints(false);
  }, [montage]);

  /** The row nearest `y` and the scale it is drawn with (px per µV, or per mV for ECG). */
  const rowScaleAt = (y: number, h: number) => {
    const layout = buildLayout(montage);
    let closestRow = layout[0];
    let minDist = Infinity;
    for (const row of layout) {
      if (row.channelIndex < 0) continue;
      const dist = Math.abs(y - row.centerFrac * h);
      if (dist < minDist) { minDist = dist; closestRow = row; }
    }
    const nonSp   = layout.filter(r => r.channelIndex >= 0).length;
    const totalU  = nonSp + (layout.length - nonSp) * GAP_UNITS;
    const pxPerMm = pxPerMmFromHeight(h, totalU);
    const isEcg = closestRow.channelIndex >= 0
      && isAux(montage.channels[closestRow.channelIndex]);
    return { row: closestRow, isEcg, scale: isEcg ? ecgScale(pxPerMm) : calcPxPerUV(pxPerMm, settingsRef.current.sensitivity) };
  };

  const canvasXY = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  // The mark under a point. A mark's name can always be tapped; its arrow only while
  // the trace runs, since a frozen page is for measuring and an arrow sits a few
  // pixels from the very peak a caliper goes on. A finger gets a wider target.
  const markAt = (x: number, y: number): string | null => {
    if (!onMarkClick) return null;
    const pad = window.matchMedia?.('(pointer: coarse)').matches ? 8 : 2;
    const hits = markHitsRef.current;
    for (let i = hits.length - 1; i >= 0; i--) {
      const m = hits[i];
      if (!m.tag && frozenRef.current) continue;
      if (x >= m.x0 - pad && x <= m.x1 + pad && y >= m.y0 - pad && y <= m.y1 + pad) return m.id;
    }
    return null;
  };
  // Pointer events, so a finger measures as a mouse does: a tap places a caliper point
  // (the click that follows it), a drag draws a box. Capturing the pointer keeps the
  // drag going when it leaves the canvas.
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // A touch drag is not always followed by a click to swallow; a new press starts clean.
    swallowClickRef.current = false;
    if (e.pointerType === 'touch') {
      touchesY.set(e.pointerId, e.clientY);
      if (touchesY.size === 2 && onSetSensitivity) {
        tools.drag = null; // the first finger was not starting a box after all
        const startIdx = Math.max(0, SENSITIVITY_VALUES.indexOf(settingsRef.current.sensitivity));
        pinch.current = { startDist: fingerDist(), startIdx, idx: startIdx };
        return;
      }
    }
    if (!frozenRef.current || e.button !== 0 || !canvasRef.current) return;
    canvasRef.current.setPointerCapture?.(e.pointerId);
    const { x, y } = canvasXY(e);
    const { scale, isEcg } = rowScaleAt(y, canvasRef.current.clientHeight);
    tools.drag = { x0: x, y0: y, x1: x, y1: y, scale, isEcg };
  };
  const onMouseUp = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (e?.pointerType === 'touch') {
      touchesY.delete(e.pointerId);
      if (pinch.current) {
        // The lift that ends a pinch is not a tap.
        swallowClickRef.current = true;
        if (touchesY.size < 2) pinch.current = null;
        return;
      }
    }
    const d = tools.drag;
    if (!d) return;
    if (e) { const { x, y } = canvasXY(e); d.x1 = x; d.y1 = y; }
    tools.drag = null;
    if (Math.hypot(d.x1 - d.x0, d.y1 - d.y0) > 4) {
      tools.box = d;
      swallowClickRef.current = true;
    }
  };

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (swallowClickRef.current) { swallowClickRef.current = false; return; }
    const at = canvasXY(e);
    const hit = markAt(at.x, at.y);
    if (hit) { onMarkClick!(hit); return; }

    if (!frozenRef.current) {
      // Not frozen: clicks toggle a persistent channel highlight instead of measuring.
      const rect = canvas.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const idx = getChannelAtY(buildLayout(montage), y, canvas.clientHeight);
      if (idx !== null) toggleClickChannel(idx);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const currentSettings = settingsRef.current;
    const pxPerSec  = currentSettings.speed * PX_PER_MM_X;
    const currentT = elapsedRef.current;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    const clickT = currentT - (w - x) / pxPerSec;

    // Invert exactly the mapping the renderer used to draw this row. `traceY` is
    // `centerY + v * scale`, so the inverse is `(y - centerY) / scale` — and
    // `scale` must be the SAME one that row was drawn with, or the caliper
    // measures a curve it did not plot. The ECG row is drawn through `ecgScale`
    // (mV, and negated, being a limb lead); `rowScaleAt` branches on it, which was
    // once the whole fix for a caliper off by ~14x and the wrong sign there.
    const { row: closestRow, scale: clickScale, isEcg } = rowScaleAt(y, h);
    const clickV = (y - closestRow.centerFrac * h) / clickScale;

    const point = { x, y, t: clickT, v: clickV, isEcg };

    const currentPoints = tools.points;
    if (!currentPoints.a || (currentPoints.a && currentPoints.b)) {
      tools.points = { a: point, b: null };
    } else {
      tools.points = { a: currentPoints.a, b: point };
    }
    haptic();
    setHasMeasurePoints(!hasMeasurePoints);
  };

  const onMouseMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch' && touchesY.has(e.pointerId)) {
      touchesY.set(e.pointerId, e.clientY);
      const p = pinch.current;
      if (p && touchesY.size === 2) {
        const steps = Math.round(Math.log(fingerDist() / p.startDist) / Math.log(1.3));
        const idx = Math.min(SENSITIVITY_VALUES.length - 1, Math.max(0, p.startIdx - steps));
        if (idx !== p.idx) {
          p.idx = idx;
          onSetSensitivity?.(SENSITIVITY_VALUES[idx]);
          haptic();
        }
        return;
      }
    }
    if (tools.drag) {
      const { x, y } = canvasXY(e);
      tools.drag.x1 = x;
      tools.drag.y1 = y;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    // A pointing hand over a mark says it can be clicked; elsewhere the class's cursor.
    if (e.pointerType !== 'touch') {
      const { x, y } = canvasXY(e);
      canvas.style.cursor = !tools.drag && markAt(x, y) ? 'pointer' : '';
    }
    if (!graphHover) return;
    const rect = canvas.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const idx = getChannelAtY(buildLayout(montage), y, canvas.clientHeight);
    setHoverChannels(idx !== null ? new Set([idx]) : new Set());
  };

  const onMouseLeave = (e: React.PointerEvent<HTMLCanvasElement>) => {
    onMouseUp(e);
    setHoverChannels(new Set());
  };

  // Resuming the trace moves everything a box was drawn over, so it goes.
  useEffect(() => {
    if (!isFrozen) { tools.box = null; tools.drag = null; }
  }, [isFrozen]);

  // Turning graph hover off mid-hover would otherwise leave the last hovered
  // channel stuck highlighted, since no further mouse-move fires to clear it.
  useEffect(() => {
    if (!graphHover) setHoverChannels(new Set());
  }, [graphHover]);

  // Keyboard transport. Freezing the trace and measuring on it is the single
  // most useful thing a learner can do here, and it was reachable only through
  // one small unlabelled button. Space is the freeze/resume key every clinical
  // review system uses; Escape clearing the calipers saves a throwaway third
  // click just to begin a new measurement (a third click currently restarts the
  // pair anyway, but only after the old one is still on screen).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      // Never steal the key from a control that already means something by it:
      // Space types into the pattern search box and activates focused buttons
      // and switches.
      if (el && (el.isContentEditable
        || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName)
        || el.getAttribute('role') === 'switch')) return;
      if (e.code === 'Space') {
        e.preventDefault();          // otherwise the page scrolls
        setIsFrozen(!frozenRef.current);
      } else if (e.key === 'Escape' && frozenRef.current && (tools.points.a || tools.box)) {
        // Escape takes back the measurement first, and only that: the quiz or lesson
        // docked beside the page (utils/escapeKey.ts) sees this press as handled
        // rather than closing too, which used to throw the quiz's score away.
        e.preventDefault();
        tools.points = { a: null, b: null };
        tools.box = null;
        setHasMeasurePoints(v => !v);
      }
    };
    // Capture, so a measurement on the page is cleared before any panel hears the key.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [setIsFrozen]);

  return {
    tools,
    handlers: { onClick, onPointerDown, onPointerUp: onMouseUp, onPointerMove: onMouseMove, onPointerLeave: onMouseLeave, onPointerCancel: onMouseLeave },
  };
}

/**
 * What a measured interval reads as, line by line (owner, 2026-11-29: "both readings,
 * hedged"). One interval is either a full cycle of a rhythm or the width of a single
 * wave, and the calipers cannot know which the reader measured, so both are offered
 * with what each assumes:
 *  - as one cycle, 1/Δt and its band, from the same band list the spectrum panels use
 *    (utils/fftBands.ts: each band from `lo` up to, not including, `hi`);
 *  - as one wave, the duration range it falls in, from the IFCN glossary's definitions
 *    (Kane et al. 2017): spike 20 to under 70 ms, sharp wave 70 to 200 ms. Outside
 *    20–200 ms neither applies, so the line is left out.
 * On the ECG row Δt is an R-R interval, not an EEG cycle, so only Δt and ΔV are given.
 */
function measureLines(dtS: number, dvText: string, isEcg: boolean): string[] {
  const dtText = dtS >= 1 ? `${dtS.toFixed(2)} s` : `${(dtS * 1000).toFixed(0)} ms`;
  const lines = [`Δt ${dtText} · ΔV ${dvText}`];
  if (isEcg || dtS <= 0) return lines;
  const hz = 1 / dtS;
  const band = FFT_BANDS.find(b => hz >= b.lo && hz < b.hi);
  lines.push(`as one cycle: ${hz.toFixed(1)} Hz${band ? ` · ${band.key}` : ''}`);
  const ms = dtS * 1000;
  if (ms >= 20 && ms < 70) lines.push('as one wave: spike range (20–70 ms)');
  else if (ms >= 70 && ms <= 200) lines.push('as one wave: sharp-wave range (70–200 ms)');
  return lines;
}

/** A dark label of one or more centred lines at (cx, cy), kept inside the trace area. */
function drawLabel(ctx: CanvasRenderingContext2D, lines: string[], cx: number, cy: number, lblW: number, w: number) {
  ctx.save();
  ctx.font = '11px sans-serif';
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 14;
  const lh = 15;
  const th = lines.length * lh + 6;
  const x = Math.min(Math.max(cx, lblW + tw / 2 + 2), w - tw / 2 - 2);
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.beginPath();
  ctx.roundRect?.(x - tw / 2, cy - th / 2, tw, th, 6);
  if (!ctx.roundRect) ctx.rect(x - tw / 2, cy - th / 2, tw, th);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => {
    ctx.fillStyle = i === 0 ? '#fff' : 'rgba(255,255,255,0.78)';
    ctx.fillText(l, x, cy - th / 2 + 3 + lh * (i + 0.5));
  });
  ctx.restore();
}

/** Draw the measurements: the drag box (the one being drawn, else the last one kept) and the caliper. */
export function drawMeasureTools(
  ctx: CanvasRenderingContext2D, tools: MeasureTools, frozen: boolean,
  { pxPerSec, lblW, w, h }: { pxPerSec: number; lblW: number; w: number; h: number },
) {
  const mbox = frozen ? (tools.drag ?? tools.box) : null;
  if (mbox) {
    const bx = Math.min(mbox.x0, mbox.x1), by = Math.min(mbox.y0, mbox.y1);
    const bw = Math.abs(mbox.x1 - mbox.x0), bh = Math.abs(mbox.y1 - mbox.y0);
    ctx.save();
    ctx.fillStyle = 'rgba(59,130,246,0.10)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);
    ctx.restore();
    const dv = bh / mbox.scale;
    const lines = measureLines(bw / pxPerSec, mbox.isEcg ? `${dv.toFixed(2)} mV` : `${dv.toFixed(1)} µV`, mbox.isEcg);
    const half = (lines.length * 15 + 6) / 2;
    // Above the box, unless that is under the freeze button's hint at the top.
    const ly = by - half - 4 > 52 ? by - half - 4 : by + bh + half + 4;
    drawLabel(ctx, lines, bx + bw / 2, ly, lblW, w);
  }
  if (frozen) {
    const { a, b } = tools.points;

    ctx.strokeStyle = '#ef4444';
    ctx.fillStyle = '#ef4444';
    ctx.lineWidth = 1;

    if (a) {
      ctx.beginPath(); ctx.arc(a.x, a.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(a.x, 0); ctx.lineTo(a.x, h); ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
    }
    if (b) {
      ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b.x, 0); ctx.lineTo(b.x, h); ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
    }

    if (a && b) {
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);

      const dt = Math.abs(b.t - a.t);
      const dv = Math.abs(b.v - a.v);
      // Volts are read on the row of the first point; so is whether it is the ECG.
      const lines = measureLines(dt, a.isEcg ? `${dv.toFixed(2)} mV` : `${dv.toFixed(1)} µV`, a.isEcg);
      const half = (lines.length * 15 + 6) / 2;
      drawLabel(ctx, lines, (a.x + b.x) / 2, (a.y + b.y) / 2 - half - 6, lblW, w);
    }
  }
}
