export const lendingPoolABI = [
  "function deposit(address token,uint256 amount)",
  "function withdraw(address token,uint256 amount)",
  "function getUserDeposit(address user,address token) view returns (uint256)",
]

export const borrowingPoolABI = [
  "function borrow(address token,uint256 amount)",
  "function repay(address token,uint256 amount)",
  "function borrows(address user,address token) view returns (uint256)",
  "function getHealthFactor(address user) view returns (uint256)",
  "function getTotalBorrowValue(address user) view returns (uint256)",
  "function getTotalCollateralValue(address user) view returns (uint256)",
]

export const liquidationManagerABI = [
  "function liquidate(address borrower,address debtToken,address collateralToken,uint256 repayAmount)",
]

export const priceOracleABI = [
  "function getPrice(address token) view returns (uint256)",
]

export const interestRateModelABI = [
  "function getBorrowRate(uint256 totalBorrowed,uint256 totalDeposited) view returns (uint256)",
]

export const erc20ABI = [
  "function approve(address spender,uint256 amount) returns (bool)",
  "function balanceOf(address owner) view returns (uint256)",
]
