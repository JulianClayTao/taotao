<template>
    <!-- 收起或放大时保留当前摆放和撤销栈 -->
    <div
        class="trial"
        :class="{ zoom, won: state.won, folded: compact && !zoom, compact }"
        @keydown.esc="zoom = false"
    >
        <button v-if="compact && !zoom" class="resume" @click="zoom = true">
            <TrialBadge :kind="kind" />
            <span
                >{{ state.won ? '查看成果' : '继续挑战' }}<small>{{ goal }}</small></span
            >
        </button>
        <template v-else>
            <div class="goal">
                <strong aria-live="polite"
                    ><svg
                        v-if="kind === 'bee' && !state.won"
                        viewBox="0 -4 100 100"
                        aria-hidden="true"
                    >
                        <FlowerFace :type="data[state.index]" /></svg
                    >{{ goal }}</strong
                >
                <button
                    v-if="lab"
                    class="mode"
                    :aria-pressed="!!state.free"
                    @click="trialAction.mode"
                    >{{ state.free ? '回闯关' : '自由实验' }}</button
                >
                <button class="resize" :aria-pressed="zoom" @click="zoom = !zoom">{{
                    zoom ? closeLabel : '放大'
                }}</button>
            </div>

            <div class="field" :class="kind">
                <component
                    :is="experiment"
                    v-if="lab"
                    :kind="kind"
                    :data="data"
                    :state="state"
                    @act="trialAction.act"
                />
                <GridTrial
                    v-else-if="board"
                    :kind="kind"
                    :data="data"
                    :state="state"
                    @act="trialAction.act"
                />
                <FieldTrial
                    v-else-if="outdoors"
                    :kind="kind"
                    :data="data"
                    :state="state"
                    @act="trialAction.act"
                />
                <MachineTrial
                    v-else
                    :kind="kind"
                    :data="data"
                    :state="state"
                    @act="trialAction.act"
                />
            </div>

            <div class="help">
                <small role="status">{{ feedback }}</small>
                <button v-if="!state.won" :disabled="!history.length" @click="trialAction.undo"
                    >撤回</button
                >
                <button v-else class="sunny" @click="emit('advance')">下一关</button>
                <button @click="trialAction.reset">{{ state.won ? '再玩' : '重来' }}</button>
            </div>
        </template>
    </div>
