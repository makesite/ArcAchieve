// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ArcAchieve {
    address public admin;

    struct Achievement {
        string name;
        string description;
        string badge; // emoji or icon name
        uint256 points;
        uint256 totalAwarded;
    }

    struct Award {
        address recipient;
        uint256 achievementId;
        string note;
        uint256 timestamp;
    }

    Achievement[] public achievements;
    Award[] public awards;
    mapping(address => uint256) public totalPoints;
    mapping(address => uint256[]) private myAwards;
    mapping(address => mapping(uint256 => bool)) public hasAchievement;

    constructor() { admin = msg.sender; }

    function addAchievement(string calldata name, string calldata description, string calldata badge, uint256 points) external {
        require(msg.sender == admin, "Admin only");
        achievements.push(Achievement(name, description, badge, points, 0));
    }

    function award(address recipient, uint256 achievementId, string calldata note) external {
        require(msg.sender == admin, "Admin only");
        require(achievementId < achievements.length, "Invalid achievement");
        require(!hasAchievement[recipient][achievementId], "Already awarded");
        hasAchievement[recipient][achievementId] = true;
        achievements[achievementId].totalAwarded++;
        uint256 id = awards.length;
        awards.push(Award(recipient, achievementId, note, block.timestamp));
        myAwards[recipient].push(id);
        totalPoints[recipient] += achievements[achievementId].points;
    }

    function getAchievement(uint256 id) external view returns (Achievement memory) { return achievements[id]; }
    function getAward(uint256 id) external view returns (Award memory) { return awards[id]; }
    function getMyAwards() external view returns (uint256[] memory) { return myAwards[msg.sender]; }
    function getAwardsFor(address addr) external view returns (uint256[] memory) { return myAwards[addr]; }
    function totalAchievements() external view returns (uint256) { return achievements.length; }
    function totalAwards() external view returns (uint256) { return awards.length; }
}
