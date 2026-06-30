const hre = require("hardhat");
const { run } = hre;

const BSC_MAINNET_USDT = "0x55d398326f99059fF775485246999027B3197955";

/**
 * Verify MonthlySavings on BscScan (must match deploy.js constructor args).
 *
 * .env:
 * - ETHERSCAN_API_KEY
 * - SAVINGS_ADDRESS   (deployed MonthlySavings contract)
 * - WINDOW_DAYS       (second constructor arg; same as deploy.js, default 3)
 * - BSC_USDT_ADDRESS  (optional; defaults to canonical mainnet USDT)
 *
 * Run:
 *   npx hardhat run --network bsc scripts/verify.js
 */
async function main() {
  const savingsAddress = process.env.SAVINGS_ADDRESS?.trim();
  const windowDays = process.env.WINDOW_DAYS?.trim() || "3";
  const usdtAddress = process.env.BSC_USDT_ADDRESS?.trim() || BSC_MAINNET_USDT;

  const apiKey = process.env.ETHERSCAN_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "ETHERSCAN_API_KEY is required in .env (create at https://etherscan.io/myapikey)",
    );
  }
  if (!savingsAddress) {
    throw new Error("SAVINGS_ADDRESS is required in .env");
  }

  const network = await hre.ethers.provider.getNetwork();
  if (network.chainId !== 56n) {
    throw new Error(`Expected BSC mainnet (chainId 56), got ${network.chainId}`);
  }

  console.log("Verifying MonthlySavings on BscScan…");
  console.log("  contract:   ", savingsAddress);
  console.log("  usdt:       ", usdtAddress);
  console.log("  windowDays: ", windowDays);

  await run("verify:verify", {
    address: savingsAddress,
    contract: "contracts/MonthlySavings.sol:MonthlySavings",
    constructorArguments: [usdtAddress, Number(windowDays)],
  });

  console.log("\nDone. Open:");
  console.log(`  https://bscscan.com/address/${savingsAddress}#code`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
