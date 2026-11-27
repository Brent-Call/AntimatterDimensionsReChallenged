/**
 * @typedef {Object} MemorySpec
 * @property {number} id Required internal ID.
 * @property {string} title The name of this Memory as displayed to the player.
 * @property {DecimalSource} cost The amount of Infinity Power required to unlock this Memory.
 * @property {string | function(): string} description The description of what this Memory does, as shown to the player in the UI
 * @property {DecimalSource | function(): DecimalSource} effect
 * @property {string} effectTarget Tells the game engine which game mechanic is impacted by this upgrade
 * @property {function(DecimalSource): string} [formatEffect] Defines if & how the effect is formatted in the UI
 */
/**
 * @type {MemorySpec[]}
 */
export const memories = [
	{
		id: 1,
		title: "Light",
		cost: 1000,
		description: function() { return `Set the base Infinity Power conversion rate to ${formatInt(2)}.`; },
		effect: 2,
		effectTarget: "baseInfPowConversionRate"
	},
	{
		id: 2,
		title: "Duplication",
		cost: 31623,
		description: function() { return `Gain ${formatX(2)} Infinities from all sources.`; },
		effect: 2,
		effectTarget: "infinityMultiplier"
	},
	{
		id: 3,
		title: "Pressure",
		cost: 1e7,
		description: "Gain a multiplier to Infinity Points based on the amount of purchased 1st Infinity Dimensions.",
		effect: () => Decimal.pow(2, InfinityDimension(1).purchases),
		effectTarget: "infinityPointMultiplier",
		formatEffect: value => `${formatX(value, 2, 2)}`
	},
	{
		id: 4,
		title: "Insight",
		cost: 1e11,
		description: function() { return `Set the base Infinity Power conversion rate to ${formatInt(3)}.`; },
		effect: 3,
		effectTarget: "baseInfPowConversionRate"
	}
];