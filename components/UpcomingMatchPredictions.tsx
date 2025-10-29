/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useState } from "react";

type Item = {
  fixtureId: number | null;
  date: string | null;
  league: string;
  leagueId: number | null;
  status: string | null;
  homeTeam: string;
  awayTeam: string;
  predicted: string | null;
  probs: { home: number; draw: number; away: number } | null;
  pick: "HOME" | "AWAY" | "DRAW" | null;
  impliedOdds: number | null;
};

type Props = {
  leagueId?: number; // optional filter
  take?: number; // how many to show (default 6)
};

const fmtTime = (iso: string | null) => {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso || "";
  }
};

const pickBadgeClass: Record<NonNullable<Item["pick"]>, string> = {
  HOME: "bg-[color:var(--primary-green)] text-[color:var(--primary-foreground)]",
  AWAY: "bg-indigo-500 text-white",
  DRAW: "bg-amber-500 text-black",
};

const PickBadge = ({ pick }: { pick: Item["pick"] }) => {
  if (!pick) return null;
  return (
    <span
      className={`ml-2 text-[10px] md:text-xs px-2 py-0.5 rounded-full font-medium tracking-wide shadow-brb-gold ${pickBadgeClass[pick]}`}
      title={`Model pick: ${pick}`}
    >
      {pick}
    </span>
  );
};

const ProbBar = ({ probs }: { probs: Item["probs"] }) => {
  if (!probs) return null;
  const total = Math.max(1, probs.home + probs.draw + probs.away);
  const pct = {
    home: Math.round((probs.home / total) * 100),
    draw: Math.round((probs.draw / total) * 100),
    away: Math.round((probs.away / total) * 100),
  };

  return (
    <div className="mt-3">
      <div className="h-2.5 w-full rounded-full bg-[color:var(--gray-700)] overflow-hidden flex ring-1 ring-[color:var(--border)]">
        <div
          className="h-full bg-[color:var(--primary-green)] transition-[width] duration-500 ease-out"
          style={{ width: `${pct.home}%` }}
          title={`Home ${pct.home}%`}
        />
        <div
          className="h-full bg-amber-500 transition-[width] duration-500 ease-out"
          style={{ width: `${pct.draw}%` }}
          title={`Draw ${pct.draw}%`}
        />
        <div
          className="h-full bg-indigo-500 transition-[width] duration-500 ease-out"
          style={{ width: `${pct.away}%` }}
          title={`Away ${pct.away}%`}
        />
      </div>
      <div className="mt-1.5 text-[11px] text-white/70 flex gap-4">
        <span>H {pct.home}%</span>
        <span>D {pct.draw}%</span>
        <span>A {pct.away}%</span>
      </div>
    </div>
  );
};

const LeaguePill = ({ name }: { name: string }) => (
  <span className="inline-flex items-center gap-1 rounded-full border border-[color:var(--border)] bg-[color:var(--gray-800)]/80 px-2 py-1 text-[10px] md:text-xs text-[color:var(--muted-foreground)]">
    <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--primary-green)] shadow-brb-green" />
    {name}
  </span>
);

const VSChip = () => (
  <span className="mx-2 inline-flex items-center justify-center rounded-full bg-brb-gradient text-black text-[10px] md:text-xs font-semibold px-2 py-0.5 shadow-brb-gold">
    VS
  </span>
);

const LoadingSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
    {Array.from({ length: 6 }).map((_, i) => (
      <div
        key={i}
        className="relative rounded-[var(--radius-xl)] p-[1px] bg-gradient-to-br from-[rgba(0,255,102,0.25)] via-[rgba(255,215,0,0.18)] to-[rgba(0,255,102,0.25)]"
      >
        <div className="rounded-[calc(var(--radius-xl)-1px)] bg-[color:var(--card)]/70 backdrop-blur-md border border-[color:var(--border)] p-4 animate-pulse-slow">
          <div className="h-3 w-24 bg-white/10 rounded mb-3" />
          <div className="h-5 w-44 bg-white/10 rounded mb-2" />
          <div className="h-5 w-40 bg-white/10 rounded mb-4" />
          <div className="h-2.5 w-full bg-white/10 rounded" />
        </div>
      </div>
    ))}
  </div>
);

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="group relative rounded-[var(--radius-xl)] p-[1px] bg-gradient-to-br from-[rgba(0,255,102,0.25)] via-[rgba(255,215,0,0.22)] to-[rgba(0,255,102,0.25)] shadow-brb-green">
    <div className="rounded-[calc(var(--radius-xl)-1px)] bg-[color:var(--card)]/80 backdrop-blur-md border border-[color:var(--border)] px-4 py-4 md:px-5 md:py-5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:shadow-brb-gold">
      {/* glow accent */}
      <div className="pointer-events-none absolute -inset-px rounded-[var(--radius-xl)] bg-brb-gradient opacity-0 group-hover:opacity-20 blur-md transition-opacity duration-300" />
      {children}
    </div>
  </div>
);

const UpcomingMatchPredictions: React.FC<Props> = ({ leagueId, take = 6 }) => {
  const [items, setItems] = useState<Item[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const u = new URL("/api/home-upcoming-preds", window.location.origin);
    if (leagueId) u.searchParams.set("league_id", String(leagueId));
    u.searchParams.set("take", String(take));

    (async () => {
      try {
        const r = await fetch(u.toString(), { cache: "no-store" });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = await r.json();
        setItems(j.items ?? []);
      } catch (e: any) {
        setError(e?.message || "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, [leagueId, take]);

  if (error) {
    return (
      <div className="rounded-[var(--radius-xl)] border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
        Failed to load upcoming predictions: {error}
      </div>
    );
  }

  if (!items) return <LoadingSkeleton />;

  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius-xl)] border border-[color:var(--border)] p-6 text-white/70 bg-[color:var(--card)]/60">
        No upcoming matches found.
      </div>
    );
  }

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {items.map((m) => {
        const time = fmtTime(m.date);
        return (
          <Card key={m.fixtureId ?? `${m.homeTeam}-${m.awayTeam}-${m.date}`}>
            {/* Top row */}
            <div className="flex items-center justify-between">
              <div className="text-xs md:text-sm text-white/70">{time}</div>
              <LeaguePill name={m.league} />
            </div>

            {/* Match-up */}
            <div className="mt-3 flex items-center">
              <div className="flex-1 min-w-0">
                <div className="truncate font-semibold text-white text-base md:text-lg">
                  {m.homeTeam}
                </div>
              </div>
              <VSChip />
              <div className="flex-1 min-w-0 text-right">
                <div className="truncate font-semibold text-white text-base md:text-lg">
                  {m.awayTeam}
                </div>
              </div>
              <PickBadge pick={m.pick} />
            </div>

            {/* Predicted score + odds */}
            <div className="mt-2 text-sm md:text-[15px] text-white/80">
              Predicted score:{" "}
              <span className="font-semibold text-white">
                {m.predicted ?? "—"}
              </span>
              {m.impliedOdds ? (
                <span className="ml-2 text-xs text-white/60">
                  (Implied odds {m.impliedOdds})
                </span>
              ) : null}
            </div>

            {/* Probabilities */}
            <ProbBar probs={m.probs} />

            {/* Footer mini chips */}
            <div className="mt-3 flex flex-wrap gap-2">
              {m.status ? (
                <span className="text-[10px] md:text-xs rounded-full border border-[color:var(--border)] bg-[color:var(--input)]/70 px-2 py-0.5 text-white/70">
                  Status: {m.status}
                </span>
              ) : null}
              {m.leagueId ? (
                <span className="text-[10px] md:text-xs rounded-full border border-[color:var(--border)] bg-[color:var(--input)]/70 px-2 py-0.5 text-white/70">
                  League ID: {m.leagueId}
                </span>
              ) : null}
              {m.fixtureId ? (
                <span className="text-[10px] md:text-xs rounded-full border border-[color:var(--border)] bg-[color:var(--input)]/70 px-2 py-0.5 text-white/70">
                  Fixture: {m.fixtureId}
                </span>
              ) : null}
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export default UpcomingMatchPredictions;
