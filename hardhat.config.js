require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// Read private key from .env — NEVER hardcode it here, NEVER commit .env.
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    // Local in-memory chain for testing
    hardhat: {},
    // Local node you start with `npx hardhat node`
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    // BSC mainnet
    bsc: {
      url: "https://bsc-dataseed.binance.org/",
      chainId: 56,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
    // BSC testnet — deploy here for a free dry run before mainnet
    bscTestnet: {
      url: "https://data-seed-prebsc-1-s1.binance.org:8545/",
      chainId: 97,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    // Single Etherscan V2 API key works for BSC and BSC testnet too.
    apiKey: process.env.ETHERSCAN_API_KEY || "",
  },
};
