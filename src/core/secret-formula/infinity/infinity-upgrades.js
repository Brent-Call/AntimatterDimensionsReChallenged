// @ts-check
import { DC } from "../../constants";
import { DimBoost } from "../../dimboost";

function dimInfinityMult() {
  return Currency.infinitiesTotal.value.times(0.2).plus(1);
}
function chargedDimInfinityMult() {
  return 1 + Math.log10(Math.max(1, Currency.infinitiesTotal.value.pLog10())) * Math.sqrt(Ra.pets.teresa.level) / 150;
}

/**
 * @typedef {number[] | "all" | "buy10Mult" | "ipMult" |
 * "passiveIPGen" | "dimBoostRequirement" | "antimatterGalaxyRequirement" |
 * "allGalaxyStrength" | "dimBoostBaseStrength" | "startingDimBoosts"} effectTarget_t
 */
/**
 * @typedef {Object} InfinityUpgradeSpec
 * @property {DecimalSource} cost The cost of this upgrade, in Infinity Points
 * @property {string | function(): string} description The description of this upgrade as shown to the player in the UI
 * @property {DecimalSource | function(): DecimalSource} [effect]
 * @property {effectTarget_t} [effectTarget] Tells the game engine which game mechanic is impacted by this upgrade
 * @property {function(DecimalSource): string} [formatEffect]
 * @property {function(): boolean} [isDisabled]
 * @property {number[]} [unlockAntimatterChallenges] If set, this upgrade will be the unlock condition for the Challenges specified in the array
 */

//In this mod, Infinity Upgrades are specified in columns in arrays.  Their IDs & dependencies are dynamically generated.
//effectTarget lets you specify what an effect does, such as giving multipliers to specific Antimatter Dimensions or whatever.
//Note that the upgrades are arranged in order of nondecreasing cost.
//There is no need to do this from the game engine's point of view; it was done as a game design choice.

/**
 * Column 1--Production multipliers on specific Antimatter Dimensions.
 * @type {InfinityUpgradeSpec[]}
 */
const columnOne = [{
  cost: 1, //1^0
  description: function() {
    var base = InfinityUpgradesNew.columns[0][8].isBought ? 5 : 3;
    return `The 6th Antimatter Dimension gains a ${formatX(base)} multiplier for each Antimatter Galaxy`
  },
  effect: function() {
    var base = InfinityUpgradesNew.columns[0][8].isBought ? 5 : 3;
    return Math.pow(base, player.galaxies);
  },
  effectTarget: [6],
  formatEffect: value => formatX(value),
}, {
  cost: 2, //2^1
  description: "1st and 8th Antimatter Dimensions gain a multiplier based on Infinities",
  effect: () => dimInfinityMult(),
  effectTarget: [1, 8],
  formatEffect: value => formatX(value, 1, 1),
}, {
  cost: 9, //3^2
  description: "2nd and 7th Antimatter Dimensions gain a multiplier based on Infinities",
  effect: () => dimInfinityMult(),
  effectTarget: [2, 7],
  formatEffect: value => formatX(value, 1, 1)
}, {
  cost: 64, //4^3
  description: "3rd and 6th Antimatter Dimensions gain a multiplier based on Infinities",
  effect: () => dimInfinityMult(),
  effectTarget: [3, 6],
  formatEffect: value => formatX(value, 1, 1)
}, {
  cost: 625, //5^4
  description: "4th and 5th Antimatter Dimensions gain a multiplier based on Infinities",
  effect: () => dimInfinityMult(),
  effectTarget: [4, 5],
  formatEffect: value => formatX(value, 1, 1)
}, {
  cost: 1000,
  description: () => `Multiply Infinity Point gain by ${formatX(2)}`,
  effect: 2,
  effectTarget: "ipMult"
}, {
  cost: 15000,
  description: "Multiplier to 1st Antimatter Dimension based on unspent Infinity Points",
  effect: () => Currency.infinityPoints.value.dividedBy(2).pow(1.5).plus(1),
  effectTarget: [1],
  formatEffect: value => formatX(value, 2, 2),
}, {
  cost: 3162278, //ceiling(10^6.5)
  description: "Multiplier to 4th and 8th Antimatter Dimensions based on Dimension Boosts",
  effect: () => Decimal.pow(DimBoost.totalBoosts, 2).plus(1),
  effectTarget: [4, 8],
  formatEffect: value => formatX(value, 2, 2),
}, {
  cost: 1e12,
  description: "Infinity Upgrade 11 is stronger"
}];
/**
 * Column 2--Production multipliers on all Antimatter Dimensions.
 * @type {InfinityUpgradeSpec[]}
 */
