<template>
    <!-- 仅消费当前帧的公开资料和自己的查验。后续轮次不会提前出现在回放里。 -->
    <section class="seat-intel" :class="{ kingdom }">
        <header>
            <div>
                <small>{{ snapshot.edition }}</small>
                <h2>{{ kingdom ? '武将情报' : '票型与查验' }}</h2>
            </div>
            <button autofocus @click="emit('close')">返回对局</button>
        </header>

        <!-- 战局中的公开视角 -->
        <div class="summary">
            <template v-if="kingdom">
                <b>你的攻击范围 · {{ snapshot.board[0].range ?? '已阵亡' }}</b>
                <span>距离已计入坐骑和马术。展开武将可查看本局技能。</span>
            </template>
            <template v-else>
                <label v-if="rounds.length">
                    票型
                    <select v-model="selected">
                        <option v-for="(round, i) in rounds" :key="round.title" :value="i">
                            {{ round.title }}
                        </option>
                    </select>
                </label>
                <b v-else>尚未完成首轮投票</b>
                <span
                    >公开发言可能是假报。<template v-if="marks"
                        >私记只在本局显示，续玩保留，不参与电脑判断。</template
                    ><template v-else>私人查验和墓讯只显示给你。</template></span
                >
            </template>
        </div>

        <!-- 对照席位、身份与投票去向 -->
        <div class="seats">
            <!-- 只用本人确证关系串联，不从其他玩家的发言判定阵营 -->
            <div v-if="testimonies.length" class="testimonies">
                <div v-for="(line, i) of testimonies" :key="i" :class="line.kind">
                    <b>{{ line.source }}</b>
                    <span>{{ snapshot.board[line.a].label }}</span>
                    <strong>{{ line.same ? '同阵' : '异阵' }}</strong>
                    <span>{{ snapshot.board[line.b].label }}</span>
                </div>
            </div>

            <!-- 每席的公开行动与玩家标注 -->
            <article
                v-for="(piece, i) in snapshot.board"
                :key="i"
                :class="{ dead: piece.dead, current: piece.active }"
            >
                <i :style="seatPortrait(piece, i, snapshot.cols)" aria-hidden="true"></i>
                <div class="identity">
                    <b
                        >{{ i + 1 }} · {{ piece.label }} <em>{{ seatBadge(piece) }}</em></b
                    >
                    <span>{{ piece.sub }}</span>
                    <span v-if="!kingdom && piece.dead && piece.sub !== '已出局'">已出局</span>
                </div>
                <template v-if="kingdom">
                    <div class="intel">
                        <strong>{{ piece.faction }}</strong>
                        <span v-if="piece.distance != null"
                            >距你 {{ piece.distance }} · 攻击范围 {{ piece.range }}</span
                        >
                        <span>{{ piece.note }}</span>
                        <details v-if="piece.skills.length">
                            <summary>技能说明</summary>
                            <span v-for="name in piece.skills" :key="name">
                                <b>{{ name }}</b> · {{ skillRules[name] }}
                            </span>
                        </details>
                    </div>
                </template>
                <div v-else class="intel">
                    <label v-if="marks && i" class="private-mark" :class="{ marked: marks[i] }">
                        私记
                        <select
                            :aria-label="piece.label + '的本局私记'"
                            :value="marks[i] ?? ''"
                            @change="emit('mark', i, $event.target.value)"
                        >
                            <option value="">未标记</option>
                            <option v-for="tag in villageMarks" :key="tag" :value="tag">{{
                                tag
                            }}</option>
                        </select>
                    </label>
                    <span
                        v-if="piece.inspection != null"
                        :class="piece.inspection ? 'wolf' : 'good'"
                    >
                        {{ snapshot.playerRole === '守墓人' ? '你的墓讯' : '你查验' }} ·
                        {{ piece.inspection ? '狼人' : '好人' }}
                    </span>
                    <span v-for="claim in piece.claims" :key="claim.target">
                        声称 {{ snapshot.board[claim.target].label }} 是{{
                            claim.wolf ? '狼人' : '好人'
                        }}
                    </span>
                    <span v-for="claim in piece.obituaries" :key="'grave-' + claim.target">
                        声称墓讯 · {{ snapshot.board[claim.target].label }} 为{{
                            claim.wolf ? '狼' : '好人'
                        }}
                    </span>
                    <template v-if="current">
                        <span v-if="current.ballots.has(i)">
                            {{ current.ballots.get(i) }}
                        </span>
                        <span v-else>未参与</span>
                        <b
                            :class="{
                                leading:
                                    current.tally[i] > 0 && current.tally[i] === current.highest
                            }"
                        >
                            得 {{ current.tally[i] }} 票
                        </b>
                    </template>
                </div>
            </article>
        </div>
    </section>
</template>

