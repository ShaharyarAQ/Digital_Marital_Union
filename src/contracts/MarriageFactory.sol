// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./MarriageContract.sol";
import "./DigitalRing.sol";

contract MarriageFactory {
    
    event MarriageCreated(
        address indexed creator,
        address indexed partnerB,
        address marriageContract,
        uint256 ringTokenId
    );

    error InvalidPartner();
    error SamePartner();
    error NotParticipant();

    DigitalRingSBT public immutable ring;

    address[] public marriages; // Stores all deployed marriage contracts

    // Find marriages by participant
    mapping(address => address[]) private _marriagesOf;

    constructor() {
        ring = new DigitalRingSBT(); // Mint NFT
        ring.transferOwnership(address(this));
    }

    // Payable allows creator to send initial deposit
    function createMarriage(
        address partnerB,
        string calldata partnerAName,
        string calldata partnerBName
    ) external payable returns (address marriageAddr, uint256 ringTokenId) {
        if (partnerB == address(0)) revert InvalidPartner();
        if (partnerB == msg.sender) revert SamePartner();

        // Deploy new marriage, forward initial deposit via constructor payable
        MarriageContract marriage = new MarriageContract{value: msg.value}(msg.sender, partnerB);
        marriageAddr = address(marriage);

        marriages.push(marriageAddr); // Push into registery
        _marriagesOf[msg.sender].push(marriageAddr);
        _marriagesOf[partnerB].push(marriageAddr);

        // Mint soulbound ring to the MarriageContract address (one ring per marriage)
        // ringTokenId = ring.mintRing(marriageAddr, partnerAName, partnerBName, block.timestamp);
        ringTokenId = ring.mintRing(msg.sender, partnerAName, partnerBName, block.timestamp);

        emit MarriageCreated(msg.sender, partnerB, marriageAddr, ringTokenId); // Frontend can listen the event
    }

    // Helper functions for frontend
    function marriagesCount() external view returns (uint256) {
        return marriages.length;
    } // Return total marriages

    function getMarriages() external view returns (address[] memory) {
        return marriages;
    } // Return all addresses

    function getMarriagesOf(address user) external view returns (address[] memory) {
        return _marriagesOf[user];
    } // Return marriage for a specific user
}