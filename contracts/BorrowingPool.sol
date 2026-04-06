// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./interfaces/IBorrowingPool.sol";
import "./interfaces/IPriceOracle.sol";
import "./InterestRateModel.sol";
import "./LendingPool.sol";

contract BorrowingPool is ReentrancyGuard, IBorrowingPool {
    using SafeERC20 for IERC20;

    mapping(address => mapping(address => uint256)) public borrows;
    mapping(address => mapping(address => uint256)) public lastAccrualTimestamp;
    mapping(address => uint256) public totalBorrows;

    uint256 public constant COLLATERAL_FACTOR = 0.75e18;
    uint256 public constant LIQUIDATION_THRESHOLD = 1e18;

    address[] public supportedTokens;

    LendingPool public lendingPool;
    IPriceOracle public priceOracle;
    InterestRateModel public interestRateModel;
    address public owner;
    address public liquidationManager;

    error BorrowingPool__AmountMustBeGreaterThanZero();
    error BorrowingPool__UnsupportedAsset(address token);
    error BorrowingPool__HealthFactorTooLow(uint256 healthFactor);
    error BorrowingPool__UnauthorizedCaller(address caller);

    event Borrowed(address indexed user, address indexed token, uint256 amount);
    event Repaid(address indexed user, address indexed token, uint256 amount);

    constructor(address lendingPoolAddress, address priceOracleAddress, address interestRateModelAddress) {
        lendingPool = LendingPool(lendingPoolAddress);
        priceOracle = IPriceOracle(priceOracleAddress);
        interestRateModel = InterestRateModel(interestRateModelAddress);
        owner = msg.sender;
    }

    modifier onlyOwnerOrLendingPool() {
        if (msg.sender != owner && msg.sender != address(lendingPool)) {
            revert BorrowingPool__UnauthorizedCaller(msg.sender);
        }
        _;
    }

    modifier onlyLiquidationManager() {
        if (msg.sender != liquidationManager) {
            revert BorrowingPool__UnauthorizedCaller(msg.sender);
        }
        _;
    }

    function setLiquidationManager(address _liquidationManager) external {
        if (msg.sender != owner) {
            revert BorrowingPool__UnauthorizedCaller(msg.sender);
        }

        liquidationManager = _liquidationManager;
    }

    function borrow(address token, uint256 amount) external nonReentrant override {
        if (amount == 0) {
            revert BorrowingPool__AmountMustBeGreaterThanZero();
        }
        if (!lendingPool.supportedAssets(token)) {
            revert BorrowingPool__UnsupportedAsset(token);
        }

        _accrueInterest(msg.sender, token);

        borrows[msg.sender][token] += amount;
        totalBorrows[token] += amount;
        lastAccrualTimestamp[msg.sender][token] = block.timestamp;

        uint256 healthFactor = _getHealthFactor(msg.sender);
        if (healthFactor < LIQUIDATION_THRESHOLD) {
            revert BorrowingPool__HealthFactorTooLow(healthFactor);
        }

        IERC20(token).safeTransfer(msg.sender, amount);

        emit Borrowed(msg.sender, token, amount);
    }

    function repay(address token, uint256 amount) external nonReentrant override {
        if (amount == 0) {
            revert BorrowingPool__AmountMustBeGreaterThanZero();
        }

        _accrueInterest(msg.sender, token);

        uint256 totalOwed = borrows[msg.sender][token];
        uint256 repayAmount = amount;
        if (repayAmount > totalOwed) {
            repayAmount = totalOwed;
        }

        borrows[msg.sender][token] = totalOwed - repayAmount;
        totalBorrows[token] -= repayAmount;

        IERC20(token).safeTransferFrom(msg.sender, address(this), repayAmount);

        emit Repaid(msg.sender, token, repayAmount);
    }

    function repayFor(address borrower, address token, uint256 amount)
        external
        nonReentrant
        override
        onlyLiquidationManager
    {
        _accrueInterest(borrower, token);

        uint256 totalOwed = borrows[borrower][token];
        uint256 repayAmount = amount;
        if (repayAmount > totalOwed) {
            repayAmount = totalOwed;
        }

        borrows[borrower][token] = totalOwed - repayAmount;
        totalBorrows[token] -= repayAmount;

        emit Repaid(borrower, token, repayAmount);
    }

    function _accrueInterest(address user, address token) internal returns (uint256) {
        uint256 lastTimestamp = lastAccrualTimestamp[user][token];
        if (lastTimestamp == 0) {
            lastAccrualTimestamp[user][token] = block.timestamp;
            return 0;
        }

        uint256 elapsed = block.timestamp - lastTimestamp;
        if (elapsed == 0) {
            return 0;
        }

        uint256 principal = borrows[user][token];
        if (principal == 0) {
            lastAccrualTimestamp[user][token] = block.timestamp;
            return 0;
        }

        uint256 poolTotalDeposits = lendingPool.totalDeposits(token);
        uint256 rate = interestRateModel.getBorrowRate(totalBorrows[token], poolTotalDeposits);
        uint256 accruedAmount = (principal * rate * elapsed) / 1e18;

        borrows[user][token] = principal + accruedAmount;
        totalBorrows[token] += accruedAmount;
        lastAccrualTimestamp[user][token] = block.timestamp;

        return accruedAmount;
    }

    function getHealthFactor(address user) external view override returns (uint256) {
        return _getHealthFactor(user);
    }

    function getTotalBorrowValue(address user) external view override returns (uint256) {
        return _getTotalBorrowValue(user);
    }

    function getTotalCollateralValue(address user) external view override returns (uint256) {
        return _getTotalCollateralValue(user);
    }

    function addSupportedToken(address token) external nonReentrant onlyOwnerOrLendingPool {
        uint256 length = supportedTokens.length;
        for (uint256 i = 0; i < length; i++) {
            if (supportedTokens[i] == token) {
                return;
            }
        }

        supportedTokens.push(token);
    }

    function _getHealthFactor(address user) internal view returns (uint256) {
        uint256 totalBorrowValue = _getTotalBorrowValue(user);
        if (totalBorrowValue == 0) {
            return type(uint256).max;
        }

        uint256 totalCollateralValue = _getTotalCollateralValue(user);
        return ((totalCollateralValue * COLLATERAL_FACTOR / 1e18) * 1e18) / totalBorrowValue;
    }

    function _getTotalBorrowValue(address user) internal view returns (uint256 sum) {
        uint256 length = supportedTokens.length;
        for (uint256 i = 0; i < length; i++) {
            address token = supportedTokens[i];
            uint256 tokenBorrow = borrows[user][token];
            if (tokenBorrow == 0) {
                continue;
            }

            uint256 price = priceOracle.getPrice(token);
            sum += tokenBorrow * price / 1e18;
        }
    }

    function _getTotalCollateralValue(address user) internal view returns (uint256 sum) {
        uint256 length = supportedTokens.length;
        for (uint256 i = 0; i < length; i++) {
            address token = supportedTokens[i];
            uint256 depositAmount = lendingPool.getUserDeposit(user, token);
            if (depositAmount == 0) {
                continue;
            }

            uint256 price = priceOracle.getPrice(token);
            sum += depositAmount * price / 1e18;
        }
    }
}
