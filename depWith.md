# Context
Read the `copilot.md` file for full protocol architecture. 

# Task
Create a component at `src/pages/DepositWithdraw.jsx` for managing collateral.

# Requirements
- **Styling:** Tailwind CSS. Create a clean card layout with tabs or toggles for "Deposit" vs "Withdraw".
- **Inputs:** - `AssetSelector`: A dropdown choosing between MockUSDC and MockDAI.
  - `AmountInput`: A number input with a "MAX" button.
- **Action Buttons:** - Deposit button triggers `deposit()` from `useProtocolActions`.
  - Withdraw button triggers `withdraw()` from `useProtocolActions`. Disable buttons while `isTransacting` is true.
- **Client-Side Math (Crucial):** Before they click submit, show a "Projected Health Factor" below the input. 
  - New Deposit HF = `((Current Collateral + Deposit Value) * 0.75) / Current Borrows`. 
  - New Withdraw HF = `((Current Collateral - Withdraw Value) * 0.75) / Current Borrows`.
  - Warn the user in red text if a withdrawal will push their Health Factor below 1.0.