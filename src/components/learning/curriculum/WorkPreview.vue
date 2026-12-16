<template>
    <!-- 作品展和亲子分享会共用画稿比例、色表与乐谱 -->
    <div
        v-if="record.garden || record.lines?.length || record.draft || record.tune"
        class="preview"
    >
        <svg
            v-if="record.lines?.length"
            :viewBox="'0 0 600 ' + (record.height || 320)"
            aria-label="画稿"
        >
            <path
                v-for="(line, i) in record.lines"
                :key="i"
                fill="none"
                :stroke="inks[line.color]"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="6"
                :d="line.d"
            />
        </svg>
        <div v-if="record.garden" class="gardens" aria-label="花园的两版设计">
            <GardenGrid
                v-for="(plan, i) in record.garden.plans"
                :key="i"
                :code="plan"
                :width="record.garden.width"
                :height="record.garden.height"
            />
        </div>
        <CraftPreview v-if="record.draft" v-bind="record.draft" />
        <div v-if="record.tune" class="tune"
            ><span
                v-for="(n, i) in record.tune"
                :key="i"
                :class="{ lit: i === beat }"
                :style="{ '--n': Number(n) }"
                >{{ tones[n] }}</span
            ></div
        >
    </div>
</template>

<script setup>
    import GardenGrid from './GardenGrid.vue';
    import CraftPreview from './CraftPreview.vue';

    import { inks, tones } from '@/config/curriculum/studio';

    defineProps({ record: { type: Object, required: true }, beat: Number });
</script>

<style scoped lang="scss">
    .preview {
        display: grid;
        gap: 5px;
        grid-template-columns: minmax(0, 1fr);
        svg {
            width: 100%;
            height: var(--preview-height, 118px);
            background: #fffdf7;
            border-radius: 10px;
        }
        .gardens {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            grid-template-rows: minmax(0, 1fr);
            gap: 10px;
            height: 108px;
        }
        .tune {
            display: flex;
            align-items: end;
            gap: 3px;
            height: 85px;
            span {
                flex: 1;
                height: calc(24px + var(--n) * 8px);
                background: #b1e4e1;
                border-radius: 6px 6px 0 0;
                text-align: center;
                padding-top: 4px;
                &.lit {
                    background: #f9bd42;
                    color: #583607;
                    transform: translateY(-4px);
                }
            }
        }
    }
</style>
