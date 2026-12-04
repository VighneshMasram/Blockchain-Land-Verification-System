require("@nomicfoundation/hardhat-toolbox");
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../land_verification_backend_scaffold/.env"),
});

const SEPOLIA_RPC_URL = (process.env.SEPOLIA_RPC_URL || "").trim();
const PRIVATE_KEY = (process.env.DEPLOYER_PRIVATE_KEY || "").trim();
const PRIVATE_KEY_IS_VALID = /^0x[0-9a-fA-F]{64}$/.test(PRIVATE_KEY);
const CHAIN_ID = Number(process.env.SEPOLIA_CHAIN_ID || "11155111");

if (CHAIN_ID !== 11155111) {
  throw new Error("This project only supports Sepolia (chain ID 11155111)");
}

module.exports = {
  solidity: "0.8.24",
  networks: {
    sepolia: {
      url: SEPOLIA_RPC_URL,
      accounts: PRIVATE_KEY_IS_VALID ? [PRIVATE_KEY] : [],
      chainId: CHAIN_ID,
    },
  },
};