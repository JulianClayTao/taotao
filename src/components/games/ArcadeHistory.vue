<template>
    <!-- 战绩和单局结算共用一份本机记录 -->
    <dialog ref="dialog" class="match-history" @close="emit('close')">
        <header>
            <h2>{{ name }} · {{ selected ? '结算详情' : '历史战绩' }}</h2>
            <button aria-label="关闭战绩" @click="dialog.close()">关闭</button>
        </header>

        <!-- 终局才显示全部阵营和席位 -->
        <template v-if="selected">
            <div class="verdict" :class="selected.outcome">
                <strong>{{ outcomeText[selected.outcome] }}</strong>
                <div>
                    <b>{{ selected.result }}</b>
                    <p v-if="selected.edition">{{ selected.edition }}</p>
                    <p
                        >{{ historyAction.stamp(selected) }} ·
                        <span>{{ levelText[selected.level] }}难度</span></p
                    >
                </div>
            </div>
            <div class="totals">
                <span
                    >全局操作<b>{{ selected.record.cursor }}</b></span
                >
                <span
                    >亲自行动<b>{{ selected.manual }}</b></span
                >
                <span
                    >辅助行动<b>{{ selected.assisted }}</b></span
                >
            </div>
            <section v-if="selected.award" class="award">
                <strong
                    >{{
                        selected.award.day ||
                        (selected.record.trial?.legend ? '专属挑战' : '常驻挑战')
                    }}
                    · {{ selected.award.name }} · {{ selected.award.stars }} 星</strong
                >
                <p
                    >{{ selected.award.clean ? '全程手动' : '已使用辅助或悔棋' }} ·
                    {{ selected.award.goalMet ? '已达成' : '未达成' }}「{{
                        selected.award.goal
                    }}」</p
                >
            </section>
            <!-- 同一事件可以回看结果，也可以回到自己的选择前试走 -->
            <section v-if="scenes.length" class="scenes">
                <h3>关键时刻</h3>
                <small>试走从当时轮到你的位置开始，原谱和战绩不变。</small>
                <div v-for="scene of scenes" :key="scene.cursor">
                    <MoveEmblem :name="scene.moment" :game="game.id" />
                    <span
                        ><b>{{ scene.moment }}</b
                        >第 {{ scene.cursor }} 步</span
                    >
                    <button @click="historyAction.play(selected.record, scene.cursor)">回看</button>
                    <button
                        v-if="scene.origin >= 0"
                        @click="historyAction.play(selected.record, scene.origin, true)"
                        >试走</button
                    >
                </div>
            </section>

            <p>{{ selected.info }}</p>
            <p v-if="selected.highlights">{{ selected.highlights }}</p>
            <p v-if="selected.detail">{{ selected.detail }}</p>
            <ul v-if="selected.seats.length" class="seats">
                <li
                    v-for="(seat, index) in selected.seats"
                    :key="index"
                    :class="{ dead: seat.dead }"
                >
                    <b>{{ seat.label }}</b>
                    <span>{{ seat.sub }}</span>
                    <small>{{ seat.dead ? '出局' : '在场' }}</small>
                </li>
            </ul>
            <p v-if="selected.last">最后记录 · {{ selected.last }}</p>
            <footer>
                <button @click="selected = null">全部战绩</button>
                <button class="primary" @click="historyAction.play(selected.record)"
                    >回放本局</button
                >
            </footer>
        </template>
        <template v-else>
            <div class="totals">
                <span
                    >已完成<b>{{ total }} 局</b></span
                >
                <span
                    >胜率<b>{{
                        total ? Math.round((shelf.stats.win / total) * 100) + '%' : '—'
                    }}</b></span
                >
                <span
                    >胜 / 负 / 和<b
                        >{{ shelf.stats.win }} / {{ shelf.stats.loss }} / {{ shelf.stats.draw }}</b
                    ></span
                >
            </div>
            <p>统计已完成的对局，含托管。此设备保留最近 20 局回放。</p>
            <details v-if="editions.length" class="records">
                <summary>各玩法纪录 · 最高连胜</summary>
                <p>从挑战册上线后开始累计，包含本机挑战。</p>
                <div v-for="{ name: label, stats } in editions" :key="label">
                    <b>{{ label }}</b>
                    <span>{{ stats.win }} 胜 {{ stats.loss }} 负 {{ stats.draw }} 和</span>
                    <strong>{{ stats.record }} 连胜</strong>
                </div>
            </details>
            <p v-if="!shelf.recent.length">完成第一局后，可在这里查看结果和逐步回放。</p>

            <!-- 每局可以直接回放，也可展开结算 -->
            <ol class="entries">
                <li v-for="entry in shelf.recent" :key="entry.record.key">
                    <button class="summary" @click="selected = entry">
                        <b :class="entry.outcome">{{ outcomeText[entry.outcome] }}</b>
                        <span>
                            <b v-if="entry.award"
                                >{{ entry.award.name }} · {{ entry.award.stars }} 星　</b
                            >
                            {{ entry.edition ? entry.edition + ' · ' : '' }}{{ entry.result }}
                            <small
                                >{{ historyAction.stamp(entry) }} · {{ entry.record.cursor }} 步 ·
                                {{ levelText[entry.level] }}</small
                            >
                        </span>
                    </button>
                    <button @click="historyAction.play(entry.record)">回放</button>
                </li>
            </ol>
        </template>
    </dialog>
</template>

