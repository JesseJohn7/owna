"use client";

import { useEffect, useState } from "react";
import type { Stock } from "@/lib/stocks";

const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
const COLORS = ["bg-leaf", "bg-[#ffd978]", "bg-peach", "bg-white"];
type Picks = Record<string, number>;

export default function Stall({ stocks, usdNgn }: { stocks: Stock[]; usdNgn: number }) {
  const [picks, setPicks] = useState<Picks>({});
  const [amount, setAmount] = useState("20000");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("owna") || "null");
      if (saved) { setPicks(saved.picks); setAmount(saved.amount); }
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem("owna", JSON.stringify({ picks, amount })); } catch {}
  }, [picks, amount, ready]);

  const budget = Number(amount) || 0;
  const chosen = stocks.filter((s) => picks[s.symbol]);
  const parts = chosen.reduce((n, s) => n + picks[s.symbol], 0);
  const rows = chosen.map((s) => {
    const money = (budget * picks[s.symbol]) / parts;
    const usd = money / usdNgn;
    const safety = s.liquidity < 50_000 ? "Avoid" : s.liquidity < 250_000 || usd > s.liquidity * 0.01 ? "Go small" : "Good";
    return { ...s, weight: picks[s.symbol], money, usd, units: money / s.price, safety };
  });
  const move = rows.reduce((n, r) => n + (r.money * r.change) / 100, 0);
  const top = [...rows].sort((a, b) => Math.abs(b.money * b.change) - Math.abs(a.money * a.change))[0];

  // Basket value over 7 days, each stock scaled to start at 1.
  const hist = rows.filter((r) => r.week.length > 1);
  const len = Math.min(...hist.map((r) => r.week.length));
  const total = hist.reduce((n, r) => n + r.money, 0);
  const line = hist.length && total ? Array.from({ length: len }, (_, i) =>
    hist.reduce((n, r) => { const w = r.week.slice(-len); return n + (r.money / total) * (w[i] / w[0]); }, 0)) : [];
  const lo = Math.min(...line), hi = Math.max(...line);
  const path = line.map((v, i) => `${i ? "L" : "M"}${(i / (line.length - 1)) * 600},${70 - ((v - lo) / (hi - lo || 1)) * 60}`).join("");

  const toggle = (k: string) => setPicks((p) => {
    const next = { ...p };
    if (next[k]) delete next[k]; else next[k] = 1;
    return next;
  });
  const resize = (k: string, by: number) => setPicks((p) => ({ ...p, [k]: Math.min(5, Math.max(1, p[k] + by)) }));

  return (
    <main className="mx-auto max-w-3xl px-5 pb-16 pt-6">
      <p className="font-display text-2xl font-extrabold">Owna</p>
      <h1 className="mb-8 mt-10 font-display text-4xl font-extrabold leading-none tracking-tight sm:text-6xl">
        Own a piece of what you use every day.
      </h1>

      <label className="block font-semibold">
        How much do you want to put in?
        <span className="flex border-b-4 border-ink font-display text-4xl font-extrabold">
          ₦<input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 9))} className="w-full bg-transparent pl-1 outline-none" />
        </span>
      </label>

      <h2 className="mb-3 mt-8 font-display text-xl font-semibold">Which of these do you use?</h2>
      <div className="flex flex-wrap gap-2">
        {stocks.map((s) => (
          <button key={s.symbol} aria-pressed={!!picks[s.symbol]} onClick={() => toggle(s.symbol)}
            className="rounded-full border-2 border-ink/15 bg-white px-4 py-2 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">
            {s.brand}
          </button>
        ))}
      </div>

      <section className="mt-8">
        <div className="h-9 rounded-t-2xl bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_36px,white_36px_72px)]" />
        <div className="flex h-52 gap-1 rounded-b-2xl bg-ink p-1">
          {rows.length === 0 && <p className="m-auto text-white">Tap a brand to start your stall.</p>}
          {rows.map((r, i) => (
            <div key={r.symbol} style={{ flexGrow: r.weight }} className={`flex min-w-0 basis-0 flex-col justify-end rounded-lg p-2 transition-all motion-reduce:transition-none ${COLORS[i % 4]}`}>
              <b className="truncate font-display">{r.company}</b>
              <span className="truncate text-xs">{naira(r.money)}</span>
            </div>
          ))}
        </div>
      </section>

      {rows.length > 0 && budget > 0 && (
        <section className="mt-6">
          <p className="text-lg font-semibold">
            In the last 24 hours, {naira(budget)} in these brands would have moved {move >= 0 ? "up" : "down"} about {naira(Math.abs(move))}.
            {rows.length > 1 && ` ${top.company} mattered most.`}
          </p>
          {path && (
            <figure className="mt-3 rounded-2xl bg-white p-4">
              <svg viewBox="0 0 600 80" className="h-20 w-full" preserveAspectRatio="none" role="img" aria-label="Basket over the last 7 days">
                <path d={path} fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              </svg>
              <figcaption className="text-xs">Last 7 days: {((line[line.length - 1] - 1) * 100).toFixed(1)}%</figcaption>
            </figure>
          )}
        </section>
      )}

      <ul className="mt-4 divide-y divide-ink/15">
        {rows.map((r) => (
          <li key={r.symbol} className="flex flex-wrap items-center gap-3 py-4">
            <div className="flex-1 basis-52">
              <b>{r.company}</b>
              <p className="text-sm">about {r.units.toFixed(4)} token for {naira(r.money)} (${r.usd.toFixed(2)})</p>
              <p className="text-xs opacity-70">1 token ≈ {naira(r.price)}</p>
            </div>
            <span className={`w-20 text-sm font-semibold ${r.safety === "Avoid" ? "text-red-700" : r.safety === "Go small" ? "text-amber-700" : ""}`}>{r.safety}</span>
            <div className="flex overflow-hidden rounded-lg border-2 border-ink/15 bg-white">
              <button aria-label={"Less " + r.company} onClick={() => resize(r.symbol, -1)} className="size-9">−</button>
              <button aria-label={"More " + r.company} onClick={() => resize(r.symbol, 1)} className="size-9">+</button>
            </div>
            {r.safety === "Avoid" ? (
              <button disabled className="rounded-lg bg-gold/40 px-5 py-2 font-semibold">Buy</button>
            ) : (
              <a href={`https://jup.ag/swap?sell=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&buy=${r.mint}`} target="_blank" rel="noreferrer" className="rounded-lg bg-gold px-5 py-2 font-semibold">Buy</a>
            )}
          </li>
        ))}
      </ul>

      <footer className="mt-8 space-y-2 text-sm opacity-75">
        <p>“Good”, “Go small” and “Avoid” are our rough guide from pool liquidity, not financial advice. Tokenized stocks follow a share price and do not make you a registered shareholder. Check the issuer allows your country.</p>
        <p>On Jupiter, enter the dollar amount shown here and check the token before you approve.</p>
        <p><a className="underline" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Data powered by CoinGecko API</a></p>
      </footer>
    </main>
  );
}