const columnTwo = [{
  cost: 1,
  description: "Antimatter Dimensions gain a multiplier based on time played",
  effect: () => Math.pow(Time.totalTimePlayed.totalMinutes / 2, 0.15),
  effectTarget: "all",
  formatEffect: value => formatX(value, 2, 2)
}, {
  cost: 1,
  description: () => `Increase the multiplier for buying ${formatInt(10)} Antimatter Dimensions`,
  effect: () => 1.1,
  formatEffect: () => `${formatX(AntimatterDimensions.buyTenBASEMultiplier, 0, 2)} ➜ ${formatX(AntimatterDimensions.buyTenBASEMultiplier.times(1.1), 0, 2)}`,
  effectTarget: "buy10Mult",
  //isDisabled: Will be auto-generated.
}, {
  cost: 3,
  description: "Antimatter Dimensions gain a multiplier based on time spent in current Infinity",
  effect: () => Decimal.max(Math.pow(Time.thisInfinity.totalSeconds / 4, 0.25), 1),
  formatEffect: value => formatX(value, 2, 2),
  effectTarget: "all"
}, {
  cost: 3,
  description: "Antimatter Dimensions gain a multiplier based on Achievements completed",
  effect: () => {
    //No matter how many Achievements the player has, this upgrade still gives >1 multiplier.
    var numAchievements = Achievements.effectiveCount;
    if (numAchievements < 30 ) {
      return 1 - 2 / (numAchievements - 31);
    }
    //Else, ≥30 Achievements
    return Math.pow((numAchievements - 25), 3) / 40;
  },
  formatEffect: value => formatX(value, 2, 2),
  effectTarget: "all"
}, {
  cost: 10,
  description: () => `Passively generate Infinity Points ${formatInt(10)} times slower than your fastest Infinity`,
  // Cutting corners: this is not actual effect, but it is totalIPMult that is displyed on upgrade
  effect: () => (Teresa.isRunning || V.isRunning || Pelle.isDoomed ? DC.D0 : GameCache.totalIPMult.value),
  formatEffect: value => {
    if (Teresa.isRunning || V.isRunning) return "Disabled in this reality";
    if (Pelle.isDoomed) return "Disabled";
    if (player.records.bestInfinity.time >= 999999999999) return "Too slow to generate";
    return `${format(value, 2)} every ${Time.bestInfinity.times(10).toStringShort()}`;
  },
  effectTarget: "passiveIPGen"
}, {
  cost: 1000,
  description: () => `Multiply Infinity Point gain by ${formatX(2)}`,
  effect: 2,
  effectTarget: "ipMult"
}, {
  cost: 15000,
  description: "Antimatter Dimensions gain a multiplier based on current antimatter",
  effect: () => Math.pow(Currency.antimatter.exponent + 1, 0.5),
  effectTarget: "all",
  formatEffect: value => formatX(value, 2, 2)
}, {
  cost: 1e6,
  description: () => `${formatX(5)} on all Antimatter Dimensions`,
  effect: 5,
  effectTarget: "all",
}, {
  cost: 2e6,
  description: "Antimatter Dimensions gain a multiplier based on total antimatter produced, across all of time",
  effect: () => Math.pow(player.records.totalAntimatter.exponent + 1, 0.5),
  effectTarget: "all",
  formatEffect: value => formatX(value, 2, 2)
}];
/**
 * Column 3--Upgrades dealing with Galaxies or Dimension Boosts.
 * @type {InfinityUpgradeSpec[]}
 */
