// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./interfaces/IBorrowingPool.sol";
import "./interfaces/ILendingPool.sol";
import "./interfaces/IPriceOracle.sol";
import "./interfaces/ILiquidationManager.sol";

contract LiquidationManager is ReentrancyGuard, ILiquidationManager {
    using SafeERC20 for IERC20;

    uint256 public constant CLOSE_FACTOR = 0.5e18;
    uint256 public constant LIQUIDATION_BONUS = 0.05e18;
    uint256 public constant LIQUIDATION_THRESHOLD = 1e18;

    IBorrowingPool public borrowingPool;
    ILendingPool public lendingPool;
    IPriceOracle public priceOracle;

    error LiquidationManager__BorrowerHealthy(uint256 healthFactor);
    error LiquidationManager__RepayAmountExceedsCloseFactor(uint256 repayAmount, uint256 maxRepay);
    error LiquidationManager__InsufficientCollateral(uint256 availableCollateral, uint256 requiredCollateral);

    event Liquidated(
        address indexed liquidator,
        address indexed borrower,
        address indexed debtToken,
        address collateralToken,
        uint256 debtRepaid,
        uint256 collateralSeized
    );

    constructor(address borrowingPoolAddress, address lendingPoolAddress, address priceOracleAddress) {
        borrowingPool = IBorrowingPool(borrowingPoolAddress);
        lendingPool = ILendingPool(lendingPoolAddress);
        priceOracle = IPriceOracle(priceOracleAddress);
    }

    function liquidate(
        address borrower,
        address debtToken,
        address collateralToken,
        uint256 repayAmount
    ) external nonReentrant {
        uint256 healthFactor = borrowingPool.getHealthFactor(borrower);
        if (healthFactor >= LIQUIDATION_THRESHOLD) {
            revert LiquidationManager__BorrowerHealthy(healthFactor);
        }

        uint256 borrowerDebt = borrowingPool.borrows(borrower, debtToken);
        uint256 maxRepay = (borrowerDebt * CLOSE_FACTOR) / 1e18;
        if (repayAmount > maxRepay) {
            revert LiquidationManager__RepayAmountExceedsCloseFactor(repayAmount, maxRepay);
        }

        uint256 debtValue = repayAmount * priceOracle.getPrice(debtToken);
        uint256 collateralToSeize =
            (debtValue * (1e18 + LIQUIDATION_BONUS)) / (priceOracle.getPrice(collateralToken) * 1e18);

        uint256 borrowerCollateral = lendingPool.getUserDeposit(borrower, collateralToken);
        if (borrowerCollateral < collateralToSeize) {
            revert LiquidationManager__InsufficientCollateral(borrowerCollateral, collateralToSeize);
        }

        IERC20(debtToken).safeTransferFrom(msg.sender, address(borrowingPool), repayAmount);
        borrowingPool.repayFor(borrower, debtToken, repayAmount);
        lendingPool.seizeCollateral(borrower, msg.sender, collateralToken, collateralToSeize);

        emit Liquidated(msg.sender, borrower, debtToken, collateralToken, repayAmount, collateralToSeize);
    }

    function isLiquidatable(address user) external view returns (bool) {
        return borrowingPool.getHealthFactor(user) < LIQUIDATION_THRESHOLD;
    }
}
