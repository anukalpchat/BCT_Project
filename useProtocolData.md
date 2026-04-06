# Context
Read the `copilot.md` file for full protocol architecture. 

# Task
Create a React hook at `src/hooks/useProtocolData.js` to read and poll the blockchain state for a specific user.

# Requirements
- **Inputs:** Takes the connected `address` as a parameter.
- **Dependencies:** Imports the `useContracts` hook to access the contract instances.
- **ethers v6 Syntax Strict:** Use `ethers.formatUnits(value, 18)` to safely convert the `1e18` scaled blockchain data into readable numbers.
- **Data Fetched:** 1. `getHealthFactor(address)`
  2. `getTotalCollateralValue(address)`
  3. `getTotalBorrowValue(address)`
  4. `getUserDeposit(address, tokenAddress)` for both MockUSDC and MockDAI.
- **Polling:** Use a `useEffect` with `setInterval` to refetch this data every 15 seconds.
- **State:** Return `{ healthFactor, collateralValue, borrowValue, deposits, borrows, isLoading, refetch }`.
- **Edge Cases:** If `healthFactor` equals `ethers.MaxUint256` (meaning no borrows), represent it safely in the UI state (e.g., as `"∞"` or a very high number).