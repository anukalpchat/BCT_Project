# Context
Read the `copilot.md` file for full protocol architecture. 

# Task
Create a component at `src/pages/BorrowRepay.jsx` for managing debt.

# Requirements
- **Styling:** Tailwind CSS. Create a card layout similar to the Deposit panel, with tabs for "Borrow" and "Repay".
- **Borrow Limits:** Calculate and display the "Max Borrowable Amount" dynamically: `(Total Collateral * 0.75) - Current Borrows`.
- **Inputs:** Asset selector and Amount input. Add a progress bar or text indicator showing what percentage of their borrowing capacity they are using.
- **Action Buttons:** Link to `borrow()` and `repay()` from `useProtocolActions`.
- **Dynamic APR:** Include a mock or read-only display of the current Borrow APR (fetch this via the `InterestRateModel` contract or leave a clean placeholder if contract reading is too complex here).