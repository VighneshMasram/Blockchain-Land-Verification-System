import { defineConfig } from "hardhat/config";
import hardhatEthers from "@nomicfoundation/hardhat-ethers";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(configDirectory, ".env") });

const SEPOLIA_RPC_URL = (process.env.SEPOLIA_RPC_URL || "").trim();
const PRIVATE_KEY = (process.env.DEPLOYER_PRIVATE_KEY || "").trim();
const PRIVATE_KEY_IS_VALID = /^0x[0-9a-fA-F]{64}$/.test(PRIVATE_KEY);
const SEPOLIA_CHAIN_ID = Number(process.env.SEPOLIA_CHAIN_ID || "11155111");
const HAS_VALID_RPC_URL = (() => {
  try {
    const rpcUrl = new URL(SEPOLIA_RPC_URL);
    return rpcUrl.protocol === "https:" || rpcUrl.protocol === "http:";
  } catch {
    return false;
  }
})();

if (SEPOLIA_CHAIN_ID !== 11155111) {
  throw new Error("This project only supports Sepolia (chain ID 11155111)");
}

export default defineConfig({
  plugins: [hardhatEthers],
  solidity: "0.8.24",
  networks: HAS_VALID_RPC_URL
    ? {
        sepolia: {
          type: "http",
          chainType: "l1",
          url: SEPOLIA_RPC_URL,
          chainId: SEPOLIA_CHAIN_ID,
          accounts: PRIVATE_KEY_IS_VALID ? [PRIVATE_KEY] : [],
        },
      }
    : {},
});
