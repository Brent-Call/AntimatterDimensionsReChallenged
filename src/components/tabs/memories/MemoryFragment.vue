<script>
import CostDisplay from "@/components/CostDisplay";
import DescriptionDisplay from "@/components/DescriptionDisplay";
import EffectDisplay from "@/components/EffectDisplay";

export default {
	name: "MemoryFragment",
	components: {
		DescriptionDisplay,
		EffectDisplay,
		CostDisplay
	},
	props: {
		memoryStateObj: {
			type: Object,
			required: true
		}
	},
	data() {
		return {
			affordable: false,
			isBought: false
		};
	},
	computed: {
		title: function() { return this.memoryStateObj.title },
		config: function() { return this.memoryStateObj.config },
		classObj: function() {
			var retVal = "memory-fragment";
			if (this.isBought) {
				retVal += " remembered";
			} else {
				retVal += " forgotten";
				if (this.affordable) {
					retVal += " affordable"
				}
			}
			return retVal;
		}
	},
	methods: {
		update: function() {
			this.affordable = this.memoryStateObj.isAffordable;
			this.isBought = this.memoryStateObj.isBought;
		}
	}
};
</script>
<template>
	<div :class="classObj" @click="memoryStateObj.purchase()">
		<div class="memory-fragment-title">{{title}}</div>
		<DescriptionDisplay
			:config = "config"
		/>
		<EffectDisplay
			:config = "config"
		/>
		<CostDisplay
			v-if = "!isBought"
			:br = true
			name = "Infinity Power"
			:config = "config"
		/>
	</div>
</template>