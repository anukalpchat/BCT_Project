# Context
Read the `copilot.md` file for full protocol architecture. 

# Task
Create an interface for liquidators at `src/pages/LiquidationPanel.jsx`.

# Requirements
- **Styling:** Tailwind CSS. Give this panel a distinct, slightly aggressive/trading-focused styling.
- **Borrower Input:** Since client-side event indexing is too slow, provide a Text Input for the user to manually paste a "Target Borrower Address" to evaluate.
- **Evaluation Logic:** Add a "Check Health" button that calls `BorrowingPool.getHealthFactor(targetAddress)`. If it is < 1.0 (1e18), reveal the Liquidation Form.
- **Liquidation Form:** - Dropdowns for `debtToken` and `collateralToken`.
  - Number input for `repayAmount`.
- **Profit Estimation:** Show the expected return before they submit: `Expected Collateral Seized = (repayAmount * (DebtPrice / CollateralPrice)) * 1.05`.
- **Action:** A prominent "Execute Liquidation" button that calls `liquidate()` from `useProtocolActions`.