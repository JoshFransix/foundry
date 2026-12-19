// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Casts} from "../src/Casts.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {Test} from "forge-std/Test.sol";

contract RejectsTokens {}

contract RejectsEther {
    receive() external payable {
        revert();
    }
}

contract CastsTest is Test {
    uint8 constant RING = 0;
    uint8 constant COIN = 1;
    uint8 constant KEY = 2;
    uint8 constant BUST = 3;

    Casts casts;
    address owner = makeAddr("owner");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    event Cast(uint256 indexed tokenId, address indexed caster, uint8 indexed mould);
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);

    function setUp() public {
        casts = new Casts(owner, bit(COIN));
    }

    function test_Metadata() public view {
        assertEq(casts.name(), "Foundry Casts");
        assertEq(casts.symbol(), "CAST");
        assertEq(casts.owner(), owner);
        assertEq(casts.activeMoulds(), bit(COIN));
        assertEq(casts.price(), 0);
    }

    function test_MintStoresRecord() public {
        vm.warp(1_766_000_000);
        vm.prank(alice);
        uint256 id = casts.mint(COIN);

        assertEq(id, 1);
        assertEq(casts.ownerOf(id), alice);
        assertEq(casts.totalSupply(), 1);
        assertTrue(casts.hasCast(alice, COIN));
        assertFalse(casts.hasCast(alice, RING));

        Casts.Record memory r = casts.record(id);
        assertEq(r.caster, alice);
        assertEq(r.mould, COIN);
        assertEq(r.castAt, 1_766_000_000);
    }

    function test_MintEmitsCastThenTransfer() public {
        vm.expectEmit(address(casts));
        emit Cast(1, alice, COIN);
        vm.expectEmit(address(casts));
        emit Transfer(address(0), alice, 1);

        vm.prank(alice);
        casts.mint(COIN);
    }

    function test_IdsAreSequential() public {
        vm.prank(alice);
        assertEq(casts.mint(COIN), 1);
        vm.prank(bob);
        assertEq(casts.mint(COIN), 2);
    }

    function test_RevertWhen_MintingSameMouldTwice() public {
        vm.startPrank(alice);
        casts.mint(COIN);
        vm.expectRevert(abi.encodeWithSelector(Casts.AlreadyCast.selector, alice, COIN));
        casts.mint(COIN);
        vm.stopPrank();
    }

    function test_LimitSurvivesTransfer() public {
        vm.startPrank(alice);
        casts.mint(COIN);
        casts.transferFrom(alice, bob, 1);
        vm.expectRevert(abi.encodeWithSelector(Casts.AlreadyCast.selector, alice, COIN));
        casts.mint(COIN);
        vm.stopPrank();

        vm.prank(bob);
        assertEq(casts.mint(COIN), 2);
    }

    function test_OnePerMouldNotOnePerAddress() public {
        vm.prank(owner);
        casts.setActiveMoulds(0x0f);

        vm.startPrank(alice);
        for (uint8 m; m < 4; ++m) {
            casts.mint(m);
        }
        vm.stopPrank();

        assertEq(casts.balanceOf(alice), 4);
        assertEq(casts.castMask(alice), 0x0f);
    }

    function test_RevertWhen_MouldUnknown() public {
        vm.expectRevert(abi.encodeWithSelector(Casts.UnknownMould.selector, uint8(4)));
        vm.prank(alice);
        casts.mint(4);
    }

    function test_RevertWhen_MouldClosed() public {
        vm.expectRevert(abi.encodeWithSelector(Casts.MouldClosed.selector, RING));
        vm.prank(alice);
        casts.mint(RING);
    }

    function test_RevertWhen_PaymentWrong() public {
        vm.deal(alice, 1 ether);
        vm.expectRevert(abi.encodeWithSelector(Casts.WrongPayment.selector, 1, 0));
        vm.prank(alice);
        casts.mint{value: 1}(COIN);

        vm.prank(owner);
        casts.setPrice(0.01 ether);

        vm.expectRevert(abi.encodeWithSelector(Casts.WrongPayment.selector, 0, 0.01 ether));
        vm.prank(alice);
        casts.mint(COIN);

        vm.prank(alice);
        casts.mint{value: 0.01 ether}(COIN);
        assertEq(address(casts).balance, 0.01 ether);
    }

    function test_RevertWhen_ReceiverRejectsTokens() public {
        RejectsTokens receiver = new RejectsTokens();
        vm.expectRevert(
            abi.encodeWithSelector(IERC721Errors.ERC721InvalidReceiver.selector, address(receiver))
        );
        vm.prank(address(receiver));
        casts.mint(COIN);
    }

    function test_SetActiveMoulds() public {
        vm.prank(owner);
        casts.setActiveMoulds(bit(KEY) | bit(BUST));

        vm.prank(alice);
        casts.mint(KEY);
        vm.expectRevert(abi.encodeWithSelector(Casts.MouldClosed.selector, COIN));
        vm.prank(alice);
        casts.mint(COIN);
    }

    function test_RevertWhen_MaskHasUnknownBits() public {
        vm.expectRevert(abi.encodeWithSelector(Casts.InvalidMouldMask.selector, uint8(0x10)));
        vm.prank(owner);
        casts.setActiveMoulds(0x10);

        vm.expectRevert(abi.encodeWithSelector(Casts.InvalidMouldMask.selector, uint8(0x12)));
        new Casts(owner, 0x12);
    }

    function test_RevertWhen_NotOwner() public {
        bytes memory err = abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice);
        vm.startPrank(alice);
        vm.expectRevert(err);
        casts.setPrice(1);
        vm.expectRevert(err);
        casts.setActiveMoulds(0x0f);
        vm.expectRevert(err);
        casts.withdraw(payable(alice));
        vm.stopPrank();
    }

    function test_Withdraw() public {
        vm.prank(owner);
        casts.setPrice(0.02 ether);
        vm.deal(alice, 1 ether);
        vm.prank(alice);
        casts.mint{value: 0.02 ether}(COIN);

        vm.prank(owner);
        casts.withdraw(payable(bob));
        assertEq(bob.balance, 0.02 ether);
        assertEq(address(casts).balance, 0);
    }

    function test_RevertWhen_WithdrawTargetRejects() public {
        address sink = address(new RejectsEther());
        vm.prank(owner);
        casts.setPrice(1);
        vm.deal(alice, 1);
        vm.prank(alice);
        casts.mint{value: 1}(COIN);

        vm.expectRevert(Casts.WithdrawFailed.selector);
        vm.prank(owner);
        casts.withdraw(payable(sink));
    }

    function test_OwnershipIsTwoStep() public {
        vm.prank(owner);
        casts.transferOwnership(alice);
        assertEq(casts.owner(), owner);

        vm.prank(alice);
        casts.acceptOwnership();
        assertEq(casts.owner(), alice);
    }

    function test_RevertWhen_RecordOrUriForMissingToken() public {
        bytes memory err = abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 7);
        vm.expectRevert(err);
        casts.record(7);
        vm.expectRevert(err);
        casts.tokenURI(7);
    }

    function test_HasCastIsFalseForUnknownMould() public view {
        assertFalse(casts.hasCast(alice, 9));
    }

    function testFuzz_Mint(address caster, uint8 mould) public {
        assumeNotPrecompile(caster);
        assumeNotForgeAddress(caster);
        vm.assume(caster != address(0) && caster.code.length == 0);
        vm.prank(owner);
        casts.setActiveMoulds(0x0f);

        vm.prank(caster);
        if (mould >= 4) {
            vm.expectRevert(abi.encodeWithSelector(Casts.UnknownMould.selector, mould));
            casts.mint(mould);
            return;
        }
        uint256 id = casts.mint(mould);
        assertEq(casts.ownerOf(id), caster);
        assertEq(casts.castMask(caster), bit(mould));
    }
}

function bit(uint8 mould) pure returns (uint8) {
    return uint8(1) << mould;
}
