// Server only: the API key never reaches the browser.
const BASE = process.env.CG_BASE_URL || "https://pro-api.coingecko.com/api/v3";

// Brand names are ours. All numbers come from CoinGecko.
const BRANDS: Record<string, [brand: string, company: string]> = {
  aaplx: ["iPhone", "Apple"], googlx: ["YouTube", "Alphabet"], kox: ["Coca-Cola", "Coca-Cola"],
  nflxx: ["Netflix", "Netflix"], metax: ["WhatsApp", "Meta"], msftx: ["Windows", "Microsoft"],
  amznx: ["Amazon", "Amazon"], mcdx: ["McDonald's", "McDonald's"], tslax: ["Tesla", "Tesla"],
  nvdax: ["GeForce", "Nvidia"],
};

export type Stock = {
  symbol: string; brand: string; company: string; mint: string;
  price: number; change: number; liquidity: number; week: number[];
};

async function cg<T>(path: string, seconds: number): Promise<T> {
  const key = process.env.CG_API_KEY;
  if (!key) throw new Error("CG_API_KEY is missing. Add it to .env.local and restart.");
  const res = await fetch(BASE + path, { headers: { "x-cg-pro-api-key": key }, next: { revalidate: seconds } });
  if (!res.ok) throw new Error(`CoinGecko ${res.status} on ${path.split("?")[0]}`);
  return res.json() as Promise<T>;
}

type Market = { id: string; symbol: string; price_change_percentage_24h: number | null; sparkline_in_7d?: { price: number[] } };
type Coin = { platforms?: Record<string, string> };
type Token = { attributes: { address: string; price_usd: string | null; total_reserve_in_usd: string | null } };

export async function getStocks(): Promise<{ stocks: Stock[]; usdNgn: number }> {
  const markets = await cg<Market[]>("/coins/markets?vs_currency=usd&category=xstocks-ecosystem&per_page=250&sparkline=true", 60);
  const wanted = markets.filter((m) => BRANDS[m.symbol.toLowerCase()]);

  const withMint = (await Promise.all(wanted.map(async (m) => {
    const coin = await cg<Coin>(`/coins/${m.id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`, 86400);
    return { m, mint: coin.platforms?.solana ?? "" };
  }))).filter((x) => x.mint);
  if (!withMint.length) throw new Error("No matching Solana stocks came back from CoinGecko.");

  const [onchain, fx] = await Promise.all([
    cg<{ data: Token[] }>(`/onchain/networks/solana/tokens/multi/${withMint.map((x) => x.mint).join(",")}`, 60),
    cg<{ "usd-coin": { ngn: number } }>("/simple/price?ids=usd-coin&vs_currencies=ngn", 300),
  ]);
  const usdNgn = fx["usd-coin"].ngn;

  const stocks = withMint.flatMap(({ m, mint }) => {
    const t = onchain.data.find((d) => d.attributes.address === mint)?.attributes;
    const usd = Number(t?.price_usd);
    if (!usd) return []; // no live Solana price, so we do not show it
    const [brand, company] = BRANDS[m.symbol.toLowerCase()];
    return [{
      symbol: company + "x", brand, company, mint, price: usd * usdNgn,
      change: m.price_change_percentage_24h ?? 0,
      liquidity: Number(t?.total_reserve_in_usd) || 0,
      week: m.sparkline_in_7d?.price ?? [],
    }];
  });
  if (!stocks.length) throw new Error("CoinGecko returned no Solana prices for these stocks.");
  return { stocks, usdNgn };
}
