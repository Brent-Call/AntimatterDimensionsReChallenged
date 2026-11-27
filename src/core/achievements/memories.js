import { BitPurchasableMechanicState } from "../game-mechanics";
import { DC } from "../constants";

class MemoryState extends BitPurchasableMechanicState {
	get bits() {
		return player.memoryBits[0];
	}
	set bits(value) {
		player.memoryBits[0] = value;
	}
	get bitIndex() {
		return this.id;
	}
	get currency() {
		return Currency.infinityPower;
	}
	get title() {
		return this.config.title;
	}

	onPurchased() {
		Currency.infinityPower.reset();
		console.log("Purchased the Memory named " + this.title + "!");
	}
}

/**
 * @param {number} id
 * @returns {MemoryState}
 */
export const Memory = MemoryState.createAccessor(GameDatabase.achievements.memories);

export const Memories = {
	/**
	 * @type {MemoryState[]}
	 */
	all: Memory.index.compact(),

	/**
	 * @returns {number}
	 */
	getBaseInfPowConversionRate: function() {
		if (this.effectsCached) {
			return this.effectsCached.baseInfPowConversionRate;
		}
		//Else:
		return 0;
	},
	/**
	 * @returns {Decimal}
	 */
	getInfinityMultiplier: function() {
		if (this.effectsCached) {
			return this.effectsCached.infinityMultiplier;
		}
		//Else:
		return DC.D1;
	},
	/**
	 * @returns {Decimal}
	 */
	getInfinityPointMultiplier: function() {
		if (this.effectsCached) {
			return this.effectsCached.infinityPointMultiplier;
		}
		//Else:
		return DC.D1;
	},

	//Call this once per tick.
	cacheEffects: function () {
		this.effectsCached = {
			baseInfPowConversionRate: 0,
			infinityMultiplier: DC.D1,
			infinityPointMultiplier: DC.D1,
		}
		this.all.forEach(memory => {
			/**
			 * effectTarget specifies which game system is affected by this item.
			 * @type {string | undefined}
			 */
			const effectTarget = memory.config.effectTarget;
			switch (effectTarget) {
			case "infinityMultiplier":
			case "infinityPointMultiplier":
				this.effectsCached[effectTarget] = this.effectsCached[effectTarget].timesEffectOf(memory);
				break;
			case "baseInfPowConversionRate":
				this.effectsCached[effectTarget] = Math.max(this.effectsCached[effectTarget], memory.effectOrDefault(0));
				break;
			default:
				if (effectTarget) {
					console.warn("Unimplemented effectTarget for Memories: " + effectTarget);
				}
			}
		}, this);
	}
};