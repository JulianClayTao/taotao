<template>
    <!-- 每个游戏按各自的操作顺序排布战场与控制台 -->
    <section
        class="arcade-match"
        :class="[
            'layout-' + game.id,
            { daylight: game.id === 'werewolf' && snapshot && !snapshot.night }
        ]"
        :style="{
            '--game-ink': game.accent,
            '--scene-art': 'url(' + (game.backdrop || game.art) + ')'
        }"
    >
        <header class="match-banner">
            <div class="banner-art" aria-hidden="true"></div>
            <div class="banner-title"
                ><small>{{ game.en }}</small
                ><h1>{{ game.name }}</h1
                ><p>{{ game.edition }}</p></div
            >
            <div class="menu"
                ><OpponentLevel v-model="state.difficulty" /><button
                    @click="state.rules = !state.rules"
                    :aria-expanded="state.rules"
                    >玩法</button
                ><button @click="matchAction.restart">{{
                    game.id === 'kingdoms' ? '点将开局' : '重新开局'
                }}</button></div
            >
        </header>

        <!-- 棋盘与最近一次行动的视觉反馈 -->
        <section class="arena" :aria-label="game.name + '对局'">
            <div class="arena-bar"
                ><span>{{ snapshot?.edition || game.edition }}</span
                ><b>{{ roundText }}</b></div
            >
            <GameTable
                :game="game"
                :snapshot="snapshot"
                :targets="targets"
                :selected="state.source"
                :playable="hand"
                :cue="tableCue"
                @ready="state.sceneReady = true"
                @card="inputAction.handCard"
                @pick="inputAction.pick"
                @seats="(points) => (seatPoints = points)"
            />
            <KingdomEffects
                v-if="game.id === 'kingdoms' && snapshot"
                :snapshot="snapshot"
                :seats="seatPoints"
                :rendered="state.sceneReady"
                @cue="(value) => (tableCue = value)"
            />
            <div v-if="snapshot?.event" :key="snapshot.event.serial" class="event-caption">{{
                snapshot.event.text
            }}</div>
            <div v-if="result" class="result-box" role="status"
                ><small>终局</small><strong>{{ result }}</strong
                ><button @click="matchAction.start">再来一局</button></div
            >
        </section>

        <!-- 当前身份、轮次和私有提示 -->
        <aside class="situation"
            ><small>{{ social ? '席位情报' : '对局状态' }}</small
            ><h2 aria-live="polite">{{ state.error || snapshot?.status || '正在开局…' }}</h2
            ><b>{{ snapshot?.info }}</b
            ><p v-if="snapshot?.skillText">{{ snapshot.skillText }}</p
            ><p>{{ snapshot?.detail }}</p>
            <p v-if="snapshot?.revealed?.length"
                >五谷明牌 · {{ snapshot.revealed.join('　') }}</p
            ></aside
        >

        <!-- 手牌、议事选项或棋盘命令 -->
        <section class="commands">
            <div class="panel-head"
                ><h3>{{ game.command }}</h3
                ><button
                    v-if="state.source !== null || state.focus !== null"
                    @click="inputAction.clear"
                    >取消选择</button
                ></div
            >
            <p v-if="state.error"><button @click="matchAction.start">重试</button></p>
            <p v-else-if="!snapshot || busy || snapshot.turn !== 0 || result">{{ waitingText }}</p>
            <template v-else>
                <div v-if="hand.length" class="hand"
                    ><button
                        v-for="card in hand"
                        :key="card"
                        :class="{ current: card === state.source }"
                        @click="inputAction.source(card)"
                        >{{ card }}</button
                    ></div
                >
                <p v-if="hint">{{ hint }}</p>
                <div v-if="buttons.length" class="action-list"
                    ><button
                        v-for="a in buttons"
                        :key="a.index"
                        @click="matchAction.send(a.index)"
                        >{{ a.label }}</button
                    ></div
                >
                <details v-if="!social && options.length" class="keyboard"
                    ><summary>键盘选点</summary
                    ><label
                        >合法行动<select v-model.number="state.option"
                            ><option v-for="a in options" :key="a.index" :value="a.index">{{
                                a.label
                            }}</option></select
                        ></label
                    ><button @click="matchAction.send(state.option)">执行</button></details
                >
            </template>
        </section>

        <!-- 棋谱或发言时间线 -->
        <aside class="chronicle"
            ><h3>{{ game.log }}</h3
            ><ol v-if="snapshot?.history.length"
                ><li v-for="(entry, i) in snapshot.history.slice(0, 12)" :key="i">{{
                    entry
                }}</li></ol
            ><p v-else>等待首手</p></aside
        >
        <dialog ref="dialog" @close="state.rules = false"
            ><h2>{{ game.name }} · {{ snapshot?.edition || game.edition }}</h2
            ><p>{{ game.rules }}</p
            ><template v-if="game.id === 'kingdoms'">
                <details
                    ><summary>标准二十五将</summary>
                    <div v-for="[name, skills] in generals" :key="name">
                        <h3>{{ name }}</h3>
                        <p v-for="skill in skills.split(' ')" :key="skill"
                            >{{ skill }} · {{ skillRules[skill] }}</p
                        >
                    </div>
                </details>
                <details
                    ><summary>本局锦囊与特殊牌</summary
                    ><p v-for="[name, rule] in cardRules" :key="name"
                        ><b>{{ name }}</b
                        >　{{ rule }}</p
                    ></details
                > </template
            ><button @click="state.rules = false">回到对局</button></dialog
        >
        <dialog ref="restartDialog"
            ><h2>重新开局？</h2><p>当前对局将结束。</p
            ><label v-if="game.id === 'kingdoms'" class="general-picker"
                >规则版本
                <select v-model="state.mode"
                    ><option value="classic">经典版 · 108 张</option
                    ><option value="army">军争版 · 160 张</option></select
                > </label
            ><label v-if="game.id === 'kingdoms'" class="general-picker"
                >你的武将
                <select v-model="state.hero"
                    ><option value="">随机点将</option
                    ><option v-for="[name, skill] in generals" :key="name" :value="name"
                        >{{ name }} · {{ skill }}</option
                    ></select
                > </label
            ><button @click="restartDialog.close()">继续对局</button
            ><button @click="matchAction.start">重新开局</button></dialog
        >
    </section>
