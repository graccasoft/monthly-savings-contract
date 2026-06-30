// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract MonthlySavings is ReentrancyGuard {
    using SafeERC20 for IERC20;

    address public immutable owner;
    IERC20  public immutable token;
    uint256 public immutable windowDays; // withdrawals allowed days 1..windowDays

    event Deposited(address indexed from, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    modifier onlyWindow() {
        require(currentDayOfMonth() <= windowDays, "withdrawals closed");
        _;
    }

    constructor(address _token, uint256 _windowDays) {
        require(_token != address(0), "bad token");
        require(_windowDays >= 1 && _windowDays <= 28, "bad window");
        owner = msg.sender;
        token = IERC20(_token);
        windowDays = _windowDays;
    }

    // Anyone can fund it. You must approve() this contract on the token first.
    function deposit(uint256 amount) external {
        require(amount > 0, "zero");
        token.safeTransferFrom(msg.sender, address(this), amount);
        emit Deposited(msg.sender, amount);
    }

    function withdraw(uint256 amount) external onlyOwner onlyWindow nonReentrant {
        require(amount > 0, "zero");
        token.safeTransfer(owner, amount);
        emit Withdrawn(owner, amount);
    }

    function withdrawAll() external onlyOwner onlyWindow nonReentrant {
        uint256 bal = token.balanceOf(address(this));
        require(bal > 0, "empty");
        token.safeTransfer(owner, bal);
        emit Withdrawn(owner, bal);
    }

    function balance() external view returns (uint256) {
        return token.balanceOf(address(this));
    }

    function isWithdrawalOpen() external view returns (bool) {
        return currentDayOfMonth() <= windowDays;
    }

    // Day of month (1-31) from block.timestamp, UTC. Hinnant's civil-date algorithm.
    function currentDayOfMonth() public view returns (uint256 day) {
        uint256 z = block.timestamp / 86400 + 719468;
        uint256 era = z / 146097;
        uint256 doe = z - era * 146097;
        uint256 yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
        uint256 doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
        uint256 mp  = (5 * doy + 2) / 153;
        day = doy - (153 * mp + 2) / 5 + 1;
    }
}