const columnThree = [{
  cost: 2,
  description: () => `Decrease the number of Dimensions needed for Dimension Boosts by ${formatInt(5)}`,
  effect: 5,
  effectTarget: "dimBoostRequirement"
}, {
  cost: 3,
  description: () =>
    `Decrease the number of Dimensions needed for Antimatter Galaxies by ${formatInt(10)}`,
  effect: 10,
  effectTarget: "antimatterGalaxyRequirement"
}, {
  cost: 5,
  description: () =>
    `All Galaxies are ${formatPercents(0.25)} stronger`,
  effect: 1.25,
  effectTarget: "allGalaxyStrength"
}, {
  cost: 9,
  description: () => {
    var retVal = "Multiply Infinity Point gain";
    if (PlayerProgress.eternityUnlocked()) {
      retVal += " based on Eternities.";
    } else {
      retVal += ". This will increase later in the game.";
    }
    return retVal;
  },
  effect: () => Currency.eternities.value.pow(0.2).plus(2),
  effectTarget: "ipMult",
  formatEffect: value => formatX(value, 2, 2)
}, {
  cost: 25,
  description: "Increase Dimension Boost multiplier",
  effect: 2.5,
  formatEffect: () => `${formatX(2, 0, 1)} ➜ ${formatX(2.5, 0, 1)}`,
  effectTarget: "dimBoostBaseStrength",
  //isDisabled: Will be auto-generated.
}, {
  cost: 1000,
  description: () => `Multiply Infinity Point gain by ${formatX(2)}`,
  effect: 2,
  effectTarget: "ipMult"
}, {
  cost: 300000,
  description: () =>
    `Decrease the number of Dimensions needed for Antimatter Galaxies by ${formatInt(1)} per Dimension Boost`,
  effect: () => DimBoost.totalBoosts,
  effectTarget: "antimatterGalaxyRequirement",
  formatEffect: value => `${formatInt(-value)}`,
}, {
  cost: 5e6,
  description: "Reduce post-infinity Antimatter Dimension and Tickspeed Upgrade cost multiplier scaling",
  effect: 1,
  effectTarget: "postInfinityAll",
  formatEffect: value => `${formatX(10)} ➜ ${formatX(9)}`,
  onPurchased: function() {
    GameCache.dimensionMultDecrease.invalidate();
    GameCache.tickSpeedMultDecrease.invalidate()
  }
}, {
  cost: 5e8,
  description: "Reduce post-infinity Antimatter Dimension cost multiplier scaling",
  effect: 1,
  effectTarget: "postInfinityAD",
  formatEffect: value => `${formatX(9)} ➜ ${formatX(8)}`,
  onPurchased: function() {
    GameCache.dimensionMultDecrease.invalidate();
  }
}];
/**
 * Column 4--Quality-of-life improvements, major progression milestones, etc.
 * Generally, these upgrades don't help within Challenges.
 * @type {InfinityUpgradeSpec[]}
 */
