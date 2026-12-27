import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface Props {
  /** Timestamp ISO UTC de la última sincronización (bundle.meta.last_sync) */
  lastSync?: string;
  /** Variante compacta para barras de metadatos */
  compact?: boolean;
}

interface CronSlot {
  hUtc: number;
  mUtc: number;
  labelPet: string;
  desc: string;
}

// Sincronizado con .github/workflows/normas_diario.yml (PET = UTC−5)
const DAILY_SLOTS_UTC: CronSlot[] = [
  { hUtc: 0, mUtc: 41, labelPet: "19:41 PET", desc: "cierre / extraordinarias vespertinas" },
  { hUtc: 9, mUtc: 17, labelPet: "04:17 PET", desc: "edición ordinaria temprana" },
  { hUtc: 12, mUtc: 43, labelPet: "07:43 PET", desc: "respaldo matinal" },
  { hUtc: 18, mUtc: 23, labelPet: "13:23 PET", desc: "extraordinarias de mediodía" },
];

const RUN_WINDOW_MS = 18 * 60 * 1000; // Cola + ejecución típica de GitHub Actions (~5–18 min)

function computeState(nowMs: number, lastSync?: string): {
  isUpdating: boolean;
  label: string;
  shortLabel: string;
  tooltip: string;
} {
  const base = new Date(nowMs);
  const candidates: Array<{ ts: number; slot: CronSlot }> = [];

  for (const dayOffset of [-1, 0, 1]) {
    for (const slot of DAILY_SLOTS_UTC) {
      const ts = Date.UTC(
        base.getUTCFullYear(),
        base.getUTCMonth(),
        base.getUTCDate() + dayOffset,
        slot.hUtc,
        slot.mUtc,
        0,
        0
      );
      candidates.push({ ts, slot });
    }
  }
  candidates.sort((a, b) => a.ts - b.ts);

  const lastSlot = [...candidates].reverse().find((c) => c.ts <= nowMs);
  const nextSlot = candidates.find((c) => c.ts > nowMs) || candidates[candidates.length - 1];

  const syncMs = lastSync ? Date.parse(lastSync) : Number.NaN;
  const isUpdating = Boolean(
    lastSlot &&
      nowMs - lastSlot.ts >= 0 &&
      nowMs - lastSlot.ts <= RUN_WINDOW_MS &&
      (Number.isNaN(syncMs) || syncMs < lastSlot.ts)
  );

  const tooltip =
    "Horarios programados de El Peruano (hora de Perú): 04:17 (ordinaria temprana), 07:43 (respaldo), 13:23 (extraordinarias de mediodía) y 19:41 (cierre). La cola de GitHub Actions puede variar entre 5 y 15 minutos.";

  if (isUpdating && lastSlot) {
    return {
      isUpdating: true,
      label: `Actualizando (${lastSlot.slot.labelPet})…`,
      shortLabel: "Actualizando…",
      tooltip,
    };
  }

  const diffMs = Math.max(0, nextSlot.ts - nowMs);
  const totalSec = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  let countdown: string;
  if (hours > 0) {
    countdown = `${hours} h ${String(mins).padStart(2, "0")} m`;
  } else if (mins >= 5) {
    countdown = `${mins} min`;
  } else {
    countdown = `${mins}:${String(secs).padStart(2, "0")}`;
  }

  return {
    isUpdating: false,
    label: `Próx. actualización: ${countdown} (${nextSlot.slot.labelPet})`,
    shortLabel: `Actualiza en ${countdown} · ${nextSlot.slot.labelPet}`,
    tooltip,
  };
}

export const NormasCountdown: React.FC<Props> = ({ lastSync, compact = false }) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const computeDelay = () => {
      const state = computeState(Date.now(), lastSync);
      if (state.isUpdating || state.shortLabel.includes(":")) return 1000;
      return 30000;
    };

    let timer = 0;
    const tick = () => {
      setNowMs(Date.now());
      timer = window.setTimeout(tick, computeDelay());
    };
    timer = window.setTimeout(tick, computeDelay());
    return () => window.clearTimeout(timer);
  }, [lastSync]);

  const status = computeState(nowMs, lastSync);

  return (
    <span
      className={`normas-countdown-pill ${status.isUpdating ? "is-updating" : ""}`}
      title={status.tooltip}
      role="status"
      aria-live="off"
    >
      {status.isUpdating ? (
        <span className="normas-countdown-dot" aria-hidden="true" />
      ) : (
        <Clock size={12} aria-hidden="true" />
      )}
      <span>{compact ? status.shortLabel : status.label}</span>
    </span>
  );
};