</template>
<script setup>
    import {
        ref,
        computed,
        onMounted,
        shallowRef,
        onBeforeUnmount,
        defineAsyncComponent
    } from 'vue';

    import GridTrial from './GridTrial.vue';
    import FieldTrial from './FieldTrial.vue';
    import FlowerFace from './FlowerFace.vue';
    import TrialBadge from './TrialBadge.vue';
    import MachineTrial from './MachineTrial.vue';

    import { trials } from '@/config/maker/tasks';
    import { labTasks } from '@/config/maker/labTasks';
    import { townTasks } from '@/config/maker/townTasks';
    import { expeditions } from '@/config/maker/expeditions';
    import { actTrial, trialGoal, startTrial, fewestPours } from '@/utils/learning/maker/trial';

    const props = defineProps({ project: { type: Object, required: true } });
    const ExperimentBench = defineAsyncComponent(() => import('./ExperimentBench.vue'));
    const MissionDeck = defineAsyncComponent(() => import('./MissionDeck.vue'));
    const { group, trial } = props.project;
    const kind = group.id;
    const data = trials[kind][trial];
    const lab = !!labTasks[kind];
    const experiment = expeditions[kind] ? MissionDeck : ExperimentBench;
    const board = ['leaf', 'pack', 'route', 'pipe'].includes(kind);
    const outdoors = ['bee', 'wind', 'moon'].includes(kind);
    const landscape = window.matchMedia(
        expeditions[kind] ? '(max-height: 560px)' : '(max-height: 445px)'
    );
    const pocket = window.matchMedia(
        expeditions[kind]
            ? '(min-height: 446px) and (max-width: 720px) and (max-height: 825px)'
            : '(min-height: 446px) and (max-width: 720px) and (max-height: 700px)'
    );
    const compact = ref(landscape.matches || pocket.matches);
    const zoom = ref(compact.value);
    const history = shallowRef([]);
    const message = ref('');
    let savedChallenge;
    const state = shallowRef(startTrial(kind, trial));
    const emit = defineEmits(['star', 'stop', 'advance']);
    const closeLabel = computed(() => (state.value.won ? '回课堂' : '收起'));
    const sketch = computed(() => {
        if (townTasks[kind])
            return { data, values: state.value.values.slice(), free: state.value.free };
        if (!['cube', 'brace', 'mason'].includes(kind)) return null;
        return {
            values: state.value.values.slice(),
            blocked: data.blocked,
            cols: data.cols,
            rows: data.rows
        };
    });
    const goal = computed(() => trialGoal(kind, trial, state.value));
    const feedback = computed(() => {
        if (state.value.won) {
            if (kind === 'jug' || kind === 'rain') {
                const count = state.value.pours;
                const best = fewestPours(data);
                if (count > best) return '用了 ' + count + ' 步，试试 ' + best + ' 步能做到吗？';
                return count + ' 步刚刚好！' + group.demo;
            }
            return group.demo;
        }
        if (message.value) return message.value;
        if (state.value.blueprint) return '把设备交给伙伴，看线索来复原。想改题就点“换人出题”。';
        if (state.value.puzzle)
            return state.value.peek
                ? '记住图案的顺序，再盖住试试。'
                : '照记忆复原，忘了可以再看一眼。';
        if (state.value.free && ['tiles', 'fax', 'blocks', 'press', 'rosette'].includes(kind))
            return '随心试一试。回闯关可以继续刚才的题。';
        if (state.value.free) return '调整条件，按黄色按钮做实验。比一比前后两次的读数。';
        if (kind === 'bee' && state.value.from >= 0)
            return '小蜜蜂带上花粉了，找一朵花瓣一样的花。';
        if (kind === 'pack') {
            const pieces = data[2].filter((_, i) => !state.value.blocks.includes(i));
            return '还有 ' + pieces.join('、') + ' 格的纸块。点空位放下，点旧块取走。';
        }
        if ((kind === 'rain' || kind === 'jug') && state.value.pours > 0)
            return (
                '用了 ' +
                state.value.pours +
                ' 步。' +
                (state.value.value > data[1] ? '超过红线了，舀出一些吧。' : '离红线还差几格？')
            );
        return group.tip;
    });
    const reading = computed(() => {
        const { last, show } = state.value;
        const readout = lab && show ? last.setup + '，' + last.label + '。' : '';
        return goal.value + '。' + readout + feedback.value;
    });

    onMounted(() => {
        landscape.addEventListener('change', trialAction.fit);
        pocket.addEventListener('change', trialAction.fit);
    });
    onBeforeUnmount(() => {
        landscape.removeEventListener('change', trialAction.fit);
        pocket.removeEventListener('change', trialAction.fit);
    });

    const trialAction = {
        fit() {
            compact.value = landscape.matches || pocket.matches;
            zoom.value = compact.value;
        },

        mode() {
            emit('stop');
            if (state.value.free) {
                state.value = savedChallenge.state;
                history.value = savedChallenge.history;
                message.value = savedChallenge.message;
                savedChallenge = null;
                return;
            }
            savedChallenge = { state: state.value, history: history.value, message: message.value };
            const fresh = startTrial(kind, trial);
            fresh.free = true;
            fresh.values = state.value.values.slice();
            // 吊钩里的箱子已经从站台移走，切换模式也要跟随搬运状态。
            if (kind === 'crane') {
                fresh.hand = state.value.hand;
                fresh.from = state.value.from;
                fresh.moves = state.value.moves;
            }
            if (kind === 'press') fresh.active = state.value.active;
            state.value = fresh;
            history.value = [];
            if (['blocks', 'fax'].includes(kind)) {
                message.value = '做好作品点“我出题”，让伙伴只看线索来复原。';
                return;
            }
            message.value = ['stars', 'beacon'].includes(kind)
                ? '自己排好图案，点“我出题”，请家人记住并复原。'
                : '自由试试看，改变一个条件，再比两次结果。';
        },

        act(value) {
            if (state.value.won) return;
            emit('stop');
            const result = actTrial(kind, trial, state.value, value);
            const previous = message.value;
            message.value = result.message || '';
            if (result.state === state.value) return;
            history.value = [
                ...history.value.slice(-39),
                { state: state.value, message: previous }
            ];
            state.value = result.state;
            if (state.value.won) emit('star');
        },

        undo() {
            emit('stop');
            const previous = history.value.at(-1);
            state.value = previous.state;
            history.value = history.value.slice(0, -1);
            message.value = previous.message;
        },

        reset() {
            emit('stop');
            const fresh = startTrial(kind, trial);
            if (state.value.free) fresh.free = true;
            state.value = fresh;
            history.value = [];
            message.value = '';
        }
    };
    defineExpose({ reading, sketch });
