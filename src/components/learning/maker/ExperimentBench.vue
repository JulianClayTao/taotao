<template>
    <!-- 同一时间展示最近两次读数，调条件不会覆盖已做过的实验 -->
    <div class="bench" :class="kind">
        <div class="log" v-if="state.last" role="status">
            <span v-if="state.before"
                >上次 {{ state.before.setup }} <b>{{ state.before.label }}</b></span
            >
            <span
                >{{ state.show ? '本次' : '刚才' }} {{ state.last.setup }}
                <b>{{ state.last.label }}</b></span
            >
        </div>
        <div v-else class="key">{{ guide }}</div>

        <!-- 按当前主题挂载一个可交互场景 -->
        <div class="picture">
            <LightExperiment
                v-if="kind === 'mirror' || kind === 'filter'"
                :kind="kind"
                :data="data"
                :state="state"
            />
            <ForceExperiment
                v-else-if="['glide', 'swing', 'domino'].includes(kind)"
                :kind="kind"
                :data="data"
                :state="state"
                @act="emit('act', $event)"
            />
            <EarthExperiment
                v-else
                :kind="kind"
                :data="data"
                :state="state"
                @act="emit('act', $event)"
            />
        </div>

        <!-- 先选择条件，执行后才计入一次读数 -->
        <div class="knobs">
            <button
                v-for="item in choices"
                :key="item.id"
                :disabled="state.won || item.limit"
                :aria-pressed="item.active"
                :data-action="item.id"
                @click="emit('act', item.id)"
            >
                <i v-if="item.color" :style="{ background: item.color }" />{{ item.label }}
            </button>
            <button
                class="sunny"
                :disabled="state.won"
                data-action="run"
                @click="emit('act', 'run')"
                >{{ run }}</button
            >
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import EarthExperiment from './EarthExperiment.vue';
    import ForceExperiment from './ForceExperiment.vue';
    import LightExperiment from './LightExperiment.vue';

    import { colors, lightNames } from '@/config/lightLab';
    import {
        areas,
        stones,
        lengths,
        roadNames,
        windNames
    } from '@/utils/learning/maker/experiment';

    const props = defineProps({ kind: String, data: Object, state: Object });
    const { data, kind } = props;
    const run = {
        mirror: '送光',
        filter: '开灯',
        glide: '出发',
        swing: '放摆',
        domino: '推倒',
        dry: '晾一晾',
        layer: '对照',
        albedo: '照一照',
        runoff: '下雨',
        sieve: '筛一筛'
    }[kind];
    const guide = {
        mirror: '镜面转一格，光线转两倍角度',
        filter: '来光 · ' + lightNames[data.source] + '　点彩片放入或取出',
        glide: '冰面 → 木板 → 毛毡，模型阻力依次增加',
        swing: '完整往返亮一点 · 蓝摆来回四次就停',
        domino: '隔一个空位也能碰到，隔两个就够不着',
        dry: '起始 12 份水 · 每次晾的时间相同',
        layer: data.flipped ? '左图已翻面，找出原来的底层' : '看左图，先在右边铺最下面一层',
        albedo: '每屋收 4 份光 · 浅色返 3 份，深色返 1 份',
        runoff: '每格落 ' + data.rain + ' 份雨 · 每片草地最多留 2 份',
        sieve: '比孔小的通过 · 数字代表模型直径'
    }[kind];
    const emit = defineEmits(['act']);
    const choices = computed(() => {
        const [a, b] = props.state.values;
        let labels;
        switch (kind) {
            case 'mirror':
                return [
                    { id: -1, label: '↶ 左转', limit: a === -4 },
                    { id: 1, label: '右转 ↷', limit: a === 4 }
                ];
            case 'swing':
                return [
                    { id: -1, label: '缩短', limit: a === 0 },
                    { id: 1, label: '加长', limit: a === lengths.length - 1 }
                ];
            case 'sieve':
                return [
                    { id: -1, label: '小一档', limit: a === 1 },
                    { id: 1, label: '大一档', limit: a === 4 }
                ];
            case 'filter':
                return data.panes.map((id) => ({
                    id,
                    label: lightNames[id].replace('光', ''),
                    active: props.state.values.includes(id),
                    color: colors[id]
                }));
            case 'layer':
                labels = [...stones, '拿走'];
                break;
            case 'dry':
                labels = ['风 · ' + windNames[a], '水面 · ' + areas[b]];
                break;
            case 'glide':
                labels = ['速度 ' + a + '档', '换 ' + roadNames[(b + 1) % 3]];
                break;
            default:
                return [];
        }
        return labels.map((label, id) => ({ id, label }));
    });
</script>
<style lang="scss" scoped>
    .bench {
        --paper: #ffffffdb;
        --ink: #243e56;
        display: grid;
        width: 100%;
        height: 100%;
        min-height: 0;
        grid-template: auto minmax(0, 1fr) auto/minmax(0, 1fr);
        color: var(--ink);
        font-weight: 700;
        background: linear-gradient(#c7eaff, #fcf8de);
        &.mirror,
        &.filter {
            background:
                radial-gradient(#ffffff33 1px, transparent 1.4px) 0 0/31px 31px,
                linear-gradient(155deg, #132347, #393066);
            --paper: #101d40cc;
            color: #fff7da;
        }
        &.layer,
        &.sieve {
            background: linear-gradient(#ffedc9, #f8d9bd);
        }
        .key,
        .log[role='status'] {
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 7px 4px;
            text-align: center;
            background: var(--paper);
            font-size: clamp(12px, 3.1cqw, 16px);
            margin: 0;
            color: inherit;
            min-height: 0;
            line-height: 1.25;
            gap: 5px;
            span {
                flex: 1;
                min-width: 0;
                b {
                    color: inherit;
                    display: inline-block;
                }
                + span {
                    border-left: 1px solid #8998ae88;
                }
            }
        }
        .picture {
            position: relative;
            container-type: size;
            min-height: 0;
            display: grid;
            place-items: center;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            :deep(svg.scene) {
                height: 100%;
                width: 100%;
                font:
                    700 20px 'Microsoft YaHei',
                    sans-serif;
                text {
                    fill: currentColor;
                }
            }
        }
        .knobs {
            color: #243e56;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: clamp(4px, 1.2cqw, 10px);
            padding: 5px 3px 9px;
            button {
                font-size: clamp(12px, 3.6cqw, 17px);
                min-height: clamp(34px, 9cqh, 46px);
                padding: 6px clamp(6px, 1.6cqw, 14px);
                display: flex;
                align-items: center;
                gap: 3px;
                white-space: nowrap;
                &:is(:focus-visible, :hover):enabled {
                    outline: 2px solid #e39427;
                    outline-offset: 1px;
                }
                i {
                    width: 12px;
                    height: 12px;
                    border: 1px solid #172e5466;
                    border-radius: 50%;
                }
            }
        }
        @container (max-width:355px) or (max-height:240px) {
            .knobs {
                padding: 2px 1px 5px;
                gap: 4px;
                button {
                    font-size: 12px;
                    min-height: 31px;
                    padding: 4px 6px;
                }
            }
            .key,
            .log[role='status'] {
                font-size: 12px;
                padding: 4px 2px;
            }
        }
    }
</style>
