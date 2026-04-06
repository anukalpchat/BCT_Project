// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/ILendingPool.sol";
import "./interfaces/IBorrowingPool.sol";

contract LendingPool is ReentrancyGuard, Ownable, ILendingPool {
    using SafeERC20 for IERC20;

    uint256 private constant LIQUIDATION_THRESHOLD = 1e18;

    mapping(address => mapping(address => uint256)) public deposits;
    mapping(address => uint256) public totalDeposits;
    mapping(address => bool) public supportedAssets;

    IBorrowingPool public borrowingPool;
    address public liquidationManager;

    error LendingPool__UnsupportedAsset(address token);
    error LendingPool__AmountMustBeGreaterThanZero();
    error LendingPool__InsufficientDepositBalance(address user, address token, uint256 requested, uint256 available);
    error LendingPool__HealthFactorTooLow(uint256 healthFactor);
    error LendingPool__UnauthorizedCaller(address caller);

    event Deposited(address indexed user, address indexed token, uint256 amount);
    event Withdrawn(address indexed user, address indexed token, uint256 amount);

    constructor() Ownable(msg.sender) {}

    function setBorrowingPool(address _borrowingPool) external onlyOwner {
        borrowingPool = IBorrowingPool(_borrowingPool);
    }

    function setLiquidationManager(address _liquidationManager) external onlyOwner {
        liquidationManager = _liquidationManager;
    }

    function deposit(address token, uint256 amount) external nonReentrant override {
        if (!supportedAssets[token]) {
            revert LendingPool__UnsupportedAsset(token);
        }
        if (amount == 0) {
            revert LendingPool__AmountMustBeGreaterThanZero();
        }

        deposits[msg.sender][token] += amount;
        totalDeposits[token] += amount;

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        emit Deposited(msg.sender, token, amount);
    }

    function withdraw(address token, uint256 amount) external nonReentrant override {
        uint256 userBalance = deposits[msg.sender][token];
        if (userBalance < amount) {
            revert LendingPool__InsufficientDepositBalance(msg.sender, token, amount, userBalance);
        }

        deposits[msg.sender][token] = userBalance - amount;
        totalDeposits[token] -= amount;

        if (address(borrowingPool) != address(0)) {
            uint256 healthFactor = borrowingPool.getHealthFactor(msg.sender);
            if (healthFactor < LIQUIDATION_THRESHOLD) {
                revert LendingPool__HealthFactorTooLow(healthFactor);
            }
        }

        IERC20(token).safeTransfer(msg.sender, amount);

        emit Withdrawn(msg.sender, token, amount);
    }

    function getUserDeposit(address user, address token) external view override returns (uint256) {
        return deposits[user][token];
    }

    function seizeCollateral(address borrower, address liquidator, address token, uint256 amount)
        external
        nonReentrant
        override
    {
        if (msg.sender != liquidationManager) {
            revert LendingPool__UnauthorizedCaller(msg.sender);
        }

        uint256 borrowerBalance = deposits[borrower][token];
        if (borrowerBalance < amount) {
            revert LendingPool__InsufficientDepositBalance(borrower, token, amount, borrowerBalance);
        }

        deposits[borrower][token] = borrowerBalance - amount;
        totalDeposits[token] -= amount;

        IERC20(token).safeTransfer(liquidator, amount);
    }

    function addSupportedAsset(address token) external nonReentrant onlyOwner {
        supportedAssets[token] = true;
    }
}
