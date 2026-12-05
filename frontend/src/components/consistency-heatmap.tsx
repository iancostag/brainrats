"use client";

import { Flame, X } from "lucide-react";
import { memo, useMemo, useRef, useState, type KeyboardEvent } from "react";

import type { DiaryHeatmapDay } from "@/lib/api";
import { formatStudyDate } from "@/lib/categories";
import { useHorizontalOverflow } from "@/lib/use-horizontal-overflow";

interface ConsistencyHeatmapProps {
  days: DiaryHeatmapDay[];
  totalActiveDays: number;
  currentStreak: number;
  longestStreak: number;
  weeks?: number;
  selectedDate?: string;
  onSelectDate?: (isoDate: string) => void;
}

function cellTone(count: number, selected = false): string {
  const bg =
    count <= 0
      ? "bg-heatmap-empty"
      : count === 1
        ? "bg-accent/35"
        : count === 2
          ? "bg-accent/70"
          : "bg-accent";
  if (selected) {
    return `${bg} border-2 border-ink-strong`;
  }
  const borderColor =
    count <= 0
      ? "border-heatmap-empty-border"
      : count === 1
        ? "border-accent/55"
        : count === 2
          ? "border-accent/80"
          : "border-accent";
  return `${bg} border ${borderColor}`;
}

function buildGridDates(weeks: number): string[] {
  const totalDays = weeks * 7;
  const today = new Date();
  const endUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const result: string[] = [];
  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const dt = new Date(endUtc.getTime() - offset * 86_400_000);
    result.push(dt.toISOString().slice(0, 10));
  }
  return result;
}

