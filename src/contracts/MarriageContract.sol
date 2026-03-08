// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";


// To prevent reentrancy attacks
contract MarriageContract is ReentrancyGuard {
    

    // Errors
    error NotPartnerA();
    error NotPartnerB();
    error InvalidRecipient();
    error InvalidAmount();
    error NoPendingRequest();
    error AlreadyApproved();
    error NotApprovedYet();
    error TimelockNotExpired(uint256 unlockTime);
    error AlreadyExecuted();
    error InsufficientBalance();

    // Events that frontend can listen to
    event Deposited(address indexed from, uint256 amount);
    event WithdrawalProposed(uint256 indexed requestId, address indexed to, uint256 amount, uint256 createdAt);
    event WithdrawalApproved(uint256 indexed requestId, address indexed by);
    event WithdrawalExecuted(uint256 indexed requestId, address indexed to, uint256 amount);

    
    // Immutable partners 
    address public immutable partnerA;
    address public immutable partnerB;

    // Timelock is 48 hours as required.
    // uint256 public constant TIMELOCK = 48 hours;

    // Timelock is 30 seconds for testing
    uint256 public constant TIMELOCK = 30 seconds;

    struct WithdrawalRequest {
        address to;
        uint256 amount;
        uint256 createdAt;
        bool approvedByB;
        bool executed;
    }

    uint256 public nextRequestId;
    mapping(uint256 => WithdrawalRequest) public requests;

    modifier onlyPartnerA() {
        if (msg.sender != partnerA) revert NotPartnerA();
        _;
    }

    modifier onlyPartnerB() {
        if (msg.sender != partnerB) revert NotPartnerB();
        _;
    }

    constructor(address _partnerA, address _partnerB) payable {
        if (_partnerA == address(0) || _partnerB == address(0) || _partnerA == _partnerB) {
            revert InvalidRecipient();
        }
        partnerA = _partnerA;
        partnerB = _partnerB;

        if (msg.value > 0) {
            emit Deposited(msg.sender, msg.value);
        }
    }

    // Accept ETH anytime
    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    function deposit() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    // Partner A proposes a withdrawal
    function proposeWithdrawal(address to, uint256 amount) external onlyPartnerA returns (uint256 requestId) {
        if (to == address(0)) revert InvalidRecipient();
        if (amount == 0) revert InvalidAmount();
        if (address(this).balance < amount) revert InsufficientBalance();

        requestId = nextRequestId++;
        requests[requestId] = WithdrawalRequest({
            to: to,
            amount: amount,
            createdAt: block.timestamp,
            approvedByB: false,
            executed: false
        });

        emit WithdrawalProposed(requestId, to, amount, block.timestamp);
    }

    // Partner B approves a proposal
    function approveWithdrawal(uint256 requestId) external onlyPartnerB {
        WithdrawalRequest storage r = requests[requestId];
        if (r.to == address(0)) revert NoPendingRequest();
        if (r.executed) revert AlreadyExecuted();
        if (r.approvedByB) revert AlreadyApproved();

        r.approvedByB = true;
        emit WithdrawalApproved(requestId, msg.sender);
    }

    // After B approved + timelock passed, either partner can execute
    function executeWithdrawal(uint256 requestId) external nonReentrant {
        WithdrawalRequest storage r = requests[requestId];
        if (r.to == address(0)) revert NoPendingRequest();
        if (r.executed) revert AlreadyExecuted();
        if (!r.approvedByB) revert NotApprovedYet();

        uint256 unlockTime = r.createdAt + TIMELOCK;
        if (block.timestamp < unlockTime) revert TimelockNotExpired(unlockTime);

        if (msg.sender != partnerA && msg.sender != partnerB) revert InvalidRecipient();

        // Checks-Effects-Interactions
        r.executed = true;

        (bool ok, ) = r.to.call{value: r.amount}("");
        require(ok, "ETH_TRANSFER_FAILED");

        emit WithdrawalExecuted(requestId, r.to, r.amount);
    }

    // Helper function for frontend: time remaining (0 if executable)
    function timeUntilExecutable(uint256 requestId) external view returns (uint256) {
        WithdrawalRequest storage r = requests[requestId];
        if (r.to == address(0) || r.executed) return 0;
        uint256 unlockTime = r.createdAt + TIMELOCK;
        if (block.timestamp >= unlockTime) return 0;
        return unlockTime - block.timestamp;
    }
}