<script setup>
    import { ref, computed, shallowRef } from 'vue';

    import MoveEmblem from './MoveEmblem.vue';

    import { reviewScenes } from '@/utils/games/matchReview';
    import { levelText, outcomeText } from '@/utils/games/arcadeRecords';

    const props = defineProps({
        game: { type: Object, required: true },
        shelf: { type: Object, required: true },
        name: { type: String, required: true }
    });
    const dialog = ref(null);
    const selected = shallowRef(null);
    const emit = defineEmits(['close', 'play']);
    const total = computed(() => {
        const { win, loss, draw } = props.shelf.stats;
        return win + loss + draw;
    });

    const scenes = computed(() => (selected.value ? reviewScenes(selected.value.record) : []));

    const editions = computed(() =>
        props.game.modes
            .map(({ id, name }) => ({ name, stats: props.shelf.progress.modes[id] }))
            .filter((item) => item.stats)
    );

    const historyAction = {
        open(summary) {
            selected.value = summary ?? null;
            dialog.value.showModal();
        },

        stamp(entry) {
            return new Date(entry.finishedAt).toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
        },

        play(record, origin = 0, branch = false) {
            dialog.value.close();
            emit('play', record, origin, branch);
        }
    };

    defineExpose({ open: historyAction.open });
</script>

<style scoped lang="scss">
    .match-history {
        .scenes {
            margin: 12px 0;
            padding: 10px;
            background: color-mix(in srgb, var(--game-ink) 4%, transparent);
            border-inline-start: 2px solid var(--game-ink);
            h3 {
                font-size: 15px;
                color: var(--game-ink);
                margin: 0 0 5px;
            }
            small {
                display: block;
                margin-bottom: 8px;
                line-height: 1.5;
                color: var(--ui-muted);
            }
            > div {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 5px 0;
                border-top: 1px solid var(--trim);
                .move-emblem {
                    color: var(--game-ink);
                    font-size: 21px;
                }
                span {
                    flex: 1;
                    color: var(--ui-muted);
                    font-size: 12px;
                    b {
                        display: block;
                        color: var(--ui-text);
                        font-size: 14px;
                    }
                }
                button {
                    font-size: 13px;
                    padding-inline: 10px;
                    &:last-of-type:not(:only-of-type) {
                        color: var(--game-ink);
                        border-color: var(--trim);
                    }
                }
            }
        }
        .records,
        .award {
            border: 1px solid var(--trim);
            padding: 10px;
            font-size: 13px;
            color: var(--game-ink);
            margin-bottom: 10px;
            border-radius: 5px;
            summary {
                cursor: pointer;
            }
            p {
                font-size: 12px;
                color: var(--ui-muted);
                margin: 5px 0;
            }
            > div {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                justify-content: space-between;
                padding: 5px 0;
                color: var(--ui-text);
                strong {
                    color: var(--game-ink);
                }
            }
        }
    }
    dialog.match-history {
        position: fixed;
        margin: auto;
        padding: clamp(14px, 3vw, 26px);
        width: min(530px, 94vw);
        max-height: 85dvh;
        border: 1px solid var(--trim);
        border-top: 3px solid var(--game-ink);
        background: linear-gradient(140deg, var(--surface), var(--ui-panel));
        color: var(--ui-text);
        border-radius: 9px;
        scrollbar-color: var(--trim) transparent;
        &::backdrop {
            background: #04090fbc;
            backdrop-filter: blur(5px);
        }
        h2,
        p,
        ul,
        ol {
            margin: 0;
            padding: 0;
        }
        h2 {
            font-size: 19px;
        }
        p {
            font-size: 14px;
            margin: 12px 0;
            color: var(--ui-muted);
            line-height: 1.55;
            overflow-wrap: anywhere;
        }
        button {
            color: var(--ui-text);
            background: var(--ui-raised);
            border: 1px solid var(--ui-line);
            font: inherit;
            font-size: 14px;
            padding: 8px 12px;
            border-radius: 5px;
            cursor: pointer;
            &:hover,
            &:focus-visible {
                border-color: var(--game-ink);
            }
            &.primary {
                background-color: var(--game-ink);
                color: #12191c;
                font-weight: 700;
            }
        }
        header,
        footer,
        li,
        .verdict,
        .summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }
        .win {
            color: #ffda86;
        }
        .loss {
            color: #ffac9f;
        }
        .draw {
            color: var(--game-ink);
        }
        .totals {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            padding: 15px 5px;
            background: var(--ui-base);
            text-align: center;
            border-radius: 6px;
            margin-top: 17px;
            span {
                font-size: 12px;
                color: var(--ui-muted);
                & + span {
                    border-left: 1px solid var(--ui-line);
                }
            }
            b {
                display: block;
                font-size: 19px;
                color: var(--ui-text);
                margin-top: 5px;
            }
        }
        .verdict {
            justify-content: flex-start;
            margin-top: 20px;
            gap: clamp(10px, 3vw, 20px);
            strong {
                white-space: nowrap;
                font-size: clamp(23px, 6vw, 29px);
                letter-spacing: 0.06em;
            }
            p {
                margin: 4px 0 0;
                font-size: 12px;
                span {
                    white-space: nowrap;
                }
            }
        }
        li {
            border-bottom: 1px solid var(--ui-line);
            padding: 6px 0;
            font-size: 14px;
            small {
                display: block;
                font-size: 12px;
                margin-top: 3px;
                color: var(--ui-muted);
            }
            .summary {
                flex: 1;
                background: none;
                border-color: transparent;
                text-align: left;
                padding: 5px 0;
                justify-content: flex-start;
                &:hover,
                &:focus-visible {
                    color: var(--game-ink);
                }
                b {
                    flex: none;
                }
            }
        }
        .seats {
            b {
                width: 4em;
            }
            .dead {
                color: var(--ui-muted);
            }
        }
        footer {
            margin-top: 16px;
        }
    }
</style>