const columnFour = [{
  cost: 1,   // TODO: Change this upgrade so it's based on the highest amount of Replicanti reached in this Reality.
  description: () => `Multiply Infinity Point gain by ${formatX(2)}`,
  effect: 2, //Have it be based on player.records.thisReality.maxReplicanti
  effectTarget: "ipMult"
}, {
  cost: 3,
  description: "Unlock Antimatter Challenges 1-8",
  unlockAntimatterChallenges: [1, 2, 3, 4, 5, 6, 7, 8]
}, {
  cost: 4,
  description: () => {
    var retVal = `Only outside Challenges, ADs gain a multiplier based on the duration `;
    if (PlayerProgress.seenAlteredSpeed()) {
      retVal += `(game-time) `;
    }
    retVal += `of your fastest Infinity`;
    if (PlayerProgress.eternityUnlocked()) {
      retVal += ` in this Eternity`;
    }
    return retVal;
  },
  effect: () => {
    if (Player.isInAnyChallenge) {
      return 1;
    }
    //Your best Infinity time must be under 4 minutes, 49 seconds, 646 milliseconds for this upgrade to grant >1
    var bestTimeInSeconds = new Decimal(player.records.bestInfinity.time / 1000);
    //Effect is capped at 10^-250 seconds
    bestTimeInSeconds = bestTimeInSeconds.clampMin(DC.EM250);
    return bestTimeInSeconds.pow(0.6).dividedBy(30).recip().max(1);
  },
  formatEffect: value => {
    if (Player.isInAnyChallenge) {
      return "Disabled";
    }
    //Else:
    return formatX(value, 2, 2);
  },
  isDisabled: () => Player.isInAnyChallenge
}, {
  cost: 8,
  description: () => `Only outside Challenges, start every reset with ${formatInt(2)} Dimension Boosts`,
  effect: 2,
  effectTarget: "startingDimBoosts",
  isDisabled: () => Player.isInAnyChallenge
}, {
  cost: 9,
  description: "Unlock Antimatter Challenges 9-12",
  unlockAntimatterChallenges: [9, 10, 11, 12]
}, {
  cost: 1000,
  description: () => `Multiply Infinity Point gain by ${formatX(2)}`,
  effect: 2,
  effectTarget: "ipMult"
}, {
  cost: 1e6,
  description: () => `Only outside Challenges, increase the Dimension Boost multiplier to ${formatX(3, 1, 1)}`,
  effect: () => {
    if (Player.isInAnyChallenge) {
      return 1;
    }
    //Else, outside a Challenge:
    return 3;
  },
  effectTarget: "dimBoostBaseStrength",
  isDisabled: () => Player.isInAnyChallenge
}, {
  cost: 1e6,
  description: "Multiply Infinity Point gain based on Infinities",
  effect: () => 1.75 * Currency.infinitiesTotal.value.plus(1).log10() + 1,
  effectTarget: "ipMult",
  formatEffect: value => formatX(value, 2, 2)
}, {
  cost: 2e7,
  description: "Multiply Infinity Point gain based on time spent in this Infinity (required minimum: half a minute)",
  effect: () => {
    var seconds = Time.thisInfinity.totalSeconds;
    if (seconds < 30) { return DC.D1; }
    //Else:
    return Decimal.cbrt(seconds - 60).times(3).plus(10.4);
  },
  effectTarget: "ipMult",
  /**@param {Decimal} value*/
  formatEffect: function(value) {
    if (value.eq(1)) {
      return "Inactive";
    }
    //Else, multiplier is not 1, i.e. it actually does something.
    return formatX(value, 2, 2);
  }
}];

export const infinityUpgradesNew = {
  columns: [ columnOne, columnTwo, columnThree, columnFour ]
};

