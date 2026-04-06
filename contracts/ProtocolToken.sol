// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ProtocolToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 100_000_000 * 1e18;

    error ProtocolToken__MaxSupplyExceeded(uint256 attemptedSupply, uint256 maxSupply);

    constructor() ERC20("Protocol Token", "PTK") Ownable(msg.sender) {}

    function mint(address to, uint256 amount) external onlyOwner {
        uint256 newSupply = totalSupply() + amount;
        if (newSupply > MAX_SUPPLY) {
            revert ProtocolToken__MaxSupplyExceeded(newSupply, MAX_SUPPLY);
        }

        _mint(to, amount);
    }
}
