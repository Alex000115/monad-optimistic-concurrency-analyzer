// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/**
 * @title OccOptimizedStorage
 * @dev Explains how structuring array buckets avoids hot-spot global storage updates.
 */
contract OccOptimizedStorage {
    
    // Instead of using a single global counter variable (which forces sequential updates),
    // we partition data arrays using salt keys to maximize parallel thread access boundaries.
    mapping(uint256 => uint256) public bucketedCounters;

    event CounterIncremented(uint256 indexed bucketId, uint256 currentVal);

    /**
     * @notice Increments isolated value counters natively.
     * @param salt A unique runtime indicator used to scatter storage updates.
     */
    function incrementBucketedCounter(uint256 salt) external {
        uint256 targetBucket = uint256(keccak256(abi.encodePacked(msg.sender, salt))) % 16;
        bucketedCounters[targetBucket]++;
        
        emit CounterIncremented(targetBucket, bucketedCounters[targetBucket]);
    }
}
