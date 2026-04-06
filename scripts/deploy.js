const hre = require("hardhat");

async function main() {
    const { ethers } = hre;

    const [deployer] = await ethers.getSigners();
    const oneMillion = ethers.parseUnits("1000000", 18);
    const fiveHundredThousand = ethers.parseUnits("500000", 18);
    const oneUsd = ethers.parseUnits("1", 18);

    console.log("Starting deployment with deployer:", deployer.address);

    const PriceOracle = await ethers.getContractFactory("PriceOracle");
    const priceOracle = await PriceOracle.deploy();
    await priceOracle.waitForDeployment();
    console.log("PriceOracle:", priceOracle.target);

    const InterestRateModel = await ethers.getContractFactory("InterestRateModel");
    const interestRateModel = await InterestRateModel.deploy();
    await interestRateModel.waitForDeployment();
    console.log("InterestRateModel:", interestRateModel.target);

    const LendingPool = await ethers.getContractFactory("LendingPool");
    const lendingPool = await LendingPool.deploy();
    await lendingPool.waitForDeployment();
    console.log("LendingPool:", lendingPool.target);

    const BorrowingPool = await ethers.getContractFactory("BorrowingPool");
    const borrowingPool = await BorrowingPool.deploy(lendingPool.target, priceOracle.target, interestRateModel.target);
    await borrowingPool.waitForDeployment();
    console.log("BorrowingPool:", borrowingPool.target);

    const LiquidationManager = await ethers.getContractFactory("LiquidationManager");
    const liquidationManager = await LiquidationManager.deploy(
        borrowingPool.target,
        lendingPool.target,
        priceOracle.target
    );
    await liquidationManager.waitForDeployment();
    console.log("LiquidationManager:", liquidationManager.target);

    const ProtocolToken = await ethers.getContractFactory("ProtocolToken");
    const protocolToken = await ProtocolToken.deploy();
    await protocolToken.waitForDeployment();
    console.log("ProtocolToken:", protocolToken.target);

    let tx = await lendingPool.setBorrowingPool(borrowingPool.target);
    await tx.wait();
    console.log("LendingPool.setBorrowingPool done");

    if (typeof lendingPool.setLiquidationManager === "function") {
        tx = await lendingPool.setLiquidationManager(liquidationManager.target);
        await tx.wait();
        console.log("LendingPool.setLiquidationManager done");
    }

    if (typeof borrowingPool.setLiquidationManager === "function") {
        tx = await borrowingPool.setLiquidationManager(liquidationManager.target);
        await tx.wait();
        console.log("BorrowingPool.setLiquidationManager done");
    }

    const MockERC20 = await ethers.getContractFactory("MockERC20");

    const mockUSDC = await MockERC20.deploy("MockUSDC", "MockUSDC");
    await mockUSDC.waitForDeployment();
    console.log("MockUSDC:", mockUSDC.target);

    const mockDAI = await MockERC20.deploy("MockDAI", "MockDAI");
    await mockDAI.waitForDeployment();
    console.log("MockDAI:", mockDAI.target);

    tx = await mockUSDC.mint(deployer.address, oneMillion);
    await tx.wait();
    tx = await mockDAI.mint(deployer.address, oneMillion);
    await tx.wait();
    console.log("Minted 1,000,000 MockUSDC and MockDAI to deployer");

    tx = await lendingPool.addSupportedAsset(mockUSDC.target);
    await tx.wait();
    tx = await lendingPool.addSupportedAsset(mockDAI.target);
    await tx.wait();
    console.log("Added supported assets to LendingPool");

    tx = await borrowingPool.addSupportedToken(mockUSDC.target);
    await tx.wait();
    tx = await borrowingPool.addSupportedToken(mockDAI.target);
    await tx.wait();
    console.log("Added supported tokens to BorrowingPool");

    tx = await priceOracle.setPrice(mockUSDC.target, oneUsd);
    await tx.wait();
    tx = await priceOracle.setPrice(mockDAI.target, oneUsd);
    await tx.wait();
    console.log("Set oracle prices for MockUSDC and MockDAI to 1e18");

    tx = await mockUSDC.transfer(borrowingPool.target, fiveHundredThousand);
    await tx.wait();
    tx = await mockDAI.transfer(borrowingPool.target, fiveHundredThousand);
    await tx.wait();
    console.log("Transferred 500,000 MockUSDC and MockDAI to BorrowingPool for liquidity");

    console.log("\nDeployment complete. Addresses:");
    console.log("PriceOracle        :", priceOracle.target);
    console.log("InterestRateModel  :", interestRateModel.target);
    console.log("LendingPool        :", lendingPool.target);
    console.log("BorrowingPool      :", borrowingPool.target);
    console.log("LiquidationManager :", liquidationManager.target);
    console.log("ProtocolToken      :", protocolToken.target);
    console.log("MockUSDC           :", mockUSDC.target);
    console.log("MockDAI            :", mockDAI.target);
}

main().catch(console.error);
