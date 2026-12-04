const hre = require("hardhat");

async function main() {
  if (!process.env.SEPOLIA_RPC_URL || !process.env.DEPLOYER_PRIVATE_KEY) {
    throw new Error(
      "Set SEPOLIA_RPC_URL and DEPLOYER_PRIVATE_KEY in land_verification_backend_scaffold/.env"
    );
  }
  if (!/^0x[0-9a-fA-F]{64}$/.test(process.env.DEPLOYER_PRIVATE_KEY.trim())) {
    throw new Error("DEPLOYER_PRIVATE_KEY must be a 0x-prefixed 32-byte private key");
  }

  const network = await hre.ethers.provider.getNetwork();
  if (network.chainId !== 11155111n) {
    throw new Error(`Refusing deployment: connected to chain ${network.chainId}, not Sepolia`);
  }

  const [deployer] = await hre.ethers.getSigners();
  if (!deployer) {
    throw new Error("No deployer signer is configured");
  }
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  if (balance === 0n) {
    throw new Error("The deployer has no Sepolia ETH for gas; fund it from a Sepolia faucet");
  }

  const LandRegistry = await hre.ethers.getContractFactory("LandRegistry");
  const landRegistry = await LandRegistry.deploy();
  const deployment = await landRegistry.deploymentTransaction().wait();
  const address = await landRegistry.getAddress();

  console.log("LandRegistry address:", address);
  console.log("Deployment transaction:", deployment.hash);
  console.log("Deployment block:", deployment.blockNumber);
  console.log("Set LAND_REGISTRY_CONTRACT_ADDRESS to the address above in the backend .env");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});