// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract InterestRateModel {
    uint256 public constant OPTIMAL_UTILISATION = 0.8e18;
    uint256 public constant BASE_RATE = 634195839;
    uint256 public constant SLOPE_1 = 0.1e18;
    uint256 public constant SLOPE_2 = 3.0e18;

    function getBorrowRate(uint256 totalBorrowed, uint256 totalDeposited) external pure returns (uint256 rate) {
        if (totalDeposited == 0) {
            return BASE_RATE;
        }

        uint256 utilisation = totalBorrowed * 1e18 / totalDeposited;

        if (utilisation <= OPTIMAL_UTILISATION) {
            rate = BASE_RATE + (utilisation * SLOPE_1 / 1e18);
        } else {
            uint256 excessUtil = utilisation - OPTIMAL_UTILISATION;
            rate = BASE_RATE + SLOPE_1 + (excessUtil * SLOPE_2 / (1e18 - OPTIMAL_UTILISATION));
        }
    }

    function getUtilisationRatio(uint256 totalBorrowed, uint256 totalDeposited) external pure returns (uint256) {
        if (totalDeposited == 0) {
            return 0;
        }

        return totalBorrowed * 1e18 / totalDeposited;
    }
}