<script setup>
    import { ref, computed } from 'vue';

    import { villageMarks } from '@/config/arcadeModes';
    import { inferLinks } from '@/utils/games/patrol';
    import { skillRules } from '@/config/kingdomsDeck';
    import { seatPortrait } from '@/utils/games/portraits';
    import { seatBadge } from '@/utils/games/fieldMarks';

    const props = defineProps({
        snapshot: { type: Object, required: true },
        marks: Object,
        kingdom: Boolean
    });
    const selected = ref(0);
    const emit = defineEmits(['close', 'mark']);
    const testimonies = computed(() => {
        const { patrol, board } = props.snapshot;
        if (!patrol) return [];
        const direct = patrol.privateLinks.map((link) => ({
            ...link,
            kind: 'verified',
            source: '私查 · 第 ' + link.night + ' 夜'
        }));
        const inferred = inferLinks(patrol.privateLinks).map((link) => ({
            ...link,
            kind: 'deduced',
            source: '由私查推得'
        }));
        const claims = patrol.claims.map((link) => ({
            ...link,
            kind: 'claim',
            source: board[link.speaker].label + ' 声称 · 第 ' + link.night + ' 天'
        }));
        return [...direct, ...inferred, ...claims];
    });
    const rounds = computed(() => {
        const records = new Map();
        const { board, votes } = props.snapshot;
        for (const { phase, night, voter, t, weight } of votes ?? []) {
            const title = '第 ' + night + ' 天 · ' + phase;
            if (!records.has(title)) {
                records.set(title, {
                    title,
                    ballots: new Map(),
                    tally: Array(board.length).fill(0),
                    highest: 0
                });
            }
            const round = records.get(title);
            if (t == null) {
                round.ballots.set(voter, '弃票');
                continue;
            }
            const badge = weight === 1.5 ? ' · 1.5 票' : '';
            round.ballots.set(voter, '投给 ' + board[t].label + badge);
            round.tally[t] += weight;
            round.highest = Math.max(round.highest, round.tally[t]);
        }
        return Array.from(records.values()).reverse();
    });
    const current = computed(() => rounds.value[selected.value]);
</script>

<style scoped lang="scss">
    .seat-intel {
        display: grid;
        grid-template-rows: auto auto minmax(0, 1fr);
        max-height: 85dvh;
        font-size: 14px;
        line-height: 1.55;
        header,
        .summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 12px 16px;
            border-bottom: 1px solid var(--ui-line);
        }
        header {
            background:
                linear-gradient(120deg, var(--ui-panel), #0f1920af),
                var(--scene-art) center / cover;
            small {
                color: var(--game-ink);
            }
            h2 {
                font-size: 20px;
            }
            button {
                padding: 6px 10px;
                font: inherit;
                color: var(--ui-text);
                background: var(--ui-raised);
                border: 1px solid var(--trim);
                border-radius: 5px;
                cursor: pointer;
                &:hover,
                &:focus-visible {
                    color: var(--game-ink);
                    border-color: currentColor;
                }
            }
        }
        .summary {
            flex-wrap: wrap;
            background: var(--ui-base);
            span {
                font-size: 12px;
                color: var(--ui-muted);
            }
            select {
                padding: 5px 8px;
                margin-left: 7px;
                font: inherit;
                color: var(--ui-text);
                border: 1px solid var(--ui-line);
                border-radius: 4px;
                background: var(--ui-raised);
            }
        }
        .seats {
            display: grid;
            .testimonies {
                display: grid;
                grid-column: 1/-1;
                gap: 4px;
                > div {
                    border-left: 2px solid currentColor;
                    display: grid;
                    grid-template-columns: minmax(85px, 1fr) auto auto auto;
                    background: var(--ui-raised);
                    padding: 5px 10px;
                    font-size: 13px;
                    color: #ffdc91;
                    column-gap: 8px;
                    align-items: center;
                    span {
                        color: var(--ui-text);
                    }
                    strong {
                        font-weight: 600;
                        border-block: 1px solid currentColor;
                        font-size: 12px;
                    }
                    &.verified {
                        color: #74e7ca;
                    }
                    &.deduced {
                        color: #a1caff;
                    }
                }
            }
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 244px), 1fr));
            padding: 12px;
            gap: 8px;
            overflow: auto;
            overscroll-behavior: contain;
            scrollbar-color: var(--trim) transparent;
        }
        article {
            display: grid;
            align-content: start;
            grid-template-columns: 46px minmax(0, 1fr);
            gap: 4px 12px;
            padding: 10px;
            border: 1px solid var(--ui-line);
            border-radius: 6px;
            background: linear-gradient(120deg, var(--ui-raised), var(--ui-base));
            &.current {
                border-color: var(--game-ink);
            }
            &.dead i {
                filter: grayscale(1);
            }
            i {
                width: 46px;
                height: 46px;
                grid-row: span 2;
                background: url('@/assets/arcade/portraits.webp') 0 0 / 400% 500%;
                border-radius: 50%;
                box-shadow: 0 0 0 1px var(--trim);
            }
            .identity,
            .intel {
                display: grid;
                gap: 1px;
            }
            .identity {
                em {
                    color: var(--game-ink);
                    font-style: normal;
                }
            }
            .intel {
                color: var(--ui-muted);
                font-size: 13px;
                .private-mark {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    margin: 2px 0 5px;
                    select {
                        color: inherit;
                        font: inherit;
                        background: var(--ui-base);
                        border: 1px solid var(--ui-line);
                        border-radius: 4px;
                        padding: 4px 6px;
                        cursor: pointer;
                    }
                    &.marked {
                        color: #ffdb8b;
                        select {
                            border-color: currentColor;
                        }
                    }
                }
                details {
                    margin-top: 3px;
                    summary {
                        cursor: pointer;
                        color: var(--game-ink);
                    }
                    span {
                        display: block;
                        margin-top: 6px;
                    }
                }
                strong,
                .leading {
                    color: #ffdb8b;
                }
                .wolf {
                    color: #ffa99f;
                }
                .good {
                    color: #90ffd8;
                }
            }
        }
        &.kingdom article i {
            background-image: url('@/assets/arcade/standardGenerals.webp');
            background-size: 400% 700%;
            border-radius: 6px;
        }
    }
</style>
