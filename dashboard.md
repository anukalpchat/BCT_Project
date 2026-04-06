# Context
Read the `copilot.md` file for full protocol architecture. 

# Task
Create the main interface at `src/pages/Dashboard.jsx`.

# Requirements
- **Styling:** Use Tailwind CSS for a modern, dark-mode preferred DeFi aesthetic. 
- **Data Source:** Consume data from the `useProtocolData` hook. Display a loading spinner if data is fetching.
- **Components:**
  1. **NetPositionCard:** Shows `Net Value = (Total Collateral - Total Borrow)`. Use large, clear typography.
  2. **HealthFactorGauge:** A visual indicator for the user's Health Factor. 
     - If HF > 1.5: Green (Safe)
     - If HF between 1.0 and 1.5: Yellow (Warning)
     - If HF < 1.0: Red (Liquidatable)
  3. **CollateralSummary:** A clean Tailwind table showing Token Name, Deposited Amount, and USD Value.
  4. **BorrowSummary:** A clean Tailwind table showing Token Name, Borrowed Amount, and USD Value.
- **Formatting:** Format all currency values to 2 decimal places.