const hre = require("hardhat");

// USDT on BSC mainnet
const BSC_USDT = "0x55d398326f99059fF775485246999027B3197955";
const WINDOW_DAYS = 3; // withdrawals open on the 1st, 2nd, 3rd (UTC)

async function main() {
  const net = hre.network.name;
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Network:  ${net}`);
  console.log(`Deployer: ${deployer.address}`);

  let tokenAddress;

  if (net === "bsc") {
    tokenAddress = BSC_USDT;
    console.log(`Using real BSC USDT: ${tokenAddress}`);
  } else {
    // Local / testnet: deploy a mock token so you can test end to end
    console.log("Non-mainnet network — deploying MockUSDT for testing...");
    const Mock = await hre.ethers.getContractFactory("MockUSDT");
    const mock = await Mock.deploy();
    await mock.waitForDeployment();
    tokenAddress = await mock.getAddress();
    console.log(`MockUSDT deployed at: ${tokenAddress}`);
  }

  const Savings = await hre.ethers.getContractFactory("MonthlySavings");
  const savings = await Savings.deploy(tokenAddress, WINDOW_DAYS);
  await savings.waitForDeployment();

  const addr = await savings.getAddress();
  console.log(`\nMonthlySavings deployed at: ${addr}`);
  console.log(`  token:      ${tokenAddress}`);
  console.log(`  windowDays: ${WINDOW_DAYS}`);
  console.log(`\nSave this address. To verify on BscScan later, you'll need it.`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
