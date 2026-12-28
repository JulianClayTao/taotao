<template>
    <!-- 日期按打开面板时的本机时间生成，跨日续玩仍归开局的那天 -->
    <dialog ref="dialog" class="trial-atlas" @close="emit('close')" aria-labelledby="mission-title">
        <header :style="{ '--landscape': 'url(' + game.panorama + ')' }">
            <div>
                <small>{{ game.name }}　/　{{ game.scene }}</small>
                <h2 id="mission-title">挑战册</h2>
                <p>挑战 {{ stars }} / 18 星　·　每日连胜 {{ streak }} 天</p>
            </div>
            <button class="dismiss" autofocus aria-label="关闭挑战册" @click="dialog.close()"
                >×</button
            >
        </header>

        <!-- 每日记录与常驻记录分别保存，重试不会覆盖较高星级 -->
        <section class="pages">
            <div class="editions">
                <button :aria-pressed="!legend" @click="journeyAction.select(false)"
                    >每日与常驻</button
                >
                <button :aria-pressed="legend" @click="journeyAction.select(true)"
                    >专属 · {{ mode.name }}</button
                >
            </div>

            <!-- 旧战书仍保留原有星级和每日轮换 -->
            <template v-if="!legend">
                <div class="lead">
                    <strong>每日战书</strong>
                    <small>{{ day }}　·　按本地日期轮换</small>
                </div>
                <button class="page daily" :aria-pressed="selected === -1" @click="selected = -1">
                    <span class="seal" aria-hidden="true">
                        <svg viewBox="0 0 44 44">
                            <path d="M7 11h30v22H7zM7 12l15 12 15-12M7 33l12-12m6 0 12 12" />
                            <circle cx="22" cy="24" r="5" />
                        </svg>
                    </span>
                    <span class="title"
                        ><b>{{ today.name }}</b
                        ><small>{{ today.brief }}</small></span
                    >
                    <span class="score">{{ journeyAction.stars(progress.daily[day]) }}</span>
                </button>

                <div class="lead">
                    <strong>常驻挑战</strong>
                    <small>自由选关　·　固定开局</small>
                </div>
            </template>
            <div class="lead" v-else>
                <strong>{{ mode.name }}</strong>
                <small>{{ mode.text }}</small>
            </div>
            <button
                v-for="(item, i) in missions"
                :key="item.name"
                class="page"
                :aria-pressed="selected === i"
                @click="selected = i"
            >
                <span class="seal">0{{ i + 1 }}</span>
                <span class="title"
                    ><b>{{ item.name }}</b
                    ><small>{{ item.brief }}</small></span
                >
                <span class="score">{{ journeyAction.stars(series[i]) }}</span>
            </button>

            <!-- 开始前说明本局的固定要求 -->
            <div class="terms">
                <div
                    ><b>{{ chosen.name }} · {{ levelText[trialLevel(challenge.index)] }}难度</b>
                    <small v-if="best"
                        >挑战 {{ best.attempts }} 次<span v-if="best.stars">
                            · 最佳 {{ best.steps }} 步</span
                        ></small
                    >
                </div>
                <p>★ 赢得对局　 ★★ 全程手动赢得对局</p>
                <p class="target">★★★ 手动获胜且{{ chosen.goal }}</p>
                <small
                    >可用智能提示。代打、托管或悔棋后，获胜最多得一星。重试保留开局，电脑应招可能变化。</small
                >
            </div>
        </section>

        <footer>
            <small>{{
                unfinished ? '开始后将替换当前未完成的对局。' : '成绩和进度保存在本机。'
            }}</small>
            <button class="begin" @click="journeyAction.begin">{{
                selected < 0 ? '开启每日战书' : '挑战 · ' + chosen.name
            }}</button>
        </footer>
    </dialog>
</template>

<script setup>
    import { ref, computed } from 'vue';

    import { levelText } from '@/utils/games/arcadeRecords';
    import {
        localDay,
        dayStreak,
        trialList,
        dailyTrial,
        trialLevel
    } from '@/utils/games/arcadeProgress';

    const props = defineProps({
        game: { type: Object, required: true },
        progress: { type: Object, required: true },
        unfinished: Boolean
    });
    const dialog = ref(null);
    const day = ref(localDay());
    const selected = ref(-1);
    const legend = ref(false);
    const emit = defineEmits(['close', 'start']);
    const mode = computed(() => props.game.modes.find((mode) => mode.id === props.game.legend));
    const series = computed(() =>
        legend.value ? (props.progress.legends ?? {}) : props.progress.scenarios
    );
    const missions = computed(() => trialList(props.game.id, legend.value));
    const daily = computed(() => dailyTrial(props.game.id, day.value));
    const today = computed(() => missions.value[daily.value.index]);
    const challenge = computed(() => {
        if (selected.value === -1) return daily.value;
        if (legend.value) return { index: selected.value, day: '', legend: true };
        return { index: selected.value, day: '' };
    });
    const chosen = computed(() => missions.value[challenge.value.index]);
    const best = computed(() =>
        selected.value === -1 ? props.progress.daily[day.value] : series.value[selected.value]
    );
    const stars = computed(() =>
        [
            ...Object.values(props.progress.scenarios),
            ...Object.values(props.progress.legends ?? {})
        ].reduce((n, item) => n + item.stars, 0)
    );
    const streak = computed(() => dayStreak(props.progress.daily, day.value));

    const journeyAction = {
        select(extra) {
            legend.value = extra;
            selected.value = -1;
            if (extra) {
                const next = missions.value.findIndex((_, i) => series.value[i]?.stars !== 3);
                selected.value = Math.max(0, next);
            }
        },

        open(extra = false) {
            day.value = localDay();
            journeyAction.select(extra);
            dialog.value.showModal();
            dialog.value.querySelector('.pages').scrollTop = 0;
        },

        stars(record) {
            const n = record?.stars ?? 0;
            return '★'.repeat(n) + '☆'.repeat(3 - n);
        },

        begin() {
            dialog.value.close();
            emit('start', { trial: challenge.value });
        }
    };

    defineExpose({ open: journeyAction.open });
