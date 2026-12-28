<template>
    <main class="mahjong" aria-label="单机麻将">
        <MatchHeader title="麻将牌室" scene="竹影茶舍" :cover="teaCover">
            <OpponentLevel v-model="state.difficulty" />
        </MatchHeader>

        <!-- 局规、玩家状态与逐步结算 -->
        <aside class="desk">
            <!-- 回合操作紧邻牌桌；键盘和无 WebGL 设备可按手牌位置选牌 -->
            <section
                v-if="round && round.phase !== 'end'"
                class="turn-controls"
                aria-label="回合操作"
            >
                <p role="status">{{ prompt }}</p>
                <OpeningChoice
                    v-if="opening && !state.auto"
                    :game="round"
                    @exchange="gameAction.opening"
                    @missing="gameAction.opening"
                />
                <div v-if="myTurn && !forced && !state.auto" class="discard-choice">
                    <select
                        v-model="state.selected"
                        aria-label="选择手牌"
                        @change="state.hint = ''"
                    >
                        <option :value="null">选择手牌</option>
                        <option
                            v-for="(tile, i) in round.players[0].hand"
                            :key="i"
                            :value="i"
                            :disabled="!allowed.includes(tile)"
                        >
                            {{ i + 1 }} · {{ tileName(tile)
                            }}{{ i === recommendedIndex ? ' · 推荐' : '' }}
                        </option>
                    </select>
                    <el-button
                        type="primary"
                        :disabled="state.selected === null"
                        @click="gameAction.play"
                        >出牌</el-button
                    >
                </div>
                <template v-if="!state.auto && !forced && (myTurn || actions.length)">
                    <div class="assist">
                        <el-button @click="gameAction.hint">提示</el-button>
                        <el-button @click="gameAction.once">代打一步</el-button>
                    </div>
                    <p v-if="state.hint" class="hint" role="status">{{ state.hint }}</p>
                    <p v-else-if="myTurn" class="hint"
                        >点手牌选中，再点一次打出；也可用下拉框选牌。</p
                    >
                </template>
            </section>

            <div class="setup">
                <h2>牌桌设置</h2>
                <label
                    >地方玩法<select v-model="state.mode" aria-label="地方玩法" :disabled="!!round"
                        ><option v-for="(rule, key) in RULES" :key="key" :value="key"
                            >{{ rule.name
                            }}{{
                                !round && tables[key] && tables[key].phase !== 'end'
                                    ? ' · 可继续'
                                    : ''
                            }}</option
                        ></select
                    ></label
                >
                <label
                    v-if="RULES[state.mode].chicken && (round || !saved || saved.phase === 'end')"
                    ><input
                        type="checkbox"
                        v-model="state.black"
                        :disabled="!!round && round.phase !== 'end'"
                    />
                    乌骨鸡（八筒）</label
                >
                <el-button v-if="!round" type="primary" @click="gameAction.enter">{{
                    entryLabel
                }}</el-button>
                <el-button v-else @click="gameAction.lobby">{{
                    round.phase === 'end' ? '返回选桌' : '暂停并返回选桌'
                }}</el-button>
                <el-popconfirm
                    v-if="!round && saved"
                    title="重新开桌会清除这桌的牌局和积分，确定吗？"
                    confirm-button-text="重新开桌"
                    cancel-button-text="保留"
                    @confirm="gameAction.start(true)"
                >
                    <template #reference><el-button>重新开桌</el-button></template>
                </el-popconfirm>
                <p v-if="state.storageFailed" role="status"
                    >浏览器存储不可用，本次打开期间仍可暂停和继续。</p
                >
            </div>

            <RoundResult
                v-if="round?.result"
                :result="round.result"
                :scores="round.scores"
                @next="gameAction.start()"
            />
            <div v-else class="seats">
                <h2>本桌积分</h2>
                <div v-for="(name, i) in SEATS" :key="name" :class="{ current: round?.actor === i }"
                    ><span
                        >{{ name }} <small>{{ i === 0 ? '玩家' : '电脑' }}</small></span
                    ><b>{{ (round ?? saved)?.scores[i] ?? 0 }}</b></div
                >
            </div>

            <div class="settings"
                ><label
                    ><input v-model="state.auto" type="checkbox" @change="gameAction.toggleAuto" />
                    自动托管</label
                ><label
                    ><input v-model="state.fast" type="checkbox" @change="gameAction.schedule" />
                    快速行牌</label
                ><label
                    ><input v-model="state.sound" type="checkbox" @change="audioAction.enable" />
                    牌桌音效</label
                ></div
            >
            <details class="rules"
                ><summary>{{ RULES[state.mode].title }} · 本桌规则</summary>
                <p v-for="line in RULES[state.mode].rules" :key="line">{{ line }}</p>
            </details>
            <details v-if="round" class="history"
                ><summary>行牌记录</summary
                ><ol
                    ><li v-for="(line, i) in round.log.slice(-16).reverse()" :key="i">{{
                        line
                    }}</li></ol
                ></details
            >
        </aside>

        <!-- 固定四家视角、桌上选牌与牌桌特效 -->
        <section class="play">
            <header
                ><h2>{{ RULES[round?.mode ?? state.mode].title }}</h2
                ><span>{{ round ? '第 ' + round.number + ' 局' : '四人单机桌' }}</span
                ><b v-if="round">余 {{ round.wall.length }} 张</b></header
            >
            <MahjongTable
                :round="round"
                :art="art"
                :selected="state.selected"
                :recommended="recommendedIndex"
                :allowed="manualDiscard ? allowed : null"
                @pick="gameAction.pick"
            >
                <template #actions>
                    <Transition name="key-confirm" @before-leave="gameAction.dismissKeys">
                        <div
                            v-if="actions.length && !forced && !state.auto"
                            class="table-actions"
                            role="group"
                            aria-label="牌桌操作"
                        >
                            <button
                                v-for="action in actions"
                                :key="action.kind + '-' + (action.start ?? action.tile)"
                                type="button"
                                :class="action.kind"
                                @click="gameAction.act(action, $event)"
                            >
                                <span class="key-face">
                                    <strong>{{ LABELS[action.kind] }}</strong>
                                    <small v-if="action.kind !== 'pass'">{{
                                        gameAction.actionTiles(action)
                                    }}</small>
                                </span>
                            </button>
                        </div>
                    </Transition>
                </template>
            </MahjongTable>

            <!-- 紧贴手牌展示选中弃牌的听口，切换手牌即可比较 -->
            <DiscardGuide
                v-if="manualDiscard"
                :suggestion="suggestion.tile"
                :selected="selectedTile"
                :waits="preview"
                :missing="lockedSuit"
                :can-win="actions.some((a) => a.kind === 'win')"
                :passed="round.players[0].passed"
            />
        </section>
    </main>
