// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ILiquidationManager {
    function liquidate(address borrower, address debtToken, address collateralToken, uint256 repayAmount) external;
}
