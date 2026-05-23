// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title DailyDrop — Claim daily USDC rewards once per 24h
contract DailyDrop {
    address public owner;
    uint256 public dailyAmount;
    uint256 public claimInterval;
    uint256 public totalClaims;
    uint256 public totalDistributed;

    mapping(address => uint256) public lastClaim;
    mapping(address => uint256) public claimCount;
    address[] public claimers;
    mapping(address => bool) private hasClaimed;

    event Deposited(address by, uint256 amount);
    event Claimed(address indexed claimer, uint256 amount, uint256 timestamp);
    event DailyAmountUpdated(uint256 newAmount);

    constructor() {
        owner = msg.sender;
        dailyAmount = 0.0001 ether; // 0.0001 USDC
        claimInterval = 24 hours;
    }

    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    function deposit() external payable {
        require(msg.value > 0, "Need USDC");
        emit Deposited(msg.sender, msg.value);
    }

    function claim() external {
        require(address(this).balance >= dailyAmount, "Pool empty");
        require(block.timestamp >= lastClaim[msg.sender] + claimInterval, "Too soon");
        if (!hasClaimed[msg.sender]) {
            claimers.push(msg.sender);
            hasClaimed[msg.sender] = true;
        }
        lastClaim[msg.sender] = block.timestamp;
        claimCount[msg.sender]++;
        totalClaims++;
        totalDistributed += dailyAmount;
        (bool ok,) = msg.sender.call{value: dailyAmount}("");
        require(ok, "Transfer failed");
        emit Claimed(msg.sender, dailyAmount, block.timestamp);
    }

    function canClaim(address who) external view returns (bool, uint256 nextAt) {
        uint256 next = lastClaim[who] + claimInterval;
        return (block.timestamp >= next, next);
    }

    function setDailyAmount(uint256 amount) external {
        require(msg.sender == owner, "Not owner");
        require(amount > 0, "Amount > 0");
        dailyAmount = amount;
        emit DailyAmountUpdated(amount);
    }

    function setInterval(uint256 seconds_) external {
        require(msg.sender == owner, "Not owner");
        require(seconds_ >= 3600, "Min 1 hour");
        claimInterval = seconds_;
    }

    function poolBalance() external view returns (uint256) { return address(this).balance; }
    function claimerCount() external view returns (uint256) { return claimers.length; }

    function getTopClaimers(uint256 count) external view returns (address[] memory addrs, uint256[] memory counts) {
        uint256 len = claimers.length;
        uint256 n = count > len ? len : count;
        addrs = new address[](n);
        counts = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            addrs[i] = claimers[len - 1 - i];
            counts[i] = claimCount[claimers[len - 1 - i]];
        }
    }
}
