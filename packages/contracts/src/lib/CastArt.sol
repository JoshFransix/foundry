// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Glyphs} from "./Glyphs.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

library CastArt {
    using Strings for uint256;
    using Strings for address;

    uint8 internal constant RING = 0;
    uint8 internal constant COIN = 1;
    uint8 internal constant KEY = 2;
    uint8 internal constant BUST = 3;

    struct Piece {
        uint256 tokenId;
        uint8 mould;
        address caster;
        address owner;
        uint40 castAt;
    }

    struct Stamp {
        uint256 idScale;
        uint256 idY;
        uint256 addressScale;
        uint256 addressY;
        string ink;
    }

    function tokenURI(Piece memory piece) internal pure returns (string memory) {
        string memory json = string.concat(
            '{"name":"Cast #',
            piece.tokenId.toString(),
            '","description":"',
            description(piece),
            '","image":"data:image/svg+xml;base64,',
            Base64.encode(bytes(svg(piece))),
            '","attributes":',
            attributes(piece),
            "}"
        );
        return string.concat("data:application/json;base64,", Base64.encode(bytes(json)));
    }

    function svg(Piece memory piece) internal pure returns (string memory) {
        return string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">',
            "<defs>",
            '<radialGradient id="h" cx="50%" cy="44%" r="62%">',
            '<stop offset="0" stop-color="#2b1a0f"/><stop offset="1" stop-color="#0d0b09"/>',
            "</radialGradient>",
            '<linearGradient id="b" x1="0" y1="0" x2="1" y2="1">',
            '<stop offset="0" stop-color="#e6b47c"/><stop offset=".48" stop-color="#ad7642"/>',
            '<stop offset="1" stop-color="#5a381c"/>',
            "</linearGradient>",
            "</defs>",
            '<rect width="600" height="600" fill="url(#h)"/>',
            shape(piece.mould),
            stamp(piece),
            '<path d="M40 560h520" stroke="#ad7642" stroke-opacity=".35"/>',
            "</svg>"
        );
    }

    function mouldName(uint8 mould) internal pure returns (string memory) {
        if (mould == RING) return "Ring";
        if (mould == COIN) return "Coin";
        if (mould == KEY) return "Key";
        return "Bust";
    }

    function shortAddress(address account) internal pure returns (bytes memory out) {
        bytes memory full = bytes(account.toHexString());
        out = new bytes(13);
        for (uint256 i; i < 6; ++i) {
            out[i] = full[i];
        }
        out[6] = ".";
        out[7] = ".";
        out[8] = ".";
        for (uint256 i; i < 4; ++i) {
            out[9 + i] = full[38 + i];
        }
    }

    function description(Piece memory piece) private pure returns (string memory) {
        return string.concat(
            "A bronze ",
            _lower(mouldName(piece.mould)),
            " poured at the Foundry and stamped for ",
            piece.caster.toHexString(),
            "."
        );
    }

    function attributes(Piece memory piece) private pure returns (string memory) {
        return string.concat(
            '[{"trait_type":"Mould","value":"',
            mouldName(piece.mould),
            '"},{"trait_type":"Caster","value":"',
            piece.caster.toHexString(),
            '"},{"trait_type":"Owner","value":"',
            piece.owner.toHexString(),
            '"},{"display_type":"date","trait_type":"Cast at","value":',
            uint256(piece.castAt).toString(),
            "}]"
        );
    }

    function shape(uint8 mould) private pure returns (string memory) {
        if (mould == RING) {
            return '<circle cx="300" cy="250" r="112" fill="none" stroke="url(#b)" stroke-width="46"/>';
        }
        if (mould == COIN) {
            return string.concat(
                '<circle cx="300" cy="290" r="200" fill="url(#b)"/>',
                '<circle cx="300" cy="290" r="178" fill="none" stroke="#5a381c" stroke-opacity=".55" stroke-width="3"/>'
            );
        }
        if (mould == KEY) {
            return string.concat(
                '<g fill="url(#b)">',
                '<circle cx="300" cy="140" r="64"/>',
                '<path d="M286 200h28v190h44v26h-44v18h30v26h-58z"/>',
                "</g>",
                '<circle cx="300" cy="140" r="24" fill="#1c130d"/>'
            );
        }
        return string.concat(
            '<g fill="url(#b)">',
            '<ellipse cx="300" cy="160" rx="58" ry="70"/>',
            '<path d="M276 220h48v40h-48z"/>',
            '<path d="M180 380c0-72 50-112 120-118 70 6 120 46 120 118z"/>',
            '<path d="M220 384h160v26H220z"/>',
            "</g>"
        );
    }

    function stamp(Piece memory piece) private pure returns (string memory) {
        Stamp memory s = piece.mould == COIN
            ? Stamp({idScale: 6, idY: 200, addressScale: 2, addressY: 300, ink: "#3b2413"})
            : Stamp({idScale: 3, idY: 452, addressScale: 2, addressY: 500, ink: "#c48e5a"});

        bytes memory id = bytes(string.concat("#", piece.tokenId.toString()));
        return string.concat(
            '<g fill="none" stroke="',
            s.ink,
            '" stroke-linecap="round" stroke-linejoin="round">',
            _line(id, s.idScale, s.idY),
            _line(shortAddress(piece.caster), s.addressScale, s.addressY),
            "</g>"
        );
    }

    function _line(bytes memory text, uint256 scale, uint256 y) private pure returns (string memory) {
        uint256 x = 300 - (Glyphs.width(text.length) * scale) / 2;
        return string.concat(
            '<g transform="translate(',
            x.toString(),
            " ",
            y.toString(),
            ") scale(",
            scale.toString(),
            ')" stroke-width="1.2">',
            Glyphs.render(text),
            "</g>"
        );
    }

    function _lower(string memory s) private pure returns (string memory) {
        bytes memory b = bytes(s);
        if (b.length > 0 && b[0] >= "A" && b[0] <= "Z") b[0] = bytes1(uint8(b[0]) + 32);
        return string(b);
    }
}
