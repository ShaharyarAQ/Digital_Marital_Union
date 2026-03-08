// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Base64.sol";

contract DigitalRingSBT is ERC721, Ownable {
    error Soulbound(); // Used to prevent transfers

    uint256 public nextTokenId;
    mapping(uint256 => string) private _tokenURIs;

    constructor() ERC721("Digital Ring", "RING") Ownable(msg.sender) {}

    function mintRing(
        address to,
        string memory partnerAName,
        string memory partnerBName,
        uint256 unionTimestamp
    ) external onlyOwner returns (uint256 tokenId) {
        tokenId = nextTokenId++;
        _safeMint(to, tokenId);

        // Generate SVG image
        string memory svg = _generateSVG(partnerAName, partnerBName);

        // Encode SVG
        string memory imageURI = string(
            abi.encodePacked(
                "data:image/svg+xml;base64,",
                Base64.encode(bytes(svg))
            )
        );

        // Build JSON metadata with image field
        string memory json = string(
            abi.encodePacked(
                '{"name":"Digital Ring #',
                _uintToString(tokenId),
                '",',
                '"description":"Soulbound NFT representing an on-chain marriage union.",',
                '"image":"',
                imageURI,
                '",',
                '"attributes":[',
                '{"trait_type":"Partner A","value":"',
                _escape(partnerAName),
                '"},',
                '{"trait_type":"Partner B","value":"',
                _escape(partnerBName),
                '"},',
                '{"trait_type":"Union Timestamp","value":"',
                _uintToString(unionTimestamp),
                '"}',
                "]}"
            )
        );

        string memory encoded = Base64.encode(bytes(json));

        _tokenURIs[tokenId] = string(
            abi.encodePacked("data:application/json;base64,", encoded)
        );
    }

    function tokenURI(
        uint256 tokenId
    ) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "NONEXISTENT_TOKEN");
        return _tokenURIs[tokenId];
    }

    // --- Soulbound enforcement ---
    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) revert Soulbound();
        return super._update(to, tokenId, auth);
    }

    // Helper functions
    function _uintToString(uint256 v) private pure returns (string memory) {
        if (v == 0) return "0";
        uint256 j = v;
        uint256 len;
        while (j != 0) {
            len++;
            j /= 10;
        }
        bytes memory b = new bytes(len);
        while (v != 0) {
            len--;
            b[len] = bytes1(uint8(48 + (v % 10)));
            v /= 10;
        }
        return string(b);
    }

    // Minimal JSON string escape for quotes/backslashes (enough for names)
    function _escape(string memory s) private pure returns (string memory) {
        bytes memory b = bytes(s);
        bytes memory out = new bytes(b.length * 2);
        uint256 k;
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 c = b[i];
            if (c == '"' || c == "\\") {
                out[k++] = "\\";
                out[k++] = c;
            } else {
                out[k++] = c;
            }
        }
        bytes memory trimmed = new bytes(k);
        for (uint256 i = 0; i < k; i++) trimmed[i] = out[i];
        return string(trimmed);
    }

    // Create a ring SVG
    function _generateSVG(
        string memory partnerAName,
        string memory partnerBName
    ) private pure returns (string memory) {
        return
            string(
                abi.encodePacked(
                    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">',
                    "<defs>",
                    '<radialGradient id="bg" cx="50%" cy="50%" r="50%">',
                    '<stop offset="0%" stop-color="#f8f9fa"/>',
                    '<stop offset="100%" stop-color="#e9ecef"/>',
                    "</radialGradient>",
                    '<linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">',
                    '<stop offset="0%" stop-color="#FFD700"/>',
                    '<stop offset="50%" stop-color="#FFC107"/>',
                    '<stop offset="100%" stop-color="#FFB300"/>',
                    "</linearGradient>",
                    "</defs>",
                    '<rect width="100%" height="100%" fill="url(#bg)"/>',
                    '<circle cx="200" cy="200" r="90" stroke="url(#gold)" stroke-width="18" fill="none"/>',
                    '<circle cx="200" cy="200" r="70" stroke="#FFD700" stroke-width="4" fill="none" opacity="0.4"/>',
                    '<text x="50%" y="65%" dominant-baseline="middle" text-anchor="middle" fill="#212529" font-size="22" font-family="Arial, sans-serif">',
                    partnerAName,
                    " &amp; ",
                    partnerBName,
                    "</text>",
                    "</svg>"
                )
            );
    }
}
