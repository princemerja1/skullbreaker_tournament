"use client";

import { useEffect, useState } from "react";

interface CountdownTimerProps {
  targetDate: string;
}

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ended: boolean;
};

function getTimeLeft(target: Date): TimeLeft {
  const diff = target.getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, ended: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    ended: false,
  };
}

export function CountdownTimer({ targetDate }: CountdownTimerProps) {
  const target = new Date(targetDate);
  const [time, setTime] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const tick = () => setTime(getTimeLeft(target));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  if (time?.ended) {
    return (
      <p className="text-lg font-semibold text-red-500">Tournament has started!</p>
    );
  }

  const units = [
    { label: "Days", value: time?.days },
    { label: "Hours", value: time?.hours },
    { label: "Mins", value: time?.minutes },
    { label: "Secs", value: time?.seconds },
  ];

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-4" aria-live="polite" aria-busy={time === null}>
      {units.map((u) => (
        <div
          key={u.label}
          className="rounded-lg border border-brand/30 bg-zinc-900/80 px-2 py-3 text-center sm:px-4"
        >
          <div
            className="text-2xl font-bold text-brand sm:text-3xl tabular-nums"
            suppressHydrationWarning
          >
            {time === null || u.value === undefined
              ? "--"
              : String(u.value).padStart(2, "0")}
          </div>
          <div className="text-xs text-zinc-500 uppercase tracking-wider">{u.label}</div>
        </div>
      ))}
    </div>
  );
}
