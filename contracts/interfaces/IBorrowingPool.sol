// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IBorrowingPool {
    function borrow(address token, uint256 amount) external;

    function repay(address token, uint256 amount) external;

    function repayFor(address borrower, address token, uint256 amount) external;

    function borrows(address user, address token) external view returns (uint256);

    function getHealthFactor(address user) external view returns (uint256);

    function getTotalBorrowValue(address user) external view returns (uint256);

    function getTotalCollateralValue(address user) external view returns (uint256);
}
