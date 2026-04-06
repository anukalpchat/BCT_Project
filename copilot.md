# Copilot Instructions — Decentralized Finance (DeFi) Lending/Borrowing Protocol

## Project Overview

This project is a decentralized lending and borrowing protocol built on Ethereum using Solidity. Users can deposit ERC-20 tokens as collateral, borrow against that collateral, repay loans with interest, and get liquidated if their health factor drops below the threshold. The protocol uses a collateral factor, dynamic interest rate model, and a price oracle for asset valuation.

Solidity version: `^0.8.20`
Framework: Hardhat
Dependencies: OpenZeppelin Contracts

---

## File Structure

```
contracts/
├── interfaces/
│   ├── ILendingPool.sol
│   ├── IBorrowingPool.sol
│   └── IPriceOracle.sol
├── LendingPool.sol
├── BorrowingPool.sol
├── InterestRateModel.sol
├── PriceOracle.sol
├── LiquidationManager.sol
└── ProtocolToken.sol
scripts/
├── deploy.js
test/
├── LendingPool.test.js
├── BorrowingPool.test.js
└── Liquidation.test.js
hardhat.config.js
```

---

## Core Contracts & Functions

### `LendingPool.sol`

This contract manages deposits of ERC-20 tokens. Users deposit collateral and receive an internal accounting balance. The contract tracks each user's deposited amount per asset.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract LendingPool is ReentrancyGuard, Ownable {
    // Mapping: user => token => deposited amount
    mapping(address => mapping(address => uint256)) public deposits;

    // Mapping: token => total deposited in pool
    mapping(address => uint256) public totalDeposits;

    // Supported assets whitelist
    mapping(address => bool) public supportedAssets;

    event Deposited(address indexed user, address indexed token, uint256 amount);
    event Withdrawn(address indexed user, address indexed token, uint256 amount);
