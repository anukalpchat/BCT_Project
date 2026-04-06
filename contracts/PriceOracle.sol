// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./interfaces/IPriceOracle.sol";

contract PriceOracle is Ownable, IPriceOracle {
    mapping(address => uint256) private prices;

    error PriceOracle__PriceNotSet(address token);

    event PriceUpdated(address indexed token, uint256 price);

    constructor() Ownable(msg.sender) {}

    function setPrice(address token, uint256 price) external onlyOwner {
        prices[token] = price;
        emit PriceUpdated(token, price);
    }

    function getPrice(address token) external view override returns (uint256) {
        uint256 price = prices[token];
        if (price == 0) {
            revert PriceOracle__PriceNotSet(token);
        }

        return price;
    }
}