//TODO: at some point, we will have to delete these from the game code.
export const infinityUpgrades = {
  totalTimeMult: {
    id: "timeMult",
    cost: 1,
    description: "Antimatter Dimensions gain a multiplier based on time played",
    effect: () => Math.pow(Time.totalTimePlayed.totalMinutes / 2, 0.15),
    formatEffect: value => formatX(value, 2, 2),
    charged: {
      description: "Antimatter Dimensions gain a power effect based on time played and Teresa level",
      effect: () => 1 +
        Math.log10(Math.log10(Time.totalTimePlayed.totalMilliseconds)) *
        Math.pow(Ra.pets.teresa.level, 0.5) / 150,
      formatEffect: value => formatPow(value, 4, 4)
    }
  },
  dim18mult: {
    id: "18Mult",
    cost: 1,
    checkRequirement: () => InfinityUpgrade.totalTimeMult.isBought,
    description: "1st and 8th Antimatter Dimensions gain a multiplier based on Infinities",
    effect: () => dimInfinityMult(),
    formatEffect: value => formatX(value, 1, 1),
    charged: {
      description: "1st and 8th Antimatter Dimensions gain a power effect based on Infinities and Teresa level",
      effect: () => chargedDimInfinityMult(),
      formatEffect: value => formatPow(value, 4, 4)
    }
  },
  dim27mult: {
    id: "27Mult",
    cost: 1,
    checkRequirement: () => InfinityUpgrade.buy10Mult.isBought,
    description: "2nd and 7th Antimatter Dimensions gain a multiplier based on Infinities",
    effect: () => dimInfinityMult(),
    formatEffect: value => formatX(value, 1, 1),
    charged: {
      description: "2nd and 7th Antimatter Dimensions gain a power effect based on Infinities and Teresa level",
      effect: () => chargedDimInfinityMult(),
      formatEffect: value => formatPow(value, 4, 4)
    }
  },
  dim36mult: {
    id: "36Mult",
    cost: 1,
    checkRequirement: () => InfinityUpgrade.dim18mult.isBought,
    description: "3rd and 6th Antimatter Dimensions gain a multiplier based on Infinities",
    effect: () => dimInfinityMult(),
    formatEffect: value => formatX(value, 1, 1),
    charged: {
      description: "3rd and 6th Antimatter Dimensions gain a power effect based on Infinities and Teresa level",
      effect: () => chargedDimInfinityMult(),
      formatEffect: value => formatPow(value, 4, 4)
    }
  },
  dim45mult: {
    id: "45Mult",
    cost: 1,
    checkRequirement: () => InfinityUpgrade.dim27mult.isBought,
    description: "4th and 5th Antimatter Dimensions gain a multiplier based on Infinities",
    effect: () => dimInfinityMult(),
    formatEffect: value => formatX(value, 1, 1),
    charged: {
      description: "4th and 5th Antimatter Dimensions gain a power effect based on Infinities and Teresa level",
      effect: () => chargedDimInfinityMult(),
      formatEffect: value => formatPow(value, 4, 4)
    }
  },
  resetBoost: {
    id: "resetBoost",
    cost: 1,
    checkRequirement: () => InfinityUpgrade.dim36mult.isBought,
    description: () =>
      `Decrease the number of Dimensions needed for Dimension Boosts and Antimatter Galaxies by ${formatInt(9)}`,
    effect: 9,
    charged: {
      description: () => "Decrease Dimension Boost requirement based on Teresa level",
      effect: () => 1 / (1 + Math.sqrt(Ra.pets.teresa.level) / 10),
      formatEffect: value => `${formatX(value, 4, 4)}`
    }
  },
  buy10Mult: {
    id: "dimMult",
    cost: 1,
    description: () => `Increase the multiplier for buying ${formatInt(10)} Antimatter Dimensions`,
    effect: () => 1.1,
    formatEffect: () => `${formatX(2, 0, 1)} ➜ ${formatX(2.2, 0, 1)}`,
    charged: {
      description: () => `The multiplier for buying ${formatInt(10)} Antimatter Dimensions gains ` +
        "a power effect based on Teresa level",
      effect: () => 1 + Ra.pets.teresa.level / 200,
      formatEffect: value => formatPow(value, 3, 3)
    }
  },
  galaxyBoost: {
    id: "galaxyBoost",
    cost: 2,
    checkRequirement: () => InfinityUpgrade.dim45mult.isBought,
    description: "All Galaxies are twice as strong",
    effect: 2,
    charged: {
      description: "All Galaxies are stronger based on Teresa level",
      effect: () => 2 + Math.sqrt(Ra.pets.teresa.level) / 100,
      formatEffect: value => `+${formatPercents(value - 1)}`
    }
  },
  thisInfinityTimeMult: {
    id: "timeMult2",
    cost: 3,
    description: "Antimatter Dimensions gain a multiplier based on time spent in current Infinity",
    effect: () => Decimal.max(Math.pow(Time.thisInfinity.totalMinutes / 4, 0.25), 1),
    formatEffect: value => formatX(value, 2, 2),
    charged: {
      description:
        "Antimatter Dimensions gain a power effect based on time spent in current Infinity and Teresa level",
      effect: () => 1 +
        Math.log10(Math.log10(Time.thisInfinity.totalMilliseconds + 100)) *
        Math.sqrt(Ra.pets.teresa.level) / 150,
      formatEffect: value => formatPow(value, 4, 4)
    }
  },
  unspentIPMult: {
    id: "unspentBonus",
    cost: 5,
    checkRequirement: () => InfinityUpgrade.thisInfinityTimeMult.isBought,
    description: "Multiplier to 1st Antimatter Dimension based on unspent Infinity Points",
    effect: () => Currency.infinityPoints.value.dividedBy(2).pow(1.5).plus(1),
    formatEffect: value => formatX(value, 2, 2),
    charged: {
      description: "Multiplier to 1st Antimatter Dimension based on unspent Infinity Points, powered by Teresa level",
      effect: () => Currency.infinityPoints.value.dividedBy(2).pow(Math.sqrt(Ra.pets.teresa.level) * 1.5).plus(1),
      formatEffect: value => formatX(value, 2, 2)
    }
  },
  dimboostMult: {
    id: "resetMult",
    cost: 7,
    checkRequirement: () => InfinityUpgrade.unspentIPMult.isBought,
    description: "Increase Dimension Boost multiplier",
    effect: () => 2.5,
    formatEffect: () => `${formatX(2, 0, 1)} ➜ ${formatX(2.5, 0, 1)}`,
    charged: {
      description: "Dimension Boost multiplier gains a power effect based on Teresa level",
      effect: () => 1 + Ra.pets.teresa.level / 200,
      formatEffect: value => formatPow(value, 3, 3)
    }
  },
  ipGen: {
    id: "passiveGen",
    cost: 10,
    checkRequirement: () => InfinityUpgrade.dimboostMult.isBought,
    description: () => `Passively generate Infinity Points ${formatInt(10)} times slower than your fastest Infinity`,
    // Cutting corners: this is not actual effect, but it is totalIPMult that is displyed on upgrade
    effect: () => (Teresa.isRunning || V.isRunning || Pelle.isDoomed ? DC.D0 : GameCache.totalIPMult.value),
    formatEffect: value => {
      if (Teresa.isRunning || V.isRunning) return "Disabled in this reality";
      if (Pelle.isDoomed) return "Disabled";
      if (player.records.bestInfinity.time >= 999999999999) return "Too slow to generate";
      return `${format(value, 2)} every ${Time.bestInfinity.times(10).toStringShort()}`;
    },
    charged: {
      description: () =>
        `Gain Reality Machines each real-time second proportional to amount gained on Reality,
        increasing with Teresa level`,
      effect: () => Math.pow(Ra.pets.teresa.level, 2) *
        Ra.unlocks.continuousTTBoost.effects.autoPrestige.effectOrDefault(1),
      formatEffect: value => formatX(value, 2, 1)
    }
  },
  skipReset1: {
    id: "skipReset1",
    cost: 20,
    description: () =>
      `Start every reset with ${formatInt(1)} Dimension Boost, automatically unlocking the 5th Antimatter Dimension`,
  },
  skipReset2: {
    id: "skipReset2",
    cost: 40,
    checkRequirement: () => InfinityUpgrade.skipReset1.isBought,
    description: () =>
      `Start every reset with ${formatInt(2)} Dimension Boosts, automatically unlocking the 6th Antimatter Dimension`,
  },
  skipReset3: {
    id: "skipReset3",
    cost: 80,
    checkRequirement: () => InfinityUpgrade.skipReset2.isBought,
    description: () =>
      `Start every reset with ${formatInt(3)} Dimension Boosts, automatically unlocking the 7th Antimatter Dimension`,
  },
  skipResetGalaxy: {
    id: "skipResetGalaxy",
    cost: 300,
    checkRequirement: () => InfinityUpgrade.skipReset3.isBought,
    description: () =>
      `Start every reset with ${formatInt(4)} Dimension Boosts, automatically unlocking the 8th Antimatter Dimension;
      and an Antimatter Galaxy`,
  },
  ipOffline: {
    id: "ipOffline",
    cost: 1000,
    checkRequirement: () => Achievement(41).isUnlocked,
    description: () => (player.options.offlineProgress
      ? `Only while offline, gain ${formatPercents(0.5)} of your best IP/min without using Max All`
      : "This upgrade would give offline Infinity Point generation, but offline progress is currently disabled"),
    effect: () => (player.options.offlineProgress
      ? player.records.thisEternity.bestIPMsWithoutMaxAll.times(TimeSpan.fromMinutes(1).totalMilliseconds / 2)
      : DC.D0),
    isDisabled: () => !player.options.offlineProgress,
    formatEffect: value => `${format(value, 2, 2)} IP/min`,
  },
  ipMult: {
    id: "ipMult",
    cost: () => InfinityUpgrade.ipMult.cost,
    checkRequirement: () => Achievement(41).isUnlocked,
    costCap: DC.E6E6,
    costIncreaseThreshold: DC.E3E6,
    description: () => `Multiply Infinity Points from all sources by ${formatX(2)}`,
    // Normally the multiplier caps at e993k or so with 3300000 purchases, but if the cost is capped then we just give
    // an extra e7k to make the multiplier look nice
    effect: () => (player.IPMultPurchases >= 3300000 ? DC.E1E6 : DC.D2.pow(player.IPMultPurchases)),
    cap: () => Effarig.eternityCap ?? DC.E1E6,
    formatEffect: value => formatX(value, 2, 2),
  }
};