</template>
<script setup>
    import { computed, reactive, shallowRef, onBeforeUnmount } from 'vue';

    import MatchHeader from '@/components/games/MatchHeader.vue';
    import OpponentLevel from '@/components/games/OpponentLevel.vue';
    import RoundResult from '@/components/mahjong/RoundResult.vue';
    import DiscardGuide from '@/components/mahjong/DiscardGuide.vue';
    import MahjongTable from '@/components/mahjong/MahjongTable.vue';
    import OpeningChoice from '@/components/mahjong/OpeningChoice.vue';

    import { RULES } from '@/config/mahjongRules';
    import { SEATS, tileName, discardsFor } from '@/utils/mahjong/tiles';
    import { createTileArt } from '@/utils/mahjong/tileArt';
    import {
        act,
        draw,
        choices,
        discard,
        mustWin,
        newRound,
        dealComplete,
        resolveClaims
    } from '@/services/mahjong/round';
    import {
        discardHint,
        chooseAction,
        chooseDiscard,
        visibleCounts
    } from '@/utils/mahjong/opponent';
    import {
        exchange,
        declareMissing,
        suggestedMissing,
        suggestedExchange
    } from '@/services/mahjong/opening';
    import { saveTable, loadTables } from '@/services/mahjong/savedTables';
    import teaCover from '@/assets/boardgames/mahjong.webp';

    const LABELS = {
        chow: '吃牌',
        win: '胡牌',
        closed: '暗杠',
        added: '补杠',
        open: '明杠',
        pong: '碰牌',
        pass: '过'
    };
    const state = reactive({
        difficulty: 'medium',
        mode: 'zunyi',
        auto: false,
        hint: '',
        storageFailed: false,
        black: true,
        fast: false,
        sound: true,
        selected: null
    });
    const round = shallowRef(null);
    const tables = shallowRef(loadTables());
    const art = createTileArt();
    let clock;
    let audio;
    const saved = computed(() => tables.value[state.mode]);
    const entryLabel = computed(() => {
        const previous = saved.value;
        if (!previous) return '掷骰开局';
        if (previous.phase === 'end') return '开始第 ' + (previous.number + 1) + ' 局';
        return '继续第 ' + previous.number + ' 局';
    });
    const myTurn = computed(() => round.value?.phase === 'turn' && round.value.actor === 0);
    const opening = computed(() => ['exchange', 'missing'].includes(round.value?.phase));
    const allowed = computed(() => (myTurn.value ? discardsFor(round.value.players[0]) : []));
    const actions = computed(() => {
        if (!round.value || Object.hasOwn(round.value.pending?.replies ?? {}, 0)) return [];
        return choices(round.value, 0);
    });
    const forced = computed(
        () => round.value && mustWin(round.value) && actions.value.some((a) => a.kind === 'win')
    );
    const manualDiscard = computed(() => myTurn.value && !state.auto && !forced.value);
    const suggestion = computed(() => {
        if (!manualDiscard.value) return null;
        const g = round.value;
        return discardHint(g.players[0], visibleCounts(g.players, 0, g.wonTiles));
    });
    const recommendedIndex = computed(() =>
        suggestion.value ? round.value.players[0].hand.indexOf(suggestion.value.tile) : null
    );
    const selectedTile = computed(() =>
        manualDiscard.value && state.selected !== null
            ? round.value.players[0].hand[state.selected]
            : null
    );
    const preview = computed(() => suggestion.value?.previews.get(selectedTile.value) ?? []);
    const lockedSuit = computed(() => {
        if (!manualDiscard.value) return null;
        const player = round.value.players[0];
        return allowed.value === player.hand ? null : player.missing;
    });
    const prompt = computed(() => {
        const g = round.value;
        if (state.auto) return '托管中 · ' + g.event.text;
        if (opening.value)
            return g.phase === 'exchange' ? '请选择要换出的三张牌' : '请选择本局缺门';
        if (g.players[0].won && g.phase !== 'end') return '你已胡牌 · 观战中';
        if (forced.value) return '牌尾必胡 · 正在结算';
        if (g.phase === 'deal') return g.event.text + ' · 正在发牌';
        if (g.phase === 'claim' && actions.value.length) return g.event.text + ' · 请选择回应';
        if (myTurn.value)
            return g.drawn === null ? '副露后请出一张牌' : '轮到你 · 摸到' + tileName(g.drawn);
        return g.event.text;
    });
    onBeforeUnmount(() => {
        clearTimeout(clock);
        audio?.close();
    });

    const audioAction = {
        enable() {
            if (!state.sound) return;
            try {
                audio ??= new AudioContext();
                if (audio.state === 'suspended') audio.resume().catch(() => {});
            } catch {
                /* 设备无音频时保留画面反馈。 */
            }
        },
        play(kind) {
            if (!state.sound || audio?.state !== 'running') return;
            const notes = {
                key: [165],
                win: [440, 554, 659, 880],
                pong: [280, 410],
                kong: [240, 350, 480],
                deal: [390, 340, 300],
                discard: [240],
                draw: [300]
            };
            (notes[kind] ?? []).forEach((hz, i) => {
                const at = audio.currentTime + i * 0.09,
                    osc = audio.createOscillator(),
                    gain = audio.createGain();
                osc.frequency.setValueAtTime(hz, at);
                osc.frequency.exponentialRampToValueAtTime(hz * 0.72, at + 0.08);
                gain.gain.setValueAtTime(0.075, at);
                gain.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
                osc.connect(gain);
                gain.connect(audio.destination);
                osc.start(at);
                osc.stop(at + 0.13);
            });
        }
    };

    const gameAction = {
        enter() {
            if (!saved.value || saved.value.phase === 'end') {
                gameAction.start();
                return;
            }
            round.value = saved.value;
            state.black = round.value.blackChicken;
            audioAction.enable();
            gameAction.schedule();
        },
        lobby() {
            clearTimeout(clock);
            const g = round.value;
            tables.value = { ...tables.value, [g.mode]: g };
            state.selected = null;
            state.hint = '';
            round.value = null;
        },
        start(reset = false) {
            clearTimeout(clock);
            audioAction.enable();
            const previous = reset ? null : (round.value ?? saved.value);
            round.value = newRound({
                mode: state.mode,
                dealer: previous?.result?.nextDealer,
                number: (previous?.number ?? 0) + 1,
                scores: previous?.scores,
                blackChicken: state.black
            });
            state.selected = null;
            state.hint = '';
            state.storageFailed = !saveTable(round.value);
            audioAction.play('deal');
            gameAction.schedule();
        },
        schedule() {
            clearTimeout(clock);
            const g = round.value;
            if (!g || g.phase === 'end') return;
            if (!state.auto && !forced.value) {
                if (opening.value || myTurn.value || (g.phase === 'claim' && actions.value.length))
                    return;
            }
            let delay = state.fast ? 120 : 570;
            if (g.phase === 'deal') delay = 1150;
            if (['chow', 'pong', 'kong'].includes(g.event.kind) && !state.fast) delay = 850;
            clock = setTimeout(gameAction.advance, delay);
        },
        advance() {
            const g = round.value,
                id = g.event.id;
            if (g.phase === 'deal') dealComplete(g);
            else if (opening.value) {
                if (!state.auto) return;
                gameAction.opening(
                    g.phase === 'exchange'
                        ? suggestedExchange(g.players[0])
                        : suggestedMissing(g.players[0])
                );
                return;
            } else if (g.phase === 'draw') draw(g);
            else if (g.phase === 'claim') {
                for (let seat = 0; seat < 4; seat++) {
                    if (Object.hasOwn(g.pending.replies, seat)) continue;
                    const options = choices(g, seat);
                    if (!options.length) continue;
                    if (seat === 0 && !forced.value && !state.auto) return;
                    act(
                        g,
                        seat,
                        chooseAction(
                            g.players[seat],
                            options,
                            seat === 0 ? 'hard' : state.difficulty,
                            visibleCounts(g.players, seat, g.wonTiles)
                        )
                    );
                }
                resolveClaims(g);
            } else if (g.phase === 'turn') {
                const seat = g.actor,
                    player = g.players[seat];
                const level = seat === 0 ? 'hard' : state.difficulty;
                const visible = visibleCounts(g.players, seat, g.wonTiles);
                const action = chooseAction(player, choices(g, seat), level, visible);
                if (action) act(g, seat, action);
                else if (seat !== 0 || state.auto)
                    discard(g, seat, chooseDiscard(player, level, visible));
            }
            gameAction.refresh(id);
        },
        opening(value) {
            const g = round.value;
            const phase = g.phase;
            if (phase !== 'exchange' && phase !== 'missing') return;
            const submit = phase === 'exchange' ? exchange : declareMissing;
            const suggest = phase === 'exchange' ? suggestedExchange : suggestedMissing;
            if (!submit(g, 0, value)) return;
            for (let i = 1; i < 4; i++) submit(g, i, suggest(g.players[i]));
            gameAction.refresh(g.event.id);
        },
        toggleAuto() {
            state.selected = null;
            state.hint = '';
            gameAction.schedule();
        },
        actionTiles(action) {
            if (action.kind === 'chow')
                return [action.start, action.start + 1, action.start + 2].map(tileName).join(' ');
            return tileName(action.tile);
        },
        advice() {
            const g = round.value;
            const visible = visibleCounts(g.players, 0, g.wonTiles);
            const action = chooseAction(g.players[0], actions.value, 'hard', visible);
            if (action) {
                const text =
                    action.kind === 'pass'
                        ? '建议过，保留当前牌形。'
                        : '建议' + LABELS[action.kind] + ' · ' + gameAction.actionTiles(action);
                return { action, text };
            }
            return suggestion.value;
        },
        hint() {
            const advice = gameAction.advice();
            state.hint = advice.text;
            if (!advice.action) state.selected = round.value.players[0].hand.indexOf(advice.tile);
        },
        once() {
            const advice = gameAction.advice();
            if (advice.action) gameAction.act(advice.action);
            else {
                state.selected = round.value.players[0].hand.indexOf(advice.tile);
                gameAction.play();
            }
        },
        refresh(id) {
            state.hint = '';
            const g = round.value;
            if (g.event.id !== id) audioAction.play(g.event.kind);
            state.storageFailed = !saveTable(g);
            round.value = { ...g };
            gameAction.schedule();
        },
        pick(index) {
            if (
                !myTurn.value ||
                forced.value ||
                state.auto ||
                !allowed.value.includes(round.value.players[0].hand[index])
            )
                return;
            if (state.selected === index) {
                gameAction.play();
                return;
            }
            state.hint = '';
            state.selected = index;
        },
        play() {
            const g = round.value;
            if (!myTurn.value || state.auto || state.selected === null) return;
            const id = g.event.id;
            if (discard(g, 0, g.players[0].hand[state.selected])) {
                state.selected = null;
                gameAction.refresh(id);
            }
        },
        dismissKeys(group) {
            group.inert = true;
        },
        act(action, event) {
            const g = round.value,
                id = g.event.id;
            if (act(g, 0, action)) {
                if (event) event.currentTarget.dataset.pressed = '';
                audioAction.play('key');
                state.selected = null;
                gameAction.refresh(id);
            }
        }
    };