```

#### `deposit(address token, uint256 amount)`

Allows a user to deposit a supported ERC-20 token into the lending pool. Updates the user's internal balance and the pool's total deposit counter. Requires a prior `approve()` call on the token.

```solidity
    // deposit: transfer token from user into pool, update balances
    // must check: token is supported, amount > 0, transfer succeeds
    function deposit(address token, uint256 amount) external nonReentrant {
```

#### `withdraw(address token, uint256 amount)`

Allows a user to withdraw a previously deposited token, provided the withdrawal does not reduce their collateral below the minimum required to cover their outstanding borrows. Must check health factor after withdrawal before executing the transfer.

```solidity
    // withdraw: reduce user deposit balance, transfer token back to user
    // must check: sufficient deposit balance, health factor remains >= 1e18 after withdrawal
    function withdraw(address token, uint256 amount) external nonReentrant {
```

#### `getUserDeposit(address user, address token) → uint256`

Returns the deposited balance of a specific token for a given user.

```solidity
    // view: return deposits[user][token]
    function getUserDeposit(address user, address token) external view returns (uint256) {
```

#### `addSupportedAsset(address token)`

Owner-only. Adds a new ERC-20 token to the whitelist of supported assets.

```solidity
    // onlyOwner: set supportedAssets[token] = true
    function addSupportedAsset(address token) external onlyOwner {
```

---

### `BorrowingPool.sol`

Handles all borrow and repayment logic. Tracks outstanding borrow balances per user per asset. Applies accrued interest when calculating what a user owes. Communicates with the `InterestRateModel` for current rates and the `PriceOracle` for collateral valuation.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./interfaces/IPriceOracle.sol";
import "./InterestRateModel.sol";
import "./LendingPool.sol";

contract BorrowingPool is ReentrancyGuard {
    // Mapping: user => token => borrow principal
    mapping(address => mapping(address => uint256)) public borrows;

    // Mapping: user => token => last interest accrual timestamp
    mapping(address => mapping(address => uint256)) public lastAccrualTimestamp;

    // Collateral factor: 75% = 0.75e18 (scaled by 1e18)
    uint256 public constant COLLATERAL_FACTOR = 0.75e18;

    // Liquidation threshold: health factor below this triggers liquidation (1e18 = 1.0)
    uint256 public constant LIQUIDATION_THRESHOLD = 1e18;

    LendingPool public lendingPool;
    IPriceOracle public priceOracle;
    InterestRateModel public interestRateModel;

    event Borrowed(address indexed user, address indexed token, uint256 amount);
    event Repaid(address indexed user, address indexed token, uint256 amount);
```

#### `borrow(address token, uint256 amount)`

Allows a user to borrow a token from the pool, up to the limit allowed by their deposited collateral value. Checks the resulting health factor before transferring tokens. Records the borrow principal and timestamp for interest accrual.

```solidity
    // borrow: check collateral coverage, record borrow, transfer token to user
    // health factor after borrow must be >= LIQUIDATION_THRESHOLD
    function borrow(address token, uint256 amount) external nonReentrant {
```

#### `repay(address token, uint256 amount)`

Allows a user to repay their outstanding borrow. The repaid amount is applied first to accrued interest, then to principal. Transfers the token from the user to the pool.

```solidity
    // repay: accrue interest, apply repayment to interest then principal
    // transfer token from user, update borrows[user][token]
    function repay(address token, uint256 amount) external nonReentrant {
```

#### `accrueInterest(address user, address token) → uint256`

Internal. Calculates and applies interest on a user's borrow position since the last accrual timestamp. Uses the `InterestRateModel` for the per-second rate. Updates `lastAccrualTimestamp`.

```solidity
    // internal: elapsed = block.timestamp - lastAccrualTimestamp[user][token]
    // interest = borrows[user][token] * rate * elapsed / 1e18
    // borrows[user][token] += interest
    function accrueInterest(address user, address token) internal returns (uint256 accruedAmount) {
```

#### `getHealthFactor(address user) → uint256`

Returns the health factor of a user across all their borrow positions, scaled by 1e18. Health factor = (total collateral value × collateral factor) / total borrow value. A value below 1e18 means the position is undercollateralised.

```solidity
    // health factor = (sum of deposit[user][t] * price[t] * COLLATERAL_FACTOR / 1e18)
    //               / (sum of borrows[user][t] * price[t])
    // scaled by 1e18; returns type(uint256).max if borrows == 0
    function getHealthFactor(address user) external view returns (uint256) {
```

#### `getTotalBorrowValue(address user) → uint256`

Returns the total USD value of all outstanding borrows for a user, denominated in 1e18-scaled units.

```solidity
    // sum over all supported tokens: borrows[user][t] * priceOracle.getPrice(t) / 1e18
    function getTotalBorrowValue(address user) external view returns (uint256) {
```

#### `getTotalCollateralValue(address user) → uint256`

Returns the total USD value of all deposits for a user, denominated in 1e18-scaled units.

```solidity
    // sum over all supported tokens: lendingPool.deposits[user][t] * priceOracle.getPrice(t) / 1e18
    function getTotalCollateralValue(address user) external view returns (uint256) {
```

---

### `InterestRateModel.sol`

Calculates the borrow interest rate based on the utilisation ratio of each asset pool. Uses a two-slope model: a base rate below the optimal utilisation, and a steep rate above it.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract InterestRateModel {
    // Optimal utilisation ratio (80% = 0.8e18)
    uint256 public constant OPTIMAL_UTILISATION = 0.8e18;

    // Base rate per second at 0% utilisation (scaled by 1e18)
    uint256 public constant BASE_RATE = 0.02e18 / 365 days;

    // Slope 1: rate increase per unit utilisation below optimal
    uint256 public constant SLOPE_1 = 0.1e18;

    // Slope 2: rate increase per unit utilisation above optimal (steep)
    uint256 public constant SLOPE_2 = 3.0e18;
```

#### `getBorrowRate(uint256 totalBorrowed, uint256 totalDeposited) → uint256`

Returns the per-second borrow interest rate for a given pool, as a fraction scaled by 1e18. Uses a two-slope model based on utilisation = totalBorrowed / totalDeposited.

```solidity
    // utilisation = totalBorrowed * 1e18 / totalDeposited
    // if utilisation <= OPTIMAL_UTILISATION:
    //   rate = BASE_RATE + SLOPE_1 * utilisation / 1e18
    // else:
    //   excessUtil = utilisation - OPTIMAL_UTILISATION
    //   rate = BASE_RATE + SLOPE_1 + SLOPE_2 * excessUtil / (1e18 - OPTIMAL_UTILISATION)
    function getBorrowRate(uint256 totalBorrowed, uint256 totalDeposited) external pure returns (uint256 rate) {
```

#### `getUtilisationRatio(uint256 totalBorrowed, uint256 totalDeposited) → uint256`

Returns the current utilisation ratio scaled by 1e18. Returns 0 if no deposits exist.

```solidity
    // utilisation = totalBorrowed * 1e18 / totalDeposited
    // returns 0 if totalDeposited == 0
    function getUtilisationRatio(uint256 totalBorrowed, uint256 totalDeposited) external pure returns (uint256) {
```

---

### `PriceOracle.sol`

Provides USD prices for supported assets. In production, this wraps a Chainlink price feed. For local testing, the owner can set prices manually.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract PriceOracle is Ownable {
    // Mapping: token => price in USD (scaled by 1e18)
    mapping(address => uint256) private prices;

    event PriceUpdated(address indexed token, uint256 price);
```

#### `setPrice(address token, uint256 price)`

Owner-only. Manually sets the price of a token in USD, scaled by 1e18. Used in local testing to simulate price changes and liquidation scenarios.

```solidity
    // onlyOwner: prices[token] = price; emit PriceUpdated
    function setPrice(address token, uint256 price) external onlyOwner {
```

#### `getPrice(address token) → uint256`

Returns the current USD price of a token, scaled by 1e18. Reverts if no price is set.

```solidity
    // require: prices[token] != 0, "PriceOracle: price not set"
    // return prices[token]
    function getPrice(address token) external view returns (uint256) {
```

---

### `LiquidationManager.sol`

Handles liquidation of undercollateralised positions. A liquidator repays part of a borrower's debt and receives the equivalent collateral plus a liquidation bonus.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./BorrowingPool.sol";
import "./LendingPool.sol";
import "./interfaces/IPriceOracle.sol";

contract LiquidationManager is ReentrancyGuard {
    // Liquidation bonus: 5% = 0.05e18
    uint256 public constant LIQUIDATION_BONUS = 0.05e18;

    // Maximum percentage of a borrow position that can be liquidated in one call: 50%
    uint256 public constant CLOSE_FACTOR = 0.5e18;

    BorrowingPool public borrowingPool;
    LendingPool public lendingPool;
    IPriceOracle public priceOracle;

    event Liquidated(
        address indexed liquidator,
        address indexed borrower,
        address debtToken,
        address collateralToken,
        uint256 debtRepaid,
        uint256 collateralSeized
    );
```

#### `liquidate(address borrower, address debtToken, address collateralToken, uint256 repayAmount)`

Allows a liquidator to repay up to `CLOSE_FACTOR` of a borrower's debt in `debtToken` and seize an equivalent value of `collateralToken` from the borrower's deposit, plus the `LIQUIDATION_BONUS`. Only callable when the borrower's health factor is below `1e18`.

```solidity
    // liquidate:
    // 1. require getHealthFactor(borrower) < 1e18
    // 2. cap repayAmount at CLOSE_FACTOR * borrows[borrower][debtToken]
    // 3. collateralSeized = repayAmount * price(debtToken) / price(collateralToken) * (1e18 + LIQUIDATION_BONUS) / 1e18
    // 4. reduce borrower's deposit by collateralSeized, reduce borrow by repayAmount
    // 5. transfer debtToken from liquidator to pool, transfer collateralToken to liquidator
    function liquidate(
        address borrower,
        address debtToken,
        address collateralToken,
        uint256 repayAmount
    ) external nonReentrant {
```

#### `isLiquidatable(address user) → bool`

Returns true if the user's health factor is below `1e18`, meaning their position can be liquidated.

```solidity
    // return borrowingPool.getHealthFactor(user) < 1e18
    function isLiquidatable(address user) external view returns (bool) {
```

---

### `ProtocolToken.sol`

An ERC-20 governance/reward token for the protocol. Can be minted by the owner (e.g., a rewards distributor contract) and used for governance voting.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ProtocolToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 100_000_000 * 1e18;
```

#### `mint(address to, uint256 amount)`

Owner-only. Mints new protocol tokens up to `MAX_SUPPLY`. Used for rewarding lenders and borrowers.

```solidity
    // onlyOwner: require totalSupply() + amount <= MAX_SUPPLY
    // _mint(to, amount)
    function mint(address to, uint256 amount) external onlyOwner {
```

---

## Interfaces

### `ILendingPool.sol`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ILendingPool {
    function deposit(address token, uint256 amount) external;
    function withdraw(address token, uint256 amount) external;
    function getUserDeposit(address user, address token) external view returns (uint256);
    function totalDeposits(address token) external view returns (uint256);
    function supportedAssets(address token) external view returns (bool);
}
```

### `IBorrowingPool.sol`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IBorrowingPool {
    function borrow(address token, uint256 amount) external;
    function repay(address token, uint256 amount) external;
    function getHealthFactor(address user) external view returns (uint256);
    function getTotalBorrowValue(address user) external view returns (uint256);
    function getTotalCollateralValue(address user) external view returns (uint256);
}
```

### `IPriceOracle.sol`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IPriceOracle {
    function getPrice(address token) external view returns (uint256);
}
```

---

## Deployment Script (`scripts/deploy.js`)

```javascript
// deploy.js — deploy all protocol contracts in dependency order
// 1. Deploy PriceOracle
// 2. Deploy InterestRateModel
// 3. Deploy LendingPool (no dependencies)
// 4. Deploy BorrowingPool(lendingPool.address, priceOracle.address, interestRateModel.address)
// 5. Deploy LiquidationManager(borrowingPool.address, lendingPool.address, priceOracle.address)
// 6. Deploy ProtocolToken
// 7. Call lendingPool.addSupportedAsset() for each test token
// 8. Call priceOracle.setPrice() for each test token with mock prices
// Log all deployed addresses
```

---

## Test Scenarios (`test/`)

### `LendingPool.test.js`

```javascript
// describe("LendingPool")
//   it("should allow a user to deposit a supported token")
//   it("should revert deposit if token is not supported")
//   it("should allow a user to withdraw their full deposit")
//   it("should revert withdrawal if it would make health factor < 1")
//   it("should correctly update totalDeposits on deposit and withdrawal")
```

### `BorrowingPool.test.js`

```javascript
// describe("BorrowingPool")
//   it("should allow a user to borrow up to collateral limit")
//   it("should revert borrow if health factor would fall below threshold")
//   it("should correctly accrue interest over time (use hardhat time helpers)")
//   it("should apply repayment to interest first, then principal")
//   it("should return type(uint256).max health factor when no borrows exist")
```

### `Liquidation.test.js`

```javascript
// describe("LiquidationManager")
//   it("should revert liquidation if borrower health factor >= 1e18")
//   it("should allow liquidation when health factor < 1e18 (simulate with price drop)")
//   it("should cap repayAmount at CLOSE_FACTOR of outstanding borrow")
//   it("should transfer collateral + bonus to liquidator")
//   it("should correctly reduce borrower's collateral and borrow balances")
```

---

## Coding Conventions

- All percentages and ratios are scaled by `1e18` (ray math). No floating point.
- Use `nonReentrant` on every state-modifying external function.
- Emit events on every state change.
- Prefer `custom errors` over `require` strings for gas efficiency in Solidity `>=0.8.4`.
- Internal helper functions (e.g., `accrueInterest`, `_calculateCollateralToSeize`) are prefixed with `_`.
- All prices from the oracle are treated as USD denominated, scaled by `1e18`.
- Never use `transfer()` or `send()` for ETH — use `call{value: amount}("")`.

---

## UI — Frontend Interface

> Implement the UI only after the core contracts are functional and tested.

The frontend is a React application that interacts with the deployed contracts via ethers.js. It connects to MetaMask and reads/writes to the deployed contracts.

### Pages

#### Dashboard

Displays a summary of the connected wallet's protocol positions.

```javascript
// Components to build:
// <HealthFactorGauge />     — circular gauge showing current health factor (green > 1.5, yellow > 1.2, red < 1.2)
// <CollateralSummary />     — table: token | deposited amount | USD value
// <BorrowSummary />         — table: token | borrowed amount | accrued interest | USD value
// <NetPositionCard />       — net USD value = total collateral value - total borrow value
```

#### Deposit / Withdraw Panel

```javascript
// <AssetSelector />         — dropdown of supported tokens
// <AmountInput />           — text input with MAX button
// <DepositButton />         — calls lendingPool.deposit(token, amount) via ethers.js
// <WithdrawButton />        — calls lendingPool.withdraw(token, amount) via ethers.js
// Show projected health factor after action (calculate client-side before submitting tx)
```

#### Borrow / Repay Panel

```javascript
// <BorrowableAmountDisplay />  — max borrowable = (collateral value * COLLATERAL_FACTOR) - current borrows
// <BorrowInput />              — amount input with borrow limit indicator
// <BorrowButton />             — calls borrowingPool.borrow(token, amount)
// <RepayButton />              — calls borrowingPool.repay(token, amount) after approve()
// Show current borrow APR from InterestRateModel
```

#### Liquidation Panel

```javascript
// <LiquidatablePositions />  — list of addresses with health factor < 1, fetched via events or subgraph
// <LiquidateForm />          — input: borrower address, debtToken, collateralToken, repayAmount
// <LiquidateButton />        — calls liquidationManager.liquidate(...)
// Show estimated collateral received + bonus before confirming
```

### Contract Connection (`src/hooks/useContracts.js`)

```javascript
// useContracts hook:
// - connects ethers.js BrowserProvider to MetaMask
// - instantiates contract objects with ABI + address for:
//   LendingPool, BorrowingPool, LiquidationManager, PriceOracle
// - returns { lendingPool, borrowingPool, liquidationManager, priceOracle, signer, address }
```

### Reading Contract State (`src/hooks/useProtocolData.js`)

```javascript
// useProtocolData(address) hook:
// - calls getHealthFactor(address)
// - calls getTotalCollateralValue(address)
// - calls getTotalBorrowValue(address)
// - calls getUserDeposit(address, token) for each supported token
// - polls every 15 seconds or on new block
// - returns { healthFactor, collateralValue, borrowValue, deposits, borrows, loading }
```

### Writing Transactions (`src/hooks/useProtocolActions.js`)

```javascript
// useProtocolActions() hook:
// - deposit(token, amount):   approve then lendingPool.deposit
// - withdraw(token, amount):  lendingPool.withdraw
// - borrow(token, amount):    borrowingPool.borrow
// - repay(token, amount):     approve then borrowingPool.repay
// - liquidate(borrower, debtToken, collateralToken, amount): approve then liquidationManager.liquidate
// Each action: set loading state, call contract, wait for tx receipt, refresh data, handle errors
```
