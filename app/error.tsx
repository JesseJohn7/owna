"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <h1 className="font-display text-4xl font-extrabold">Prices did not load.</h1>
      <p className="mt-3">Check the API key in .env.local, then look at your terminal for the exact error.</p>
      <button onClick={reset} className="mt-6 rounded-lg bg-gold px-5 py-2 font-semibold">Try again</button>
    </main>
  );
}
