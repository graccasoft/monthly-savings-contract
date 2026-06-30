const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

// The local chain clock can only move forward. These helpers jump to the next
// calendar date (UTC) matching a predicate, strictly after the current block.
async function jumpTo(predicate) {
  let t = (await time.latest()) + 1;
  for (let i = 0; i < 366 * 12; i++) {
    const d = new Date(t * 1000);
    if (predicate(d)) {
      await time.setNextBlockTimestamp(t);
      await ethers.provider.send("evm_mine", []);
      return t;
    }
    t += 86400;
  }
  throw new Error("no matching date found");
}

const onDay = (day) => (d) => d.getUTCDate() === day;
const onDate = (month, day) => (d) =>
  d.getUTCMonth() + 1 === month && d.getUTCDate() === day;

describe("MonthlySavings", function () {
  let token, savings, owner, other;
  const WINDOW = 3;

  beforeEach(async function () {
    [owner, other] = await ethers.getSigners();

    const Mock = await ethers.getContractFactory("MockUSDT");
    token = await Mock.deploy();
    await token.waitForDeployment();

    const Savings = await ethers.getContractFactory("MonthlySavings");
    savings = await Savings.deploy(await token.getAddress(), WINDOW);
    await savings.waitForDeployment();

    await token.mint(other.address, ethers.parseEther("1000"));
  });

  describe("deposits", function () {
    it("accepts deposits anytime, from anyone", async function () {
      const amt = ethers.parseEther("100");
      await token.connect(other).approve(await savings.getAddress(), amt);
      await expect(savings.connect(other).deposit(amt))
        .to.emit(savings, "Deposited")
        .withArgs(other.address, amt);
      expect(await savings.balance()).to.equal(amt);
    });

    it("rejects zero deposits", async function () {
      await expect(savings.deposit(0)).to.be.revertedWith("zero");
    });
  });

  describe("date window", function () {
    it("currentDayOfMonth matches the real UTC date", async function () {
      await jumpTo(onDay(15));
      expect(await savings.currentDayOfMonth()).to.equal(15);

      await jumpTo(onDay(31));
      expect(await savings.currentDayOfMonth()).to.equal(31);

      await jumpTo(onDate(2, 29));
      expect(await savings.currentDayOfMonth()).to.equal(29);
    });

    it("window OPEN on the 1st, 2nd, 3rd", async function () {
      for (const d of [1, 2, 3]) {
        await jumpTo(onDay(d));
        expect(await savings.isWithdrawalOpen()).to.equal(true);
      }
    });

    it("window CLOSED on the 4th and later", async function () {
      for (const d of [4, 5, 15, 28]) {
        await jumpTo(onDay(d));
        expect(await savings.isWithdrawalOpen()).to.equal(false);
      }
    });
  });

  describe("withdrawals", function () {
    beforeEach(async function () {
      const amt = ethers.parseEther("500");
      await token.approve(await savings.getAddress(), amt);
      await savings.deposit(amt);
    });

    it("owner can withdraw during the window", async function () {
      await jumpTo(onDay(2));
      await expect(savings.withdraw(ethers.parseEther("100")))
        .to.emit(savings, "Withdrawn")
        .withArgs(owner.address, ethers.parseEther("100"));
    });

    it("owner CANNOT withdraw outside the window", async function () {
      await jumpTo(onDay(10));
      await expect(
        savings.withdraw(ethers.parseEther("100"))
      ).to.be.revertedWith("withdrawals closed");
    });

    it("non-owner cannot withdraw even during the window", async function () {
      await jumpTo(onDay(2));
      await expect(
        savings.connect(other).withdraw(ethers.parseEther("100"))
      ).to.be.revertedWith("not owner");
    });

    it("withdrawAll empties the vault during the window", async function () {
      await jumpTo(onDay(1));
      await savings.withdrawAll();
      expect(await savings.balance()).to.equal(0);
    });
  });
});
