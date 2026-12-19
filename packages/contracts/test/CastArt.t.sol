// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Casts} from "../src/Casts.sol";
import {CastArt} from "../src/lib/CastArt.sol";
import {Glyphs} from "../src/lib/Glyphs.sol";
import {Test} from "forge-std/Test.sol";
import {Base64} from "solady/utils/Base64.sol";
import {LibString} from "solady/utils/LibString.sol";

contract GlyphsHarness {
    function path(bytes1 c) external pure returns (string memory) {
        return Glyphs.path(c);
    }
}

address constant SAMPLE = address(uint160(0x7a3f) << 144 | 0xc0de);

contract CastArtTest is Test {
    string constant JSON_PREFIX = "data:application/json;base64,";
    string constant SVG_PREFIX = "data:image/svg+xml;base64,";

    Casts casts;
    address owner = makeAddr("owner");
    address alice = SAMPLE;
    address bob = makeAddr("bob");

    function setUp() public {
        casts = new Casts(owner, 0x0f);
        vm.warp(1_766_100_000);
    }

    function test_TokenUriIsBase64Json() public {
        string memory json = _json(_mint(alice, CastArt.COIN));

        assertEq(vm.parseJsonString(json, ".name"), "Cast #1");
        assertEq(
            vm.parseJsonString(json, ".description"),
            "A bronze coin poured at the Foundry and stamped for 0x7a3f00000000000000000000000000000000c0de."
        );
        assertTrue(LibString.startsWith(vm.parseJsonString(json, ".image"), SVG_PREFIX));
    }

    function test_Attributes() public {
        string memory json = _json(_mint(alice, CastArt.KEY));

        assertEq(vm.parseJsonString(json, ".attributes[0].trait_type"), "Mould");
        assertEq(vm.parseJsonString(json, ".attributes[0].value"), "Key");
        assertEq(vm.parseJsonAddress(json, ".attributes[1].value"), alice);
        assertEq(vm.parseJsonAddress(json, ".attributes[2].value"), alice);
        assertEq(vm.parseJsonString(json, ".attributes[3].display_type"), "date");
        assertEq(vm.parseJsonUint(json, ".attributes[3].value"), 1_766_100_000);
    }

    function test_OwnerFollowsTransferButStampStays() public {
        uint256 id = _mint(alice, CastArt.COIN);
        string memory before = _svg(id);

        vm.prank(alice);
        casts.transferFrom(alice, bob, id);
        string memory json = _json(id);

        assertEq(vm.parseJsonAddress(json, ".attributes[1].value"), alice);
        assertEq(vm.parseJsonAddress(json, ".attributes[2].value"), bob);
        assertEq(_svg(id), before);
    }

    function test_SvgCarriesMouldShape() public {
        assertTrue(
            LibString.contains(_svg(_mint(alice, CastArt.RING)), 'r="112" fill="none" stroke="url(#b)"')
        );
        assertTrue(LibString.contains(_svg(_mint(alice, CastArt.COIN)), '<circle cx="300" cy="290" r="200"'));
        assertTrue(LibString.contains(_svg(_mint(alice, CastArt.KEY)), '<circle cx="300" cy="140" r="64"/>'));
        assertTrue(LibString.contains(_svg(_mint(alice, CastArt.BUST)), '<ellipse cx="300" cy="160"'));
    }

    function test_SvgStampsIdAndShortAddress() public {
        string memory svg = _svg(_mint(alice, CastArt.COIN));

        assertTrue(
            LibString.startsWith(svg, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">')
        );
        assertTrue(LibString.endsWith(svg, "</svg>"));
        // "#1" at scale 6 is 15 units wide, centred on 300.
        assertTrue(LibString.contains(svg, "translate(255 200) scale(6)"));
        // "0x7a3f...c0de" at scale 2 is 114 units wide.
        assertTrue(LibString.contains(svg, "translate(186 300) scale(2)"));
        assertEq(LibString.indicesOf(svg, "<path transform=").length, 2 + 13);
        assertTrue(LibString.contains(svg, Glyphs.path("#")));
        assertTrue(LibString.contains(svg, Glyphs.path("x")));
    }

    function test_ShortAddress() public pure {
        assertEq(string(CastArt.shortAddress(SAMPLE)), "0x7a3f...c0de");
        assertEq(string(CastArt.shortAddress(address(0))), "0x0000...0000");
    }

    function test_EveryAddressCharHasAGlyph() public pure {
        bytes memory chars = "0123456789abcdefx.#";
        for (uint256 i; i < chars.length; ++i) {
            assertGt(bytes(Glyphs.path(chars[i])).length, 0);
        }
    }

    function test_RevertWhen_GlyphMissing() public {
        GlyphsHarness harness = new GlyphsHarness();
        vm.expectRevert(abi.encodeWithSelector(Glyphs.NoGlyph.selector, bytes1("G")));
        harness.path("G");
    }

    function testFuzz_UriDecodesForAnyCaster(address caster, uint8 mould) public {
        assumeNotPrecompile(caster);
        assumeNotForgeAddress(caster);
        vm.assume(caster != address(0) && caster.code.length == 0);
        mould = uint8(bound(mould, 0, 3));

        string memory json = _json(_mint(caster, mould));
        assertEq(vm.parseJsonAddress(json, ".attributes[1].value"), caster);
        assertEq(vm.parseJsonString(json, ".attributes[0].value"), CastArt.mouldName(mould));
    }

    function test_WriteSampleSvgs() public {
        if (!vm.envOr("WRITE_SAMPLES", false)) return;
        vm.createDir("out/samples", true);
        for (uint8 m; m < 4; ++m) {
            string memory file = string.concat("out/samples/", CastArt.mouldName(m), ".svg");
            vm.writeFile(file, _svg(_mint(address(uint160(0xa11ce + m)), m)));
        }
    }

    function _mint(address caster, uint8 mould) private returns (uint256) {
        vm.prank(caster);
        return casts.mint(mould);
    }

    function _json(uint256 id) private view returns (string memory) {
        string memory uri = casts.tokenURI(id);
        assertTrue(LibString.startsWith(uri, JSON_PREFIX));
        return string(Base64.decode(LibString.slice(uri, bytes(JSON_PREFIX).length)));
    }

    function _svg(uint256 id) private view returns (string memory) {
        string memory image = vm.parseJsonString(_json(id), ".image");
        return string(Base64.decode(LibString.slice(image, bytes(SVG_PREFIX).length)));
    }
}
