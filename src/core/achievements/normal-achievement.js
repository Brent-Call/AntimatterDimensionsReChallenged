import { GameMechanicState } from "../game-mechanics";
import { DC } from "../constants";

class AchievementState extends GameMechanicState {
  constructor(config) {
    super(config);
    this._row = Math.floor(this.id / 10);
    this._column = this.id % 10;
    this._bitmask = 1 << (this.column - 1);
    this._inverseBitmask = ~this._bitmask;
    this.registerEvents(config.checkEvent, args => this.tryUnlock(args));
  }

  get name() {
    return this.config.name;
  }

  get row() {
    return this._row;
  }

  get column() {
    return this._column;
  }

  get isPreReality() {
    return this.row < 14;
  }

  get isPrePelle() {
    return this.row < 18;
  }

  get isUnlocked() {
    return (player.achievementBits[this.row - 1] & this._bitmask) !== 0;
  }

  get isDisabled() {
    return Pelle.isDisabled("achievements") && Pelle.disabledAchievements.includes(this.id);
  }

  get isEffectActive() {
    return this.isUnlocked && !this.isDisabled;
  }

  tryUnlock(args) {
    if (this.isUnlocked) return;
    if (!this.config.checkRequirement(args)) return;
    this.unlock();
  }

  lock() {
    player.achievementBits[this.row - 1] &= this._inverseBitmask;
  }

  unlock(auto) {
    if (this.isUnlocked) return;
    player.achievementBits[this.row - 1] |= this._bitmask;
    if (typeof(this.config.triggerTabNotification) === "string") {
      var key = this.config.triggerTabNotification;
      TabNotification[key].clearTrigger();
      TabNotification[key].tryTrigger();
    }
    if (this.config.effectTarget == "startingAntimatter") {
      //Due to how effects are set up, we need to recalculate this value immediately.
      Achievements.cacheEffects();
    }
    if (this.id === 85 || this.id === 93) {
      Autobuyer.bigCrunch.bumpAmount(4);
    }
    if (this.id === 47 && !PlayerProgress.realityUnlocked()) {
      Modal.message.show(`Since you performed an Infinity in under a minute, the UI changed on the screen.
        Instead of the Dimensions disappearing, they stay and the Big Crunch button appears on top of them.
        This is purely visual, and is there to prevent flickering.`, {}, 3);
    }
    if (this.id === 148 || this.id === 166) {
      GameCache.staticGlyphWeights.invalidate();
    }
    if (auto) {
      GameUI.notify.reality(`Automatically unlocked: ${this.name}`);
    } else {
      GameUI.notify.success(`Achievement: ${this.name}`);
    }
    if (player.speedrun.isActive && !player.speedrun.achievementTimes[this.id]) {
      // This stores a lot of data in the savefile and seems particularly suceptible to floating-point rounding issues
      // for some reason, so we floor to get rid of fractions of milliseconds and reduce what filesize impact we can
      player.speedrun.achievementTimes[this.id] = Math.floor(player.records.realTimePlayed);
    }
    Achievements._power.invalidate();
    EventHub.dispatch(GAME_EVENT.ACHIEVEMENT_UNLOCKED);
  }
}

/**
 * @param {number} id
 * @returns {AchievementState}
 */
export const Achievement = AchievementState.createAccessor(GameDatabase.achievements.normal);