</script>
<style scoped lang="scss">
    .trial {
        container-type: size;
        height: 100%;
        min-height: 0;
        min-width: 0;
        display: grid;
        grid-template: minmax(0, auto) minmax(0, 1fr) auto / minmax(0, 1fr);
        overflow: hidden;
        border-radius: 15px;
        background: linear-gradient(#eafaff, var(--tint));
        &.zoom {
            position: absolute;
            inset: 0;
            height: auto;
            z-index: 8;
            border: 4px solid white;
            box-shadow: 0 8px 24px #324f5936;
        }
        button.resume {
            grid-row: 1/-1;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100%;
            width: 100%;
            gap: 6px;
            background: var(--tint);
            color: var(--accent);
            padding: 4px 8px;
            font-size: 15px;
            line-height: 1.2;
            svg {
                width: 55px;
                max-height: 100%;
            }
            small {
                display: block;
                font-size: 12px;
                text-wrap: balance;
                margin-top: 3px;
            }
            @media (max-height: 445px) {
                flex-direction: column;
                svg {
                    height: 40%;
                    width: 75%;
                }
            }
        }
        .goal,
        .help {
            display: flex;
            gap: 8px;
            align-items: center;
            justify-content: space-between;
            padding: 9px 12px;
            button {
                font-size: 14px;
                padding: 5px 10px;
                min-height: 35px;
                flex-shrink: 0;
            }
        }
        .goal {
            background: var(--accent);
            color: white;
            strong {
                display: flex;
                gap: 6px;
                align-items: center;
                font-size: clamp(15px, 3.7cqw, 23px);
                svg {
                    width: clamp(27px, 7cqw, 37px);
                    flex-shrink: 0;
                }
            }
            button.mode {
                margin-left: auto;
                color: #47340c;
                border: 1px solid #f9d871;
                background: #ffea9d;
                box-shadow: none;
            }
            button.resize {
                background: #ffffff25;
                color: white;
                border: 1px solid #ffffff90;
                box-shadow: none;
            }
        }
        .help {
            background: #fffdf5;
            border: 2px solid var(--tint);
            border-radius: 0 0 14px 14px;
            small[role='status'] {
                margin-top: 0;
                min-height: 0;
                color: #2f5150;
                font-size: clamp(13px, 2.8cqw, 17px);
                margin-right: auto;
                font-weight: 700;
                line-height: 1.45;
            }
        }
        .field {
            position: relative;
            min-height: 0;
            container-type: size;
            display: grid;
            place-items: center;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            overflow: hidden;
            background: radial-gradient(#fff9 1.6px, transparent 2px) 0 0/22px 22px;
            &.mirror,
            &.filter {
                background: #18274a;
            }
            &.moon {
                background: linear-gradient(155deg, #122748, #324780 80%, #785c91);
            }
            &.bee,
            &.wind,
            &.rain {
                background: linear-gradient(#a7e4f7, #edfff4 82%);
            }
            &.gear {
                background:
                    radial-gradient(#ffffff25 1.6px, transparent 2px) 0 0/24px 24px,
                    #294763;
            }
            &.pack {
                background: #fce6cd;
            }
        }
        &.won {
            .goal {
                background: #147050;
            }
            .field :deep(button.spot:disabled) {
                opacity: 1;
                cursor: default;
            }
        }
        @media (max-height: 560px) {
            &.zoom.compact {
                position: fixed;
                inset: 5px;
                z-index: 20;
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            &.won .goal strong {
                animation: spark 0.46s ease-out;
                transform-origin: left;
            }
        }
        @container (max-height:195px) {
            .help small {
                max-height: 34px;
                overflow-y: auto;
            }
        }
        @container (max-height:360px) or (max-width:400px) {
            .goal,
            .help {
                padding: 4px 7px;
                gap: 5px;
                button {
                    padding: 4px 7px;
                    min-height: 31px;
                    font-size: 12px;
                }
                strong {
                    font-size: 14px;
                }
                small[role='status'] {
                    font-size: 12px;
                    line-height: 1.35;
                }
            }
        }
    }
    @keyframes spark {
        50% {
            transform: scale(1.08);
            color: #ffef93;
        }
    }
</style>
