import Stall from "@/components/Stall";
import { getStocks } from "@/lib/stocks";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { stocks, usdNgn } = await getStocks();
  return <Stall stocks={stocks} usdNgn={usdNgn} />;
}