export const Achievements = {
  /**
   * @type {AchievementState[]}
   */
  all: Achievement.index.compact(),

  /**
   * @type {AchievementState[]}
   */
  get preReality() {
    return Achievements.all.filter(ach => ach.isPreReality);
  },

  /**
   * @type {AchievementState[]}
   */
  get prePelle() {
    return Achievements.all.filter(ach => ach.isPrePelle);
  },

  get allRows() {
    const count = Achievements.all.map(a => a.row).max();
    return Achievements.rows(1, count);
  },

  get preRealityRows() {
    const count = Achievements.preReality.map(a => a.row).max();
    return Achievements.rows(1, count);
  },

  get prePelleRows() {
    const count = Achievements.prePelle.map(a => a.row).max();
    return Achievements.rows(1, count);
  },

  rows: (start, count) => Array.range(start, count).map(Achievements.row),

  row: row => Array.range(row * 10 + 1, 8).map(Achievement),

  get effectiveCount() {
    const unlockedAchievements = Achievements.all.countWhere(a => a.isUnlocked);
    return unlockedAchievements;
  },

  get period() {
    return GameCache.achievementPeriod.value;
  },

  autoAchieveUpdate(diff) {
    if (!PlayerProgress.realityUnlocked()) return;
    if (!player.reality.autoAchieve || RealityUpgrade(8).isLockingMechanics) {
      player.reality.achTimer = Math.clampMax(player.reality.achTimer + diff, this.period);
      return;
    }
    if (Achievements.preReality.every(a => a.isUnlocked)) return;

    player.reality.achTimer += diff;
    if (player.reality.achTimer < this.period) return;

    for (const achievement of Achievements.preReality.filter(a => !a.isUnlocked)) {
      achievement.unlock(true);
      player.reality.achTimer -= this.period;
      if (player.reality.achTimer < this.period) break;
    }
    player.reality.gainedAutoAchievements = true;
  },

  get timeToNextAutoAchieve() {
    if (!PlayerProgress.realityUnlocked()) return 0;
    if (GameCache.achievementPeriod.value === 0) return 0;
    if (Achievements.preReality.countWhere(a => !a.isUnlocked) === 0) return 0;
    return this.period - player.reality.achTimer;
  },

  _power: new Lazy(() => {
    if (!Achievement(12).isEffectActive) {
      //Achievement Multiplier not unlocked yet:
      return 1;
    }
    //Else, we have unlocked the Achievement Multiplier:
    const unlockedRows = Achievements.allRows
      .countWhere(row => row.every(ach => ach.isUnlocked));
    const basePower = Math.pow(1.25, unlockedRows) * Math.pow(1.03, Achievements.effectiveCount);
    const exponent = getAdjustedGlyphEffect("effarigachievement") * Ra.unlocks.achievementPower.effectOrDefault(1);
    return Math.pow(basePower, exponent);
  }),

  get power() {
    if (Pelle.isDisabled("achievementMult")) return 1;
    return Achievements._power.value;
  },

  /**
   * Calculates the "base Tickspeed from Achievements" which is used in a few other places in the game.
   * Note that a value of 0 means "Tickspeed as a mechanic isn't unlocked yet,"
   * a value of 1 means "1 tick per second,"
   * a value of 100 means "100 ticks per second," etc.
   * @returns {Decimal}
   */
  getBaseTickspeed() {
    if (!Achievement(11).isEffectActive) {
      //Set tickspeed to 0 if the player doesn't have the Achievement:
      return DC.D0;
    }
    //Else, tickspeed as a mechanic is unlocked & is boosted by certain Achievements:
    return this.effectsCached.baseTickspeed;
  },

  //Call this once per tick.  Loop through all Achievements, evaluate their effect.
  cacheEffects: function() {
    this.effectsCached = {
      baseTickspeed: DC.D1,
      allADsMultiplier: DC.D1,
      allGalaxyStrength: 1,
      buy10Multi: DC.D1,
      specificADMultipliers: Array.repeat(DC.D1, 9),
      dimensionalSacrificeFormulaBoost: 0,
      startingAntimatter: 10,
      ghostDimBoosts: 0
    };
    this.all.forEach( ach => {
      /**
       * effectTarget specifies which game system is affected by this Achievement.
       * @type {string | undefined}
       */
      const effectTarget = ach.config.effectTarget;
      switch (effectTarget) {
      case "baseTickspeed":
        this.effectsCached.baseTickspeed = this.effectsCached.baseTickspeed.dividedByEffectOf(ach);
        break;
      case "allADs":
        this.effectsCached.allADsMultiplier = this.effectsCached.allADsMultiplier.timesEffectOf(ach);
        break;
      case "someADs":
        ach.config.affectedTiers.forEach( tier => {
          this.effectsCached.specificADMultipliers[tier] = this.effectsCached.specificADMultipliers[tier].timesEffectOf(ach);
        }, this);
        break;
      case "dimensionalSacrificeFormulaBoost":
        this.effectsCached.dimensionalSacrificeFormulaBoost += ach.effectOrDefault(0);
        break;
      case "startingAntimatter":
        this.effectsCached.startingAntimatter = Math.max(this.effectsCached.startingAntimatter, ach.effectOrDefault(0));
        break;
      case "allGalaxyStrength":
        this.effectsCached.allGalaxyStrength = this.effectsCached.allGalaxyStrength * ach.effectOrDefault(1);
        break;
      case "buy10Multi":
        this.effectsCached.buy10Multi = this.effectsCached.buy10Multi.timesEffectOf(ach);
        break;
      case "ghostDimBoosts":
        this.effectsCached.ghostDimBoosts += ach.effectOrDefault(0);
        break;
      default:
        if (effectTarget) {
          console.warn("Unimplemented effectTarget for Achievements: " + effectTarget);
        }
      }
    }, this);
  }
};

EventHub.logic.on(GAME_EVENT.PERK_BOUGHT, () => {
  player.reality.achTimer = Math.clampMax(player.reality.achTimer, Achievements.period);
});
