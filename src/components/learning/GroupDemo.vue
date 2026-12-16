<template>
    <!-- 孩子可以逐盘摆、逐轮分，也可以直接看完整示范 -->
    <div class="demo">
        <div class="arrange">
            <FruitGroups
                :groups="item.groups"
                :size="item.size"
                :unit="item.unit"
                :divide="item.divide"
                :amount="amount"
                :class="{ movable: !solved && amount < end && item.divide }"
                :order="order"
                :interactive="!solved && amount < end"
                @place="arrangeAction.move"
            />
        </div>
        <div class="tools">
            <button v-if="!solved && end > start" @click="arrangeAction.move()">
                {{ label }}
            </button>
            <strong>{{ caption }}</strong>
        </div>
    </div>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import FruitGroups from './FruitGroups.vue';

    import { chant } from '@/utils/learning/factorPlan';

    const props = defineProps({
        item: { type: Object, required: true },
        start: { type: Number, required: true },
        end: { type: Number, required: true },
        solved: Boolean
    });
    const position = ref(props.start);
    const order = ref(Array.from({ length: props.item.groups }, (_, i) => i + 1));
    const emit = defineEmits(['read']);
    const amount = computed(() => (props.solved ? props.end : position.value));
    const measure = computed(() => (props.item.unit > 1 ? '包' : '个'));
    const label = computed(() => {
        if (amount.value === props.end) return props.item.divide ? '重新分' : '重新摆';
        return props.item.divide ? '分一轮' : '摆一盘';
    });
    const caption = computed(() => {
        const { divide, size, groups, unit } = props.item;
        if (size === 0) return '每盘都是空的';
        if (!props.solved && !amount.value && unit === 1 && !divide)
            return '每盘 ' + size + ' 个，点盘子摆一摆';
        if (props.solved && unit === 1 && props.end === (divide ? size : groups))
            return chant(size, groups);
        if (unit > 1 && !amount.value) {
            const packs = divide ? '共 ' + size * groups : '每盘 ' + size;
            return '每包 ' + unit + ' 个，' + packs + ' 包';
        }
        if (divide) {
            const left = (size - amount.value) * groups;
            return (
                '每盘 ' +
                amount.value +
                ' ' +
                measure.value +
                '，还剩 ' +
                left +
                ' ' +
                measure.value
            );
        }
        return '摆了 ' + amount.value + ' 盘，共 ' + amount.value * size + ' ' + measure.value;
    });

    watch([() => props.start, () => props.solved], () => {
        position.value = props.start;
    });

    const arrangeAction = {
        move(n) {
            if (position.value === props.end) position.value = props.start;
            else {
                if (n && !props.item.divide) {
                    // 把选中的盘子放到本轮队首，分步演示和回看也沿用孩子的摆放顺序。
                    const selected = order.value.indexOf(n);
                    if (selected < position.value) return;
                    order.value.splice(selected, 1);
                    order.value.splice(position.value, 0, n);
                }
                position.value++;
            }
            emit('read', caption.value);
        }
    };
</script>
<style scoped lang="scss">
    .demo {
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto;
        gap: 2cqh;
        justify-items: center;
        width: min(94cqw, 156cqh);
        height: 61cqh;
        .arrange {
            .movable {
                --empty: '+';
            }
            width: 100%;
            min-height: 0;
            display: grid;
            justify-items: center;
            grid-template-rows: minmax(0, 1fr);
        }
        .tools {
            display: flex;
            align-items: center;
            gap: 1.8cqw;
            background: #fffbea;
            border-radius: 22px;
            padding: 3px 10px;
            font-size: clamp(13px, min(4.5cqw, 5cqh), 23px);
            strong {
                white-space: nowrap;
            }
            button {
                white-space: nowrap;
                min-height: clamp(26px, 8cqh, 44px);
                padding: 2px 9px;
                font-size: inherit;
                background: var(--accent);
                color: white;
            }
        }
    }
</style>
