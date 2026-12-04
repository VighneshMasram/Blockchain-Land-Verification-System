import { network } from "hardhat";

async function main() {
  let rpcUrl;
  try {
    rpcUrl = new URL(process.env.SEPOLIA_RPC_URL?.trim() || "");
  } catch {
    throw new Error("Set a valid SEPOLIA_RPC_URL in blockchain/.env");
  }
  if (rpcUrl.protocol !== "https:" && rpcUrl.protocol !== "http:") {
    throw new Error("SEPOLIA_RPC_URL must use HTTP or HTTPS");
  }
  if (!/^0x[0-9a-fA-F]{64}$/.test(process.env.DEPLOYER_PRIVATE_KEY?.trim() || "")) {
    throw new Error("Set a valid 0x-prefixed DEPLOYER_PRIVATE_KEY in blockchain/.env");
  }

  const { ethers } = await network.create("sepolia");
  const chain = await ethers.provider.getNetwork();
  if (chain.chainId !== 11155111n) {
    throw new Error(`Refusing deployment to chain ${chain.chainId}; expected Sepolia`);
  }

  const [deployer] = await ethers.getSigners();
  if (!deployer || (await ethers.provider.getBalance(await deployer.getAddress())) === 0n) {
    throw new Error("The configured deployer needs Sepolia ETH for gas");
  }

  const landRegistry = await ethers.deployContract("LandRegistry", [], deployer);
  const deploymentReceipt = await landRegistry.deploymentTransaction()?.wait();
  if (!deploymentReceipt || deploymentReceipt.status !== 1) {
    throw new Error("LandRegistry deployment did not confirm successfully");
  }
  const address = await landRegistry.getAddress();

  console.log("LandRegistry address:", address);
  console.log("Deployment transaction:", deploymentReceipt.hash);
  console.log("Deployment block:", deploymentReceipt.blockNumber);
}

main().catch((error) => {
  console.error(`Deployment failed: ${error.message}`);
  process.exitCode = 1;
});