</template>

<script setup>
    import { ref, watch, computed, reactive, onMounted, shallowRef, onBeforeUnmount } from 'vue';

    import GameTable from './GameTable.vue';
    import OpponentLevel from './OpponentLevel.vue';
    import KingdomEffects from './KingdomEffects.vue';

    import { armyDeck, generals } from '@/config/kingdomsArmy';
    import { skillRules, newCardRules, getCueDuration } from '@/config/kingdomsDeck';
    import ArcadeWorker from '@/workers/arcadeWorker?worker';

    const props = defineProps({ game: { type: Object, required: true } });
    const state = reactive({
        source: null,
        focus: null,
        option: 0,
        hero: '',
        mode: 'army',
        difficulty: 'medium',
        sceneReady: false,
        rules: false,
        error: ''
    });
    const snapshot = shallowRef(null),
        seatPoints = shallowRef([]),
        tableCue = shallowRef(null),
        options = shallowRef([]),
        busy = ref(true),
        dialog = ref(null),
        restartDialog = ref(null);
    let worker,
        timer,
        revision = 0;
    const social = computed(() => ['kingdoms', 'werewolf'].includes(props.game.id));
    const cardRules = computed(() => {
        const names = new Set(armyDeck(snapshot.value?.mode).map((card) => card.name));
        return Object.entries(newCardRules).filter(([name]) => names.has(name));
    });
    const result = computed(() => snapshot.value?.result);
    const roundText = computed(() => {
        if (!snapshot.value) return '准备棋台';
        const id = props.game.id;
        let unit = '手';
        if (['kingdoms', 'xiangqi', 'chess'].includes(id)) unit = '回合';
        if (id === 'werewolf') unit = snapshot.value.night ? '夜' : '天';
        return '第 ' + snapshot.value.round + ' ' + unit;
    });
    const waitingText = computed(() => {
        if (result.value) return '本局已结束';
        return busy.value ? '正在行动…' : '等待电脑行动…';
    });
    const hand = computed(() => [
        ...new Set(options.value.map((a) => a.source).filter((s) => typeof s === 'string'))
    ]);
    const candidates = computed(() =>
        options.value.filter((a) => state.source === null || a.source === state.source)
    );
    const targets = computed(() => {
        if (state.source !== null || social.value)
            return candidates.value.map((a) => a.target).filter(Number.isInteger);
        return [];
    });
    const buttons = computed(() => {
        if (state.focus !== null) return candidates.value.filter((a) => a.target === state.focus);
        if (social.value) {
            if (hand.value.length && state.source === null)
                return options.value.filter((a) => a.source === undefined);
            return candidates.value;
        }
        return options.value.filter((a) => a.target === undefined);
    });
    const hint = computed(() => {
        if (props.game.id === 'kingdoms') {
            if (snapshot.value?.phase && snapshot.value.phase !== '出牌')
                return snapshot.value.phase;
            return hand.value.length && state.source === null ? '选择手牌后指定行动。' : '';
        }
        if (props.game.id === 'werewolf') return '点击议席筛选对象，或直接选择行动。';
        if (state.focus !== null) return '选择本次行动。';
        if (state.source !== null) return '点亮环中的落点。';
        return (
            {
                go: '点击交点落子，双停后可标记死活。',
                gomoku: '点击空交点落黑子。',
                junqi: '点暗棋翻开，或选明棋移动。'
            }[props.game.id] || '点击己方棋子查看合法落点。'
        );
    });
    watch(
        () => state.rules,
        (value) => {
            if (value && !dialog.value?.open) dialog.value?.showModal();
            else if (!value) dialog.value?.close();
        }
    );
    onMounted(() => matchAction.start());
    onBeforeUnmount(() => {
        clearTimeout(timer);
        worker?.terminate();
    });
    const matchAction = {
        restart() {
            if (props.game.id === 'kingdoms' || (snapshot.value && !result.value))
                restartDialog.value.showModal();
            else matchAction.start();
        },

        start() {
            clearTimeout(timer);
            worker?.terminate();
            restartDialog.value?.close();
            worker = new ArcadeWorker();
            busy.value = true;
            snapshot.value = null;
            tableCue.value = null;
            options.value = [];
            state.error = '';
            revision = 0;
            inputAction.clear();
            worker.onerror = (e) => {
                state.error = e.message || '游戏启动失败';
                busy.value = false;
            };
            worker.onmessage = ({ data }) => {
                if (data.error) {
                    state.error = data.error;
                    busy.value = false;
                    return;
                }
                revision = data.revision;
                snapshot.value = data.snapshot;
                options.value = data.options;
                inputAction.clear();
                state.option = 0;
                busy.value = false;
                if (!data.snapshot.result && data.snapshot.turn !== 0)
                    timer = setTimeout(
                        () =>
                            worker.postMessage({ type: 'bot', revision, level: state.difficulty }),
                        Math.max(
                            social.value ? 550 : 390,
                            data.snapshot.cues?.reduce(
                                (ms, cue) => ms + getCueDuration(cue.kind),
                                0
                            ) ?? 0
                        )
                    );
            };
            worker.postMessage({
                type: 'start',
                id: props.game.id,
                hero: state.hero,
                mode: state.mode
            });
        },

        send(index) {
            if (busy.value || !options.value[index] || snapshot.value.turn !== 0) return;
            busy.value = true;
            worker.postMessage({ type: 'human', revision, index });
        }
    };
    const inputAction = {
        clear() {
            state.source = null;
            state.focus = null;
        },

        handCard(value) {
            if (busy.value || snapshot.value?.turn !== 0 || result.value) return;
            if (
                state.source === value &&
                candidates.value.length === 1 &&
                candidates.value[0].target === undefined
            ) {
                matchAction.send(candidates.value[0].index);
                return;
            }
            inputAction.source(value);
        },

        source(value) {
            state.source = state.source === value ? null : value;
            state.focus = null;
        },

        pick(i) {
            if (busy.value || !snapshot.value || snapshot.value.turn !== 0 || result.value) return;
            if (props.game.id === 'kingdoms' && hand.value.length && state.source === null) return;
            const matches = candidates.value.filter(
                (a) =>
                    a.target === i &&
                    (social.value || a.source === undefined || a.source === state.source)
            );
            if (matches.length === 1) {
                matchAction.send(matches[0].index);
                return;
            }
            if (matches.length) {
                state.focus = i;
                return;
            }
            if (options.value.some((a) => a.source === i)) {
                inputAction.source(i);
                return;
            }
            inputAction.clear();
        }
    };
</script>

<style scoped lang="scss" src="./matchLayout.scss"></style>
