<script>
import MemoryFragment from "./MemoryFragment"
export default {
	name: "MemoriesTab",
	components: {
		MemoryFragment
	},
	data() {
		return {
			infinityPower: new Decimal(0)
		};
	},
	computed: {
		/**
		 * @type {MemoryState[]}
		 */
		memoryFragments: () => Memories.all,
	},
	methods: {
		update: function() {
			this.infinityPower.copyFrom(Currency.infinityPower);
		}
	}
};
</script>

<template>
	<div class="memories-tab">
		<p>You have {{format(infinityPower, 2, 2)}} Infinity Power.</p>
		<p>Activating a Memory resets your Infinity Power to {{format(0)}}.</p>
		<div class="memories-row">
			<MemoryFragment
				v-for = "(memoryState, index) in memoryFragments"
				:key = "index"
				:memory-state-obj = "memoryState"
			/>
		</div>
	</div>
</template>