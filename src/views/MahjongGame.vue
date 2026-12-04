<template>
    <main class="mahjong" aria-label="单机麻将">
        <!-- 局规、玩家状态与逐步结算 -->
        <aside class="desk">
            <div class="setup">
                <h1>麻将牌室</h1>
                <OpponentLevel v-model="state.difficulty" />
                <label
                    >地方玩法<select aria-label="地方玩法"
                        ><option>遵义麻将</option
                        ><option disabled>贵阳麻将 · 待开放</option
                        ><option disabled>四川麻将 · 待开放</option
                        ><option disabled>广东麻将 · 待开放</option></select
                    ></label
                >
                <label
                    ><input
                        type="checkbox"
                        v-model="state.black"
                        :disabled="!!round && round.phase !== 'end'"
                    />
                    乌骨鸡（八筒）</label
                >
                <el-button v-if="!round" type="primary" @click="gameAction.start"
                    >掷骰开局</el-button
                >
            </div>

            <RoundResult
                v-if="round?.result"
                :result="round.result"
                :scores="round.scores"
                @next="gameAction.start"
            />
            <div v-else class="seats">
                <h2>本桌积分</h2>
                <div v-for="(name, i) in SEATS" :key="name"
                    ><span
                        >{{ name }} <small>{{ i === 0 ? '玩家' : '电脑' }}</small></span
                    ><b>{{ round?.scores[i] ?? 0 }}</b></div
                >
            </div>

            <div class="settings"
                ><label><input v-model="state.fast" type="checkbox" /> 快速行牌</label
                ><label
                    ><input v-model="state.sound" type="checkbox" @change="audioAction.enable" />
                    牌桌音效</label
                ></div
            >
            <details class="rules"
                ><summary>本桌规则</summary>
                <p
                    >108 张万、筒、条。庄家起手 14 张，闲家 13
                    张。须缺至少一门才能胡，可碰可杠。本桌允许无豆接炮。胡牌即结，可一炮多响。顺位第一位胡家接庄，荒庄连庄。</p
                >
                <p
                    >平胡 3 分，大对子、七对 5 分，清一色、龙七对、清七对 10 分，清龙七对 20
                    分。天胡、庄家首打地胡、抢补杠、杠上花至少 10
                    分。自摸三家付，点炮由出牌者付。过胡到自己下次摸牌解锁，最后四张能胡必胡。</p
                >
                <p
                    >闷豆和转弯豆每家付 3 分，点豆由供牌者付 3
                    分。杠后出牌点炮取消这笔豆。荒庄只查叫，未听者向各听家按最高听牌分支付，未缺门加倍。</p
                >
                <p
                    >幺鸡及启用的八筒为本鸡，每张 1 分；首张打出无人碰杠胡为冲锋鸡，计 2
                    分。胡后翻下一张，同门顺加一为翻鸡，九接一。手牌和副露中的翻鸡加 1
                    分。有叫和胡家计鸡，逐家结差额；荒庄和无余牌时不翻鸡。</p
                >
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

        <!-- 固定四家视角、牌桌特效与键盘可用的手牌 -->
        <section class="play">
            <header
                ><h2>遵义捉鸡</h2
                ><span>{{ round ? '第 ' + round.number + ' 局' : '四人单机桌' }}</span
                ><b v-if="round">余 {{ round.wall.length }} 张</b></header
            >
            <MahjongTable
                :round="round"
                :art="art"
                :selected="state.selected"
                @pick="gameAction.pick"
            />
            <div class="hand">
                <div class="status" role="status">{{ prompt }}</div>
                <div v-if="round" class="rack" aria-label="你的手牌">
                    <button
                        v-for="(tile, i) in round.players[0].hand"
                        :key="i"
                        :aria-label="tileName(tile)"
                        :aria-pressed="state.selected === i"
                        :disabled="!myTurn"
                        @click="gameAction.pick(i)"
                        ><img :src="pictures[tile]" alt=""
                    /></button>
                </div>
                <div class="actions" v-if="round && round.phase !== 'end'">
                    <el-button
                        v-for="action in actions"
                        :key="action.kind + '-' + action.tile"
                        :type="action.kind === 'win' ? 'primary' : 'default'"
                        @click="gameAction.act(action)"
                        >{{ LABELS[action.kind]
                        }}<template v-if="action.kind !== 'pass'">
                            · {{ tileName(action.tile) }}</template
                        ></el-button
                    >
                    <el-button
                        v-if="myTurn"
                        type="primary"
                        :disabled="state.selected === null || forced"
                        @click="gameAction.play"
                        >出牌</el-button
                    >
                </div>
                <p v-if="round?.phase === 'end'">{{ round.event.text }} · 本局结束</p>
                <p v-else-if="myTurn">点选手牌，再点一次或按「出牌」打出。</p>
            </div>
        </section>
    </main>
