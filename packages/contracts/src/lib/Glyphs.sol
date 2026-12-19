// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// Stroke glyphs on a 6 by 10 cell, drawn as SVG paths so the stamp renders the same everywhere.
/// The web app ships the same table in packages/chain/src/glyphs.ts; keep them in step.
library Glyphs {
    using Strings for uint256;

    uint256 internal constant CELL_WIDTH = 6;
    uint256 internal constant CELL_HEIGHT = 10;
    uint256 internal constant ADVANCE = 9;

    error NoGlyph(bytes1 char);

    function width(uint256 length) internal pure returns (uint256) {
        return length == 0 ? 0 : length * ADVANCE - (ADVANCE - CELL_WIDTH);
    }

    function render(bytes memory text) internal pure returns (string memory out) {
        for (uint256 i; i < text.length; ++i) {
            if (text[i] == " ") continue;
            out = string.concat(
                out, '<path transform="translate(', (i * ADVANCE).toString(), ' 0)" d="', path(text[i]), '"/>'
            );
        }
    }

    function path(bytes1 c) internal pure returns (string memory) {
        if (c == "0") return "M1 0h4l1 1v8l-1 1H1L0 9V1zM5 1 1 9";
        if (c == "1") return "M1 2l2-2v10M1 10h4";
        if (c == "2") return "M0 1l1-1h4l1 1v3l-6 6h6";
        if (c == "3") return "M0 0h6L3 4h2l1 1v4l-1 1H1L0 9";
        if (c == "4") return "M4 10V0L0 7h6";
        if (c == "5") return "M6 0H0v4h5l1 1v4l-1 1H0";
        if (c == "6") return "M5 0H2L0 3v6l1 1h4l1-1V6L5 5H0";
        if (c == "7") return "M0 0h6L2 10";
        if (c == "8") return "M1 0h4l1 1v3l-1 1H1L0 4V1zM1 5h4l1 1v3l-1 1H1L0 9V6z";
        if (c == "9") return "M6 5H1L0 4V1l1-1h4l1 1v6l-2 3H1";
        if (c == "a") return "M1 4h4l1 1v5M6 7H1L0 8v1l1 1h5";
        if (c == "b") return "M0 0v10h5l1-1V5L5 4H0";
        if (c == "c") return "M6 4H1L0 5v4l1 1h5";
        if (c == "d") return "M6 0v10H1L0 9V5l1-1h5";
        if (c == "e") return "M0 7h6V5L5 4H1L0 5v4l1 1h5";
        if (c == "f") return "M5 0H3L2 1v9M0 4h5";
        if (c == "x") return "M0 4l6 6M6 4l-6 6";
        if (c == ".") return "M3 10h0";
        if (c == "#") return "M2 0 1 10M5 0 4 10M0 3h6M0 7h6";
        revert NoGlyph(c);
    }
}
