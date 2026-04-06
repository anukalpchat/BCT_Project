// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ILendingPool {
    function deposit(address token, uint256 amount) external;

    function withdraw(address token, uint256 amount) external;

    function getUserDeposit(address user, address token) external view returns (uint256);

    function seizeCollateral(address borrower, address liquidator, address token, uint256 amount) external;

    function totalDeposits(address token) external view returns (uint256);

    function supportedAssets(address token) external view returns (bool);
}
