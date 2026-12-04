// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract LandRegistry {
    address public immutable owner;

    struct Anchor {
        bytes32 dataHash;
        address anchoredBy;
        uint256 anchoredAt;
        bool exists;
    }

    mapping(string => Anchor) private anchors;

    event LandAnchored(
        string indexed recordId,
        bytes32 dataHash,
        address indexed anchoredBy,
        uint256 anchoredAt
    );

    constructor() {
        owner = msg.sender;
    }

    function anchorLandRecord(string calldata recordId, bytes32 dataHash) external {
        require(msg.sender == owner, "Only registry owner can anchor");
        require(bytes(recordId).length > 0, "recordId required");
        require(dataHash != bytes32(0), "dataHash required");
        require(!anchors[recordId].exists, "record already anchored");

        anchors[recordId] = Anchor({
            dataHash: dataHash,
            anchoredBy: msg.sender,
            anchoredAt: block.timestamp,
            exists: true
        });

        emit LandAnchored(recordId, dataHash, msg.sender, block.timestamp);
    }

    function getAnchor(string calldata recordId)
        external
        view
        returns (bytes32 dataHash, address anchoredBy, uint256 anchoredAt, bool exists)
    {
        Anchor memory anchor = anchors[recordId];
        return (anchor.dataHash, anchor.anchoredBy, anchor.anchoredAt, anchor.exists);
    }
}