</script>

<style scoped lang="scss">
    dialog.trial-atlas {
        margin: auto;
        width: min(535px, 95vw);
        padding: 0;
        max-height: 92dvh;
        border: 1px solid var(--trim);
        border-radius: 10px;
        background: var(--ui-panel);
        color: var(--ui-text);
        box-shadow: 0 20px 90px #010611a6;
        &[open] {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            overflow: hidden;
        }
        &::backdrop {
            background: #040b15bd;
        }
        p,
        h2 {
            margin: 0;
        }
        small {
            font-size: 12px;
            color: var(--ui-muted);
            line-height: 1.45;
        }
        button {
            cursor: pointer;
            border: 1px solid transparent;
            font: inherit;
            color: inherit;
            border-radius: 6px;
            &:focus-visible {
                outline: 2px solid var(--game-ink);
                outline-offset: 1px;
            }
        }
        header,
        footer,
        .lead,
        .terms > div {
            display: flex;
            gap: 8px;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
        }
        header {
            background:
                linear-gradient(90deg, var(--ui-panel), transparent),
                linear-gradient(0deg, var(--ui-panel), transparent 66%),
                var(--landscape) center 24% / cover;
            padding: 20px 22px 14px;
            align-items: flex-start;
            h2 {
                font:
                    700 29px/1.4 'Songti SC',
                    serif;
                letter-spacing: 0.1em;
            }
            p {
                font-size: 13px;
                color: var(--ui-text);
            }
            small {
                color: var(--game-ink);
                letter-spacing: 0.12em;
            }
            .dismiss {
                width: 34px;
                height: 34px;
                font-size: 23px;
                background: var(--ui-raised);
                border-color: var(--ui-line);
            }
        }
        .pages {
            padding: 0 22px;
            overflow: auto;
            scrollbar-color: var(--trim) transparent;
        }
        .editions {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 6px;
            font-size: 13px;
            margin-top: 8px;
            button {
                min-height: 38px;
                background: var(--ui-raised);
                color: var(--ui-muted);
                border-color: var(--ui-line);
                &[aria-pressed='true'] {
                    color: var(--game-ink);
                    background: color-mix(in srgb, var(--game-ink) 8%, var(--ui-panel));
                    border-color: currentColor;
                }
            }
        }
        .lead {
            margin: 14px 0 8px;
            strong {
                font-size: 15px;
            }
        }
        .page {
            display: grid;
            grid-template-columns: 40px 1fr auto;
            align-items: center;
            width: 100%;
            text-align: left;
            gap: 11px;
            background: var(--ui-raised);
            border-color: var(--ui-line);
            padding: 9px 13px;
            margin: 6px 0;
            .seal {
                display: grid;
                place-items: center;
                width: 35px;
                height: 35px;
                color: var(--game-ink);
                font: 600 16px/1 var(--arcade-mono);
                border: 1px solid var(--trim);
                border-radius: 50%;
                svg {
                    fill: none;
                    stroke: currentColor;
                    stroke-width: 1.7;
                    circle {
                        fill: var(--ui-line);
                    }
                }
            }
            .title {
                display: grid;
                gap: 3px;
                font-size: 15px;
            }
            .score {
                letter-spacing: 0.12em;
                color: var(--ui-contact);
            }
            &.daily {
                background: var(--ui-selected);
            }
            &[aria-pressed='true'],
            &:hover {
                border-color: var(--game-ink);
                background: color-mix(in srgb, var(--game-ink) 12%, var(--ui-panel));
                .seal {
                    box-shadow: 0 0 14px var(--trim);
                    border-color: currentColor;
                }
            }
        }
        .terms {
            padding: 12px 2px 6px;
            font-size: 13px;
            line-height: 1.65;
            .target {
                color: var(--ui-contact);
            }
            > div {
                margin-bottom: 6px;
                color: var(--game-ink);
            }
        }
        footer {
            padding: 14px 22px;
            border-top: 1px solid var(--ui-line);
            background: var(--ui-base);
            .begin {
                background: var(--game-ink);
                padding: 9px 14px;
                font-size: 14px;
                font-weight: 700;
                color: var(--ui-on-accent);
                margin-left: auto;
            }
        }
        @media (max-width: 500px), (max-height: 760px) {
            header,
            footer {
                padding: 10px 14px;
            }
            .pages {
                padding: 0 12px;
            }
            .page {
                padding: 7px 8px;
                gap: 6px;
                grid-template-columns: 33px 1fr auto;
                .seal {
                    width: 30px;
                    height: 30px;
                }
                .score {
                    font-size: 13px;
                    letter-spacing: 0;
                }
            }
            .lead {
                margin: 9px 0 6px;
            }
            footer .begin {
                width: 100%;
            }
        }
    }
</style>
