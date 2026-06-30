# MonthlySavings — time-locked stablecoin vault for BSC

A commitment-savings vault. It holds a stablecoin (USDT on BSC by default) and only
lets the owner withdraw on the **1st, 2nd, or 3rd of the month (UTC)**. Deposits are
allowed anytime, by anyone.

## What's in here

- `contracts/MonthlySavings.sol` — the vault.
- `contracts/MockUSDT.sol` — a fake token used **only** for local testing.
- `scripts/deploy.js` — deploys the vault (and a mock token on non-mainnet networks).
- `test/MonthlySavings.test.js` — full test suite (9 tests, all passing).
- `hardhat.config.js` — networks for local, BSC testnet, and BSC mainnet.

## Prerequisites

- Node.js 18+ (you have 22, good).
- A wallet with some BNB for gas on whatever network you deploy to.

## 1. Install

```bash
npm install
```

## 2. Compile and test

```bash
npx hardhat compile
npx hardhat test
```

> Offline note: this project also includes `compile.js`, a fallback I used to compile
> without downloading the Solidity compiler. **You can ignore or delete it** — on a normal
> machine with internet, `npx hardhat compile` works directly. If for some reason your
> machine can't download the compiler either, run `node compile.js` then
> `npx hardhat test --no-compile`.

## 3. Deploy locally (free, instant)

In one terminal:

```bash
npx hardhat node
```

In another:

```bash
npm run deploy:local
```

This deploys a mock token + the vault so you can poke at it with no risk.

## 4. Deploy to BSC testnet (recommended dry run before real money)

1. Copy `.env.example` to `.env` and put your deployer wallet's private key in it.
2. Get free testnet BNB from a BSC testnet faucet.
3. Deploy:

```bash
npx hardhat run scripts/deploy.js --network bscTestnet
```

## 5. Deploy to BSC mainnet (real)

1. Make sure `.env` has your key and the wallet holds a little BNB for gas.
2. Confirm the token + window in `scripts/deploy.js`:
   - `BSC_USDT = 0x55d398326f99059fF775485246999027B3197955` (USDT on BSC)
   - `WINDOW_DAYS = 3`
3. Deploy:

```bash
npx hardhat run scripts/deploy.js --network bsc
```

4. **Save the deployed vault address.**

## 6. Using the vault after deployment

Withdrawals only work on the 1st–3rd UTC. Deposits work anytime.

1. **Approve** the vault to move your USDT: call `approve(vaultAddress, amount)` on the
   USDT contract (e.g. via BscScan "Write Contract", or your wallet).
2. **Deposit**: call `deposit(amount)` on the vault.
3. **Check**: `balance()` shows what's stored; `isWithdrawalOpen()` returns true/false
   for today.
4. **Withdraw** (only on the 1st–3rd UTC): `withdraw(amount)` or `withdrawAll()`.

Amounts use the token's decimals. **USDT on BSC has 18 decimals**, so 100 USDT = 
`100000000000000000000`.

## Safety notes — read these

- **It's UTC.** The window opens 00:00 UTC on the 1st. Check what that is in your
  timezone (Harare is UTC+2, so the window opens 02:00 on the 1st and closes 02:00 on
  the 4th).
- **No emergency exit, by design.** If you need cash mid-month you wait — worst case ~28
  days. Keep an emergency buffer **outside** the vault so you never get stuck.
- **Test with a tiny amount first** (e.g. 1 USDT): approve, deposit, check `balance()`,
  and confirm `isWithdrawalOpen()` is what you expect for today before committing real
  savings.
- **Your private key:** keep it only in your local `.env`, which is gitignored. Never
  commit it, never paste it anywhere, never share it with anyone (including me).
  Consider using a fresh wallet just for this.
- **Owner is fixed at deployment** to whoever deploys. There's no way to change it, so
  deploy from the wallet you intend to control the savings with.
