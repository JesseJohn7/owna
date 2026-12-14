# Owna: own what you use
Pick the brands you use, type an amount in naira, see how much of each tokenized stock it buys on Solana.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and add your CoinGecko Analyst key.
3. `npm run dev` and open http://localhost:3000

## How Coingecko API is used
- `/coins/markets` (xstocks-ecosystem): stock list, 24h change, 7-day sparkline
- `/coins/{id}`: Solana mint address
- `/onchain/networks/solana/tokens/multi/{mints}`: Solana price and pool liquidity
- `/simple/price`: USDC to naira rate

## How Solana is used
Prices and liquidity are Solana onchain data. Buy opens a Jupiter swap from USDC to the token on Solana.

## Screenshots
Add two to four images here.
