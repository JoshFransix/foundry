// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {Casts} from "../../src/Casts.sol";

contract CastHandler is Test {
    Casts public immutable casts;
    address[] public actors;

    mapping(address actor => mapping(uint8 mould => uint256)) public minted;
    uint256 public totalMinted;

    constructor(Casts casts_) {
        casts = casts_;
        for (uint256 i; i < 5; ++i) {
            actors.push(makeAddr(string.concat("actor", vm.toString(i))));
        }
    }

    function mint(uint256 actorSeed, uint8 mould) external {
        address actor = actors[actorSeed % actors.length];
        mould = uint8(bound(mould, 0, 3));
        vm.prank(actor);
        try casts.mint(mould) {
            ++minted[actor][mould];
            ++totalMinted;
        } catch {}
    }

    function transfer(uint256 toSeed, uint256 tokenSeed) external {
        uint256 supply = casts.totalSupply();
        if (supply == 0) return;
        uint256 id = bound(tokenSeed, 1, supply);
        address from = casts.ownerOf(id);
        address to = actors[toSeed % actors.length];
        vm.prank(from);
        casts.transferFrom(from, to, id);
    }

    function actorCount() external view returns (uint256) {
        return actors.length;
    }
}

contract OnePerMouldInvariant is Test {
    Casts casts;
    CastHandler handler;

    function setUp() public {
        casts = new Casts(address(this), 0x0f);
        handler = new CastHandler(casts);
        targetContract(address(handler));
    }

    function invariant_AtMostOnePerCasterPerMould() public view {
        for (uint256 i; i < handler.actorCount(); ++i) {
            address actor = handler.actors(i);
            for (uint8 m; m < 4; ++m) {
                uint256 count = handler.minted(actor, m);
                assertLe(count, 1);
                assertEq(casts.hasCast(actor, m), count == 1);
            }
        }
    }

    function invariant_SupplyMatchesMints() public view {
        assertEq(casts.totalSupply(), handler.totalMinted());
        assertLe(casts.totalSupply(), handler.actorCount() * 4);
    }
}