</template>
<script setup>
    import { computed, reactive, shallowRef, onBeforeUnmount } from 'vue';

    import OpponentLevel from '@/components/games/OpponentLevel.vue';
    import RoundResult from '@/components/mahjong/RoundResult.vue';
    import MahjongTable from '@/components/mahjong/MahjongTable.vue';

    import { SEATS, tileName } from '@/utils/mahjong/tiles';
    import { createTileArt } from '@/utils/mahjong/tileArt';
    import {
        act,
        draw,
        choices,
        discard,
        newRound,
        dealComplete,
        resolveClaims
    } from '@/services/mahjong/round';
    import { chooseAction, chooseDiscard, visibleCounts } from '@/utils/mahjong/opponent';

    const LABELS = {
        win: '胡牌',
        closed: '闷豆',
        added: '转弯豆',
        open: '点豆',
        pong: '碰牌',
        pass: '过'
    };
    const state = reactive({
        difficulty: 'medium',
        black: true,
        fast: false,
        sound: true,
        selected: null
    });
    const round = shallowRef(null);
    const art = createTileArt();
    const pictures = art.map((canvas) => canvas.toDataURL());
    let clock;
    let audio;
    const myTurn = computed(() => round.value?.phase === 'turn' && round.value.actor === 0);
    const actions = computed(() => {
        if (!round.value || Object.hasOwn(round.value.pending?.replies ?? {}, 0)) return [];
        return choices(round.value, 0);
    });
    const forced = computed(
        () => round.value?.wall.length < 4 && actions.value.some((a) => a.kind === 'win')
    );
    const prompt = computed(() => {
        const g = round.value;
        if (!g) return '一人入座，三家电脑陪打。';
        if (g.phase === 'deal') return g.event.text + ' · 正在发牌';
        if (g.phase === 'end') return g.event.text;
        if (g.phase === 'claim' && actions.value.length) return g.event.text + ' · 请选择回应';
        if (myTurn.value)
            return g.drawn === null ? '碰牌后请出一张牌' : '轮到你 · 摸到' + tileName(g.drawn);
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
        start() {
            clearTimeout(clock);
            audioAction.enable();
            const previous = round.value;
            round.value = newRound({
                dealer: previous?.result?.nextDealer,
                number: (previous?.number ?? 0) + 1,
                scores: previous?.scores,
                blackChicken: state.black
            });
            state.selected = null;
            audioAction.play('deal');
            gameAction.schedule();
        },
        schedule() {
            clearTimeout(clock);
            const g = round.value;
            if (!g || g.phase === 'end') return;
            if (myTurn.value && !forced.value) return;
            if (g.phase === 'claim' && actions.value.length && !forced.value) return;
            let delay = state.fast ? 120 : 570;
            if (g.phase === 'deal') delay = 1150;
            if (['pong', 'kong'].includes(g.event.kind) && !state.fast) delay = 850;
            clock = setTimeout(gameAction.advance, delay);
        },
        advance() {
            const g = round.value,
                id = g.event.id;
            if (g.phase === 'deal') dealComplete(g);
            else if (g.phase === 'draw') draw(g);
            else if (g.phase === 'claim') {
                for (let seat = 0; seat < 4; seat++) {
                    if (Object.hasOwn(g.pending.replies, seat)) continue;
                    const options = choices(g, seat);
                    if (!options.length) continue;
                    if (seat === 0 && !forced.value) return;
                    act(
                        g,
                        seat,
                        chooseAction(
                            g.players[seat],
                            options,
                            state.difficulty,
                            visibleCounts(g.players, seat)
                        )
                    );
                }
                resolveClaims(g);
            } else if (g.phase === 'turn') {
                const seat = g.actor,
                    player = g.players[seat];
                const action = chooseAction(
                    player,
                    choices(g, seat),
                    state.difficulty,
                    visibleCounts(g.players, seat)
                );
                if (action) act(g, seat, action);
                else if (seat !== 0)
                    discard(
                        g,
                        seat,
                        chooseDiscard(player, state.difficulty, visibleCounts(g.players, seat))
                    );
            }
            gameAction.refresh(id);
        },
        refresh(id) {
            const g = round.value;
            if (g.event.id !== id) audioAction.play(g.event.kind);
            round.value = { ...g };
            gameAction.schedule();
        },
        pick(index) {
            if (!myTurn.value || forced.value) return;
            if (state.selected === index) {
                gameAction.play();
                return;
            }
            state.selected = index;
        },
        play() {
            const g = round.value;
            if (!myTurn.value || state.selected === null) return;
            const id = g.event.id;
            if (discard(g, 0, g.players[0].hand[state.selected])) {
                state.selected = null;
                gameAction.refresh(id);
            }
        },
        act(action) {
            const g = round.value,
                id = g.event.id;
            if (act(g, 0, action)) {
                state.selected = null;
                gameAction.refresh(id);
            }
        }
    };
</script>
<style scoped lang="scss">
    .mahjong {
        height: 100%;
        display: grid;
        grid-template-columns: clamp(215px, 21vw, 290px) minmax(0, 1fr);
        gap: 10px;
        padding: 10px;
        color: var(--ui-text);
        h1,
        h2,
        p {
            margin: 0;
        }
        h1 {
            font-size: 23px;
            letter-spacing: 0.08em;
        }
        h2 {
            font-size: 16px;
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
                background: var(--ui-base);
                border: 1px solid var(--ui-line);
                border-radius: 4px;
            }
            input {
                accent-color: var(--ui-accent);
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
            grid-template-rows: auto minmax(0, 1fr) auto;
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
            .hand {
                padding: 10px 14px;
                background: var(--ui-panel);
                border-top: 1px solid var(--ui-line);
                min-height: 78px;
                p {
                    color: var(--ui-muted);
                    font-size: 12px;
                    margin-top: 4px;
                }
                .status {
                    font-size: 14px;
                    color: var(--ui-accent);
                    margin-bottom: 7px;
                }
                .rack {
                    display: flex;
                    gap: clamp(1px, 0.25vw, 4px);
                    align-items: flex-end;
                    min-height: 40px;
                    button {
                        display: block;
                        flex: 0 1 54px;
                        min-width: 0;
                        padding: 0;
                        border: 1px solid #b1a485;
                        border-radius: 4px;
                        box-shadow:
                            0 3px #45836c,
                            0 5px 5px #050d12;
                        background: #f4ebd2;
                        overflow: hidden;
                        cursor: pointer;
                        &[aria-pressed='true'] {
                            transform: translateY(-5px);
                            outline: 2px solid var(--ui-accent);
                        }
                        &:disabled {
                            cursor: default;
                        }
                        img {
                            display: block;
                            width: 100%;
                        }
                    }
                }
                .actions {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 5px;
                    margin-top: 9px;
                    .el-button {
                        margin: 0;
                    }
                }
            }
        }
        @media (max-width: 760px) {
            display: flex;
            flex-direction: column;
            overflow: auto;
            padding: 6px;
            .play {
                order: -1;
                flex: none;
                min-height: 370px;
                grid-template-rows: auto clamp(210px, 69vw, 380px) auto;
                .hand .rack {
                    display: grid;
                    grid-template-columns: repeat(7, minmax(0, 46px));
                    gap: 6px 3px;
                }
            }
            .desk {
                flex: none;
                overflow: visible;
            }
        }
    }
</style>