</script>
<style scoped lang="scss">
    @use '@/components/games/tableThemes' as themes;
    .mahjong {
        @include themes.tabletop;
        @include themes.colors(
            #e7eee2,
            #fffef5,
            #fafbf1,
            #c1d2c1,
            #193e34,
            #506858,
            #166044,
            #93521d
        );
        grid-template-rows: auto minmax(0, 1fr);
        .match-banner {
            :deep(select) {
                min-height: 36px;
                padding: 5px 10px;
                font: inherit;
            }
        }
        :deep(.el-button) {
            min-height: 36px;
            padding-inline: 14px;
            margin-left: 0;
            border: 1px solid var(--ui-line);
            color: var(--ui-text);
            background: var(--ui-raised);
            font-size: 14px;
            border-radius: 7px;
            &.el-button--primary {
                min-height: 40px;
                background: var(--ui-accent);
                color: var(--ui-on-accent);
                border-color: transparent;
                font-weight: 700;
            }
            &.is-disabled {
                opacity: 0.5;
            }
            &:hover:enabled {
                box-shadow: inset 0 0 0 1px var(--ui-line);
            }
        }
        height: 100%;
        display: grid;
        grid-template-columns: clamp(242px, 22vw, 326px) minmax(0, 1fr);
        gap: 12px;
        padding: 12px clamp(12px, 1.6vw, 36px) 16px;
        color: var(--ui-text);
        h2,
        p {
            margin: 0;
        }
        h2 {
            font: bold 18px/1.4 var(--title-font);
            letter-spacing: 0.08em;
        }
        .desk,
        .play {
            min-height: 0;
            min-width: 0;
            border: 1px solid var(--ui-line);
            border-radius: 12px;
            background: var(--ui-panel);
            overflow: hidden;
        }
        .desk {
            overflow-y: auto;
            padding: 16px;
            display: flex;
            flex-direction: column;
            gap: 15px;
            > * + * {
                border-top: 1px solid var(--ui-line);
                padding-top: 12px;
            }
            .turn-controls {
                display: grid;
                gap: 8px;
                [role='status'] {
                    color: var(--ui-accent);
                }
                .discard-choice {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr) auto;
                    align-items: center;
                    gap: 6px;
                    select {
                        margin: 0;
                    }
                }
                .hint {
                    color: var(--ui-muted);
                }
            }
            .settings {
                flex-wrap: wrap;
                label {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 0;
                }
            }
            .assist {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
            }
            .setup,
            .seats {
                display: grid;
                gap: 10px;
            }
            label,
            summary,
            p,
            li {
                font-size: 13px;
                line-height: 1.55;
            }
            select {
                display: block;
                margin-top: 4px;
                padding: 8px;
                width: 100%;
                color: var(--ui-text);
                background: var(--ui-raised);
                border: 1px solid var(--ui-line);
                border-radius: 4px;
            }
            input {
                accent-color: var(--ui-accent);
            }
            .seats {
                gap: 6px;
                h2 {
                    margin-bottom: 5px;
                }
                > div {
                    padding: 7px 10px;
                    background: var(--ui-raised);
                    align-items: center;
                    border-radius: 6px;
                    b {
                        color: var(--ui-accent);
                        font-size: 17px;
                    }
                    &.current {
                        background: var(--ui-selected);
                        box-shadow: inset 3px 0 var(--ui-accent);
                    }
                }
            }
            .seats > div,
            .settings {
                display: flex;
                justify-content: space-between;
                gap: 6px;
                small {
                    color: var(--ui-muted);
                }
            }
            details {
                summary {
                    cursor: pointer;
                }
                p,
                ol {
                    margin-top: 8px;
                    color: var(--ui-muted);
                }
                ol {
                    padding-left: 18px;
                }
            }
        }
        .play {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr);
            .table-actions {
                position: absolute;
                right: 4%;
                bottom: 31%;
                max-width: 92%;
                display: flex;
                flex-wrap: wrap;
                justify-content: flex-end;
                gap: 6px;
                pointer-events: none;
                @container (max-width:560px) {
                    right: 2%;
                    bottom: 1%;
                }
                button {
                    --finish: #155c48;
                    color: var(--finish);
                    min-width: clamp(48px, 6cqw, 72px);
                    min-height: clamp(48px, 6cqw, 68px);
                    padding: 5px;
                    background: #fffbec;
                    border-radius: 8px;
                    border: 2px solid #fff;
                    box-shadow:
                        0 3px 0 #c9b891,
                        0 4px 10px #31200c55;
                    pointer-events: auto;
                    touch-action: manipulation;
                    &.win {
                        --finish: #af3025;
                    }
                    &.pass {
                        --finish: #5e675f;
                    }
                    &.open,
                    &.closed,
                    &.added {
                        --finish: #354e83;
                    }
                    &:hover {
                        background: #f7eccd;
                    }
                    &:active,
                    &[data-pressed] {
                        transform: translateY(2px);
                        box-shadow: 0 1px 0 #c9b891;
                    }
                    .key-face {
                        display: grid;
                        place-items: center;
                        gap: 2px;
                        strong {
                            font: bold clamp(19px, 2cqw, 25px)/1 var(--title-font);
                        }
                        small {
                            font-size: 11px;
                        }
                    }
                }
                &.key-confirm-leave-active {
                    transition: opacity 140ms ease-in;
                }
                &.key-confirm-leave-to {
                    opacity: 0.65;
                }
            }
            header {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 10px 16px;
                border-bottom: 1px solid var(--ui-line);
                span,
                b {
                    font-size: 12px;
                    color: var(--ui-muted);
                }
                b {
                    margin-left: auto;
                    color: var(--ui-contact);
                }
            }
        }
        @media (max-width: 760px) {
            display: flex;
            flex-direction: column;
            overflow: auto;
            padding: 6px;
            .match-banner {
                order: -2;
                flex: none;
            }
            .play {
                order: -1;
                flex: none;
                grid-template-rows: auto clamp(230px, 73vw, 410px);
            }
            .desk {
                flex: none;
                overflow: visible;
            }
        }
    }
</style>
