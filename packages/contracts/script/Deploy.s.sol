// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {Casts} from "../src/Casts.sol";
import {Script, console} from "forge-std/Script.sol";

contract Deploy is Script {
    function run() external returns (Casts casts) {
        require(block.chainid == 84_532 || block.chainid == 31_337, "Deploy: Base Sepolia or anvil only");
        address owner = vm.envAddress("CASTS_OWNER");
        uint8 moulds = uint8(vm.envOr("ACTIVE_MOULDS", uint256(2)));

        vm.startBroadcast();
        casts = new Casts(owner, moulds);
        vm.stopBroadcast();

        console.log("Casts", address(casts));
        console.log("block", block.number);
    }
}
