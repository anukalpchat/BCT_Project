# Context
Read the `copilot.md` file for full protocol architecture. 

# Task
Create a React hook at `src/hooks/useContracts.js` that connects to the user's MetaMask wallet and instantiates the protocol's smart contracts.

# Requirements
- **ethers v6 Syntax Strict:** You MUST use `ethers.BrowserProvider(window.ethereum)`. Do not use the deprecated Web3Provider. 
- **State Management:** Track the connected `address`, `signer`, and a `isConnecting` boolean.
- **Contract Instantiation:** Instantiate `LendingPool`, `BorrowingPool`, `LiquidationManager`, and `PriceOracle` using standard `ethers.Contract(address, abi, signer)`.
- **ABIs & Addresses:** Create placeholder constants for the contract addresses and import dummy ABIs from a `src/constants/abis.js` file (assume it exports `lendingPoolABI`, etc.).
- **Wallet Connection:** Include a `connectWallet()` function that requests accounts from MetaMask.
- **Return Object:** Return `{ lendingPool, borrowingPool, liquidationManager, priceOracle, signer, address, connectWallet, isConnecting }`.
- **Error Handling:** Catch and console.log any connection errors (e.g., user rejects request).