export const ConsistencyHeatmap = memo(function ConsistencyHeatmap({
  days,
  totalActiveDays,
  currentStreak,
  longestStreak,
  weeks = 16,
  selectedDate,
  onSelectDate,
}: ConsistencyHeatmapProps) {
  const interactive = Boolean(onSelectDate);
  const gridRef = useRef<HTMLDivElement>(null);
  const [inspectedDate, setInspectedDate] = useState<string | null>(null);
  const { scrollRef, hasRightFade } = useHorizontalOverflow<HTMLDivElement>(
    `${weeks}:${interactive}`,
  );

  const countByDate = useMemo(() => new Map(days.map((d) => [d.study_date, d.count])), [days]);
  const grid = useMemo(() => buildGridDates(weeks), [weeks]);

  const columns = useMemo(() => {
    const cols: string[][] = [];
    for (let i = 0; i < grid.length; i += 7) {
      cols.push(grid.slice(i, i + 7));
    }
    return cols;
  }, [grid]);

  function handleCellKeyDown(event: KeyboardEvent<HTMLButtonElement>, colIdx: number, rowIdx: number) {
    let nextCol = colIdx;
    let nextRow = rowIdx;
    if (event.key === "ArrowRight") nextCol += 1;
    else if (event.key === "ArrowLeft") nextCol -= 1;
    else if (event.key === "ArrowDown") nextRow += 1;
    else if (event.key === "ArrowUp") nextRow -= 1;
    else return;

    event.preventDefault();
    if (nextCol < 0 || nextCol >= columns.length || nextRow < 0 || nextRow >= columns[nextCol].length) {
      return;
    }
    const target = gridRef.current?.querySelector<HTMLButtonElement>(
      `[data-cell="${nextCol}-${nextRow}"]`,
    );
    target?.focus();
  }

  const inspectedIso = inspectedDate ?? (selectedDate || null);
  const inspectedCount = inspectedIso ? (countByDate.get(inspectedIso) ?? 0) : null;

  return (
    <section aria-label="Mapa de constância" className="card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="section-title">
            <Flame className="h-5 w-5 text-accent-text" aria-hidden="true" />
            Constância ({weeks} semanas)
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-2">
          <span>
            <strong className="font-score text-base text-ink-strong">{totalActiveDays}</strong> dias
            ativos
          </span>
          <span>
            <strong className="font-score text-base text-accent-text">{currentStreak}d</strong>{" "}
            atual
          </span>
          <span>
            <strong className="font-score text-base text-ink-strong">{longestStreak}d</strong>{" "}
            recorde
          </span>
        </div>
      </div>

      <div
        ref={scrollRef}
        className={`no-scrollbar overflow-x-auto pb-1 pr-4 ${hasRightFade ? "scroll-fade-x" : ""}`}
      >
        {interactive ? (
          <div
            ref={gridRef}
            onMouseLeave={() => setInspectedDate(null)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setInspectedDate(null);
              }
            }}
            className="inline-flex gap-1"
            role="grid"
            aria-label="Grade diária de estudos"
          >
            {columns.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-1" role="row">
                {col.map((iso, rowIdx) => {
                  const count = countByDate.get(iso) ?? 0;
                  const isSelected = selectedDate === iso;
                  return (
                    <div key={iso} role="gridcell">
                      <button
                        type="button"
                        data-cell={`${colIdx}-${rowIdx}`}
                        onClick={() => onSelectDate?.(isSelected ? "" : iso)}
                        onMouseEnter={() => setInspectedDate(iso)}
                        onFocus={() => setInspectedDate(iso)}
                        onKeyDown={(e) => handleCellKeyDown(e, colIdx, rowIdx)}
                        aria-label={`${iso}: ${count} estudo(s)`}
                        aria-pressed={isSelected}
                        className={`block h-5 w-5 rounded-[5px] transition-[transform,border-color] hover:scale-110 hover:border-ink-strong ${cellTone(
                          count,
                          isSelected,
                        )}`}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <div
            className="inline-flex gap-1"
            role="img"
            aria-label={`Resumo visual de constância nas últimas ${weeks} semanas: ${totalActiveDays} dias ativos.`}
          >
            {columns.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-1">
                {col.map((iso) => {
                  const count = countByDate.get(iso) ?? 0;
                  return (
                    <span
                      key={iso}
                      title={`${iso}: ${count} estudo(s)`}
                      className={`block h-3.5 w-3.5 rounded-[4px] ${cellTone(count)}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
        {interactive ? (
          <div aria-live="polite" className="flex min-h-4 flex-wrap items-center gap-2 text-ink-2">
            {inspectedIso ? (
              <p>
                <span className="font-mono font-semibold text-ink-strong">
                  {formatStudyDate(inspectedIso)}
                </span>{" "}
                ·{" "}
                <span>
                  {inspectedCount === 0
                    ? "nenhum estudo"
                    : inspectedCount === 1
                      ? "1 estudo"
                      : `${inspectedCount} estudos`}
                </span>
                {selectedDate === inspectedIso && (
                  <span className="ml-1.5 font-mono text-accent-text">(filtro ativo)</span>
                )}
              </p>
            ) : (
              <p>Toque ou navegue pelas setas para inspecionar um dia.</p>
            )}
            {selectedDate && onSelectDate && (
              <button
                type="button"
                onClick={() => onSelectDate("")}
                aria-label="Limpar filtro de data do mapa"
                className="inline-flex items-center gap-1 rounded-md border border-lane bg-well px-1.5 py-0.5 font-semibold text-ink-3 hover:border-lane-strong hover:text-ink-strong"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Limpar
              </button>
            )}
          </div>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-1.5">
          <span>Menos</span>
          <span className={`h-3 w-3 rounded-[3px] ${cellTone(0)}`} aria-hidden="true" />
          <span className={`h-3 w-3 rounded-[3px] ${cellTone(1)}`} aria-hidden="true" />
          <span className={`h-3 w-3 rounded-[3px] ${cellTone(2)}`} aria-hidden="true" />
          <span className={`h-3 w-3 rounded-[3px] ${cellTone(3)}`} aria-hidden="true" />
          <span>Mais</span>
        </div>
      </div>
    </section>
  );
});
