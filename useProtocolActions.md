# Context
Read the `copilot.md` file for full protocol architecture. 

# Task
Create a React hook at `src/hooks/useProtocolActions.js` that handles all write transactions to the blockchain.

# Requirements
- **Dependencies:** Imports `useContracts` for contract instances and `useProtocolData`'s `refetch` to update the UI after a transaction confirms.
- **ethers v6 Syntax Strict:** Use `ethers.parseUnits(amount, 18)` before sending values to the contracts. Transaction receipt waiting MUST use `await tx.wait()`.
- **Functions to Implement:**
  1. `deposit(tokenAddress, amount)`: Must instantiate a standard ERC20 contract, call `approve()` for the LendingPool, wait for receipt, then call `LendingPool.deposit()`.
  2. `withdraw(tokenAddress, amount)`: Calls `LendingPool.withdraw()`.
  3. `borrow(tokenAddress, amount)`: Calls `BorrowingPool.borrow()`.
  4. `repay(tokenAddress, amount)`: Must call `approve()` for the BorrowingPool, wait, then call `BorrowingPool.repay()`.
  5. `liquidate(borrower, debtToken, collateralToken, amount)`: Must call `approve()` on the LiquidationManager, wait, then call `LiquidationManager.liquidate()`.
- **UX/UI:** Track an `isTransacting` boolean. Use a `try/catch` block for every function to alert/log errors if a transaction fails.