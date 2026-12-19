// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {CastArt} from "./lib/CastArt.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

contract Casts is ERC721, Ownable2Step {
    struct Record {
        address caster;
        uint8 mould;
        uint40 castAt;
    }

    uint8 public constant MOULD_COUNT = 4;
    uint8 internal constant ALL_MOULDS = uint8((uint256(1) << MOULD_COUNT) - 1);

    // Read together on every mint, so kept in one slot.
    uint96 public price;
    uint64 private _lastId;
    uint8 public activeMoulds;

    mapping(uint256 tokenId => Record) private _records;
    mapping(address caster => uint8 mask) public castMask;

    event Cast(uint256 indexed tokenId, address indexed caster, uint8 indexed mould);
    event PriceSet(uint96 price);
    event ActiveMouldsSet(uint8 mask);

    error UnknownMould(uint8 mould);
    error MouldClosed(uint8 mould);
    error AlreadyCast(address caster, uint8 mould);
    error WrongPayment(uint256 sent, uint256 price);
    error InvalidMouldMask(uint8 mask);
    error WithdrawFailed();

    constructor(address initialOwner, uint8 initialMoulds)
        ERC721("Foundry Casts", "CAST")
        Ownable(initialOwner)
    {
        _setActiveMoulds(initialMoulds);
    }

    function mint(uint8 mould) external payable returns (uint256 tokenId) {
        if (mould >= MOULD_COUNT) revert UnknownMould(mould);
        uint8 bit = uint8(1) << mould;
        if (activeMoulds & bit == 0) revert MouldClosed(mould);
        if (msg.value != price) revert WrongPayment(msg.value, price);

        uint8 mask = castMask[msg.sender];
        if (mask & bit != 0) revert AlreadyCast(msg.sender, mould);
        castMask[msg.sender] = mask | bit;

        tokenId = ++_lastId;
        _records[tokenId] = Record({caster: msg.sender, mould: mould, castAt: uint40(block.timestamp)});

        emit Cast(tokenId, msg.sender, mould);
        _safeMint(msg.sender, tokenId);
    }

    function hasCast(address caster, uint8 mould) external view returns (bool) {
        return mould < MOULD_COUNT && castMask[caster] & (uint8(1) << mould) != 0;
    }

    function record(uint256 tokenId) external view returns (Record memory) {
        _requireOwned(tokenId);
        return _records[tokenId];
    }

    function totalSupply() external view returns (uint256) {
        return _lastId;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        address owner = _requireOwned(tokenId);
        Record memory r = _records[tokenId];
        return CastArt.tokenURI(
            CastArt.Piece({
                tokenId: tokenId, mould: r.mould, caster: r.caster, owner: owner, castAt: r.castAt
            })
        );
    }

    function setPrice(uint96 newPrice) external onlyOwner {
        price = newPrice;
        emit PriceSet(newPrice);
    }

    function setActiveMoulds(uint8 mask) external onlyOwner {
        _setActiveMoulds(mask);
    }

    function withdraw(address payable to) external onlyOwner {
        (bool ok,) = to.call{value: address(this).balance}("");
        if (!ok) revert WithdrawFailed();
    }

    function _setActiveMoulds(uint8 mask) private {
        if (mask & ~ALL_MOULDS != 0) revert InvalidMouldMask(mask);
        activeMoulds = mask;
        emit ActiveMouldsSet(mask);
    }
}
