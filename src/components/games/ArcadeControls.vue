<template>
    <!-- 回放占用同一操作区，原局不会响应回放中的操作 -->
    <div class="arcade-controls">
        <div v-if="replay" class="replay-tools">
            <div class="timeline">
                <b>回放</b>
                <input
                    type="range"
                    aria-label="回放进度"
                    :min="0"
                    :max="replay.cursor"
                    :value="frame?.cursor ?? 0"
                    @input="controls.seek($event.target.valueAsNumber)"
                />
                <span>{{ frame?.cursor ?? 0 }} / {{ replay.cursor }} 步</span>
            </div>

            <!-- 跳转时仅重建所选局面 -->
            <div class="transport">
                <button :disabled="!frame?.cursor" @click="controls.seek(0)">开局</button>
                <button :disabled="!frame?.cursor" @click="controls.seek(frame.cursor - 1)"
                    >上一步</button
                >
                <button class="primary" @click="controls.togglePlayback">{{
                    run.playing ? '暂停回放' : '播放'
                }}</button>
                <button :disabled="atEnd" @click="controls.seek(frame.cursor + 1)">下一步</button>
                <button :disabled="atEnd" @click="controls.seek(replay.cursor)">末步</button>
                <button :aria-pressed="prefs.fast" @click="emit('toggle', 'fast')">{{
                    prefs.fast ? '快速' : '常速'
                }}</button>
                <button @click="controls.leaveReplay">退出回放</button>
            </div>

            <!-- 跳到本人落子前的位置，连走两子的两次选择也分别保留 -->
            <div class="transport decisions">
                <button :disabled="previous < 0" @click="controls.seek(previous)">上次我走</button>
                <button :disabled="next < 0" @click="controls.seek(next)">下次我走</button>
                <button
                    :disabled="busy || finished"
                    class="primary"
                    @click="controls.tryMove"
                    title="不影响原谱、存档与战绩"
                    >从这里试走</button
                >
            </div>
        </div>
        <template v-else>
            <!-- 预览与确认均基于当前帧，查看另一项可直接换选 -->
            <div v-if="forecast" class="forecast" aria-live="polite">
                <div
                    ><b>预览 · {{ forecast.label }}</b>
                    <span>{{ forecast.loading ? '正在试算…' : forecast.reason }}</span>
                </div>
                <button @click="controls.dismiss">取消</button>
                <button class="primary" :disabled="forecast.loading" @click="controls.confirm"
                    >确认执行</button
                >
            </div>
            <div v-else class="advice">
                <!-- 选中建议可定位到对应手牌、棋子或目标，代打才会执行 -->
                <button
                    v-if="suggestion"
                    class="coach"
                    :title="'查看建议 · ' + suggestion.label"
                    :disabled="!canAct"
                    @click="emit('locate')"
                >
                    <span class="spark" aria-hidden="true">✦</span>
                    <strong>建议 {{ suggestion.label }}</strong>
                    <span class="reason">{{ suggestion.reason }}</span>
                </button>
                <div v-else class="note" role="status">{{ note }}</div>
                <button
                    class="preview"
                    :aria-pressed="prefs.preview"
                    :disabled="finished"
                    title="开启后先查看行动效果，再次点选或确认才执行"
                    @click="emit('toggle', 'preview')"
                    ><svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M2 12q10-15 20 0-10 15-20 0Z" />
                        <circle cx="12" cy="12" r="3" /></svg
                    >行动预览</button
                >
            </div>

            <!-- 提示、接管与棋谱控制 -->
            <div
                class="switches"
                :class="{ social: !boardGame }"
                role="group"
                aria-label="单机对局控制"
            >
                <button :aria-pressed="prefs.hints" class="hints" @click="emit('toggle', 'hints')">
                    <svg viewBox="0 0 24 24">
                        <path d="M9 18v-2a7 7 0 1 1 6 0v2z M10 22h4 M12 6v3 M10 11l2 2 2-2" />
                    </svg>
                    智能提示
                </button>
                <button :disabled="!canAct || !!forecast" @click="controls.assist">
                    <svg viewBox="0 0 24 24"><path d="m6 5 10 7-10 7z M19 5v14" /></svg>
                    代打一步
                </button>
                <button
                    :aria-pressed="run.auto"
                    :disabled="!run.auto && (finished || run.paused)"
                    class="auto"
                    @click="controls.toggleAuto"
                >
                    <svg viewBox="0 0 24 24">
                        <path
                            d="M12 3v4 M4 11H2m20 0h-2M8 12v1m8-1v1M4 9q0-2 2-2h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2z"
                        />
                    </svg>
                    {{ run.auto ? '立即接管' : '自动托管' }}
                </button>
                <button
                    :disabled="finished"
                    :aria-pressed="run.paused"
                    @click="controls.togglePause"
                >
                    <svg viewBox="0 0 24 24">
                        <path :d="run.paused ? 'm6 4 13 8-13 8z' : 'M8 5v14m8-14v14'" />
                    </svg>
                    {{ run.paused ? '继续' : '暂停' }}
                </button>
                <button :aria-pressed="prefs.fast" @click="emit('toggle', 'fast')">
                    <svg viewBox="0 0 24 24"><path d="m3 5 8 7-8 7z M13 5l8 7-8 7z" /></svg>
                    快速
                </button>
                <template v-if="boardGame">
                    <button :disabled="busy || !frame?.canUndo" @click="controls.navigate('undo')">
                        <svg viewBox="0 0 24 24"><path d="m9 4-6 6 6 6M4 10h9q8 0 8 9" /></svg>
                        悔棋
                    </button>
                    <button :disabled="busy || !frame?.canRedo" @click="controls.navigate('redo')">
                        <svg viewBox="0 0 24 24"><path d="m15 4 6 6-6 6m5-6h-9q-8 0-8 9" /></svg>
                        重做
                    </button>
                </template>
                <button v-if="practice" @click="controls.endPractice()">原谱</button>
                <button
                    v-else
                    :disabled="!frame?.cursor || run.pending"
                    @click="controls.watchRecord()"
                >
                    <svg viewBox="0 0 24 24">
                        <path d="M3 4v6h6 M3 10a9 9 0 1 1 2 8 M12 7v5l3 2" />
                    </svg>
                    回放
                </button>
                <button :aria-pressed="prefs.sound" @click="emit('toggle', 'sound')">
                    <svg viewBox="0 0 24 24">
                        <path d="M3 9h4l5-5v16l-5-5H3z" />
                        <path
                            :d="prefs.sound ? 'M16 8q4 4 0 8m3-11q6 7 0 14' : 'm16 9 6 6m0-6-6 6'"
                        />
                    </svg>
                    音效
                </button>
            </div>
        </template>
        <p v-if="warning" role="alert">{{ warning }}</p>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import { findDecision } from '@/utils/games/matchReview';

    const props = defineProps({
        controls: { type: Object, required: true },
        prefs: { type: Object, required: true },
        run: { type: Object, required: true },
        boardGame: Boolean,
        canAct: Boolean,
        busy: Boolean,
        replay: Object,
        practice: Object,
        frame: Object,
        suggestion: Object,
        forecast: Object,
        warning: String
    });
    const emit = defineEmits(['locate', 'toggle']);
    const finished = computed(
        () => !props.frame || !!props.frame.snapshot.result || !!props.run.error
    );
    const atEnd = computed(() => !props.frame || props.frame.cursor >= props.replay.cursor);
    const previous = computed(() => {
        if (!props.replay || !props.frame) return -1;
        return findDecision(props.replay, props.frame.cursor - 1, -1);
    });
    const next = computed(() => {
        if (!props.replay || !props.frame) return -1;
        return findDecision(props.replay, props.frame.cursor + 1, 1);
    });
    const note = computed(() => {
        const { frame, run, prefs } = props;
        if (run.error) return run.error;
        if (run.paused) return run.returning ? '已找回本机存档' : '对局已暂停';
        if (!frame) return '正在布置牌桌…';
        if (props.practice && frame.snapshot.result) return '试走结束，已保留原局。';
        if (frame.snapshot.result) return '本局结束，可查看结算详情或逐步回放。';
        if (run.animating) return '正在结算本次行动…';
        if (run.auto) return '自动托管中，点击「立即接管」恢复手动。';
        if (frame.snapshot.turn !== 0) return frame.snapshot.status;
        if (run.pending) return '正在执行…';
        if (prefs.hints) return '轮到你了，正在分析局面…';
        return '轮到你了 · ' + frame.snapshot.status;
    });
</script>

<style scoped lang="scss">
    .arcade-controls {
        container-type: inline-size;
        position: relative;
        flex: none;
        z-index: 2;
        background: var(--ui-panel);
        border-top: 1px solid var(--trim);
        padding: 8px 12px 11px;
        color: var(--ui-text);
        font-size: 13px;
        button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            border: 1px solid var(--ui-line);
            border-radius: min(8px, var(--radius));
            min-height: 38px;
            padding: 5px 8px;
            color: var(--ui-text);
            background: var(--ui-raised);
            font: inherit;
            cursor: pointer;
            &:hover:not(:disabled),
            &:focus-visible {
                border-color: var(--game-ink);
                color: var(--game-ink);
            }
            &[aria-pressed='true'] {
                background: color-mix(in srgb, var(--game-ink) 10%, var(--ui-panel));
                border-color: var(--trim);
                color: var(--game-ink);
            }
            &:disabled {
                opacity: 0.44;
                cursor: default;
            }
            &.primary,
            &.auto[aria-pressed='true'] {
                background: var(--game-ink);
                border-color: transparent;
                color: var(--ui-on-accent);
                font-weight: 700;
                &:hover:not(:disabled) {
                    color: var(--ui-on-accent);
                    filter: brightness(1.12);
                }
            }
            &.hints[aria-pressed='true'] {
                color: var(--ui-contact);
                border-color: var(--ui-line);
                background: var(--ui-selected);
            }
            svg {
                width: 16px;
                height: 16px;
                stroke: currentColor;
                stroke-width: 1.85;
                fill: none;
                stroke-linecap: round;
                stroke-linejoin: round;
            }
        }
        .coach,
        .note,
        .timeline {
            display: flex;
            width: 100%;
            min-height: 34px;
            padding: 3px 4px;
            gap: 10px;
            align-items: center;
            color: var(--ui-muted);
            margin-bottom: 6px;
            line-height: 1.5;
        }
        .advice,
        .forecast {
            display: flex;
            align-items: center;
            margin-bottom: 6px;
            gap: 6px;
            .note,
            .coach {
                margin: 0;
                flex: 1;
                min-width: 0;
            }
            .preview {
                min-height: 31px;
                font-size: 12px;
                white-space: nowrap;
                svg {
                    width: 14px;
                    height: 14px;
                }
            }
        }
        .forecast {
            flex-wrap: wrap;
            border-left: 2px solid var(--game-ink);
            padding: 5px 8px;
            background: color-mix(in srgb, var(--game-ink) 6%, transparent);
            div {
                flex: 1 1 210px;
                overflow-wrap: anywhere;
                line-height: 1.5;
                b {
                    color: var(--game-ink);
                    margin-right: 8px;
                }
            }
        }
        .coach {
            justify-content: flex-start;
            text-align: left;
            border-color: transparent;
            background: linear-gradient(90deg, var(--ui-selected), transparent 75%);
            &:disabled {
                opacity: 1;
            }
            .spark,
            strong {
                color: var(--ui-contact);
                flex-shrink: 0;
                max-width: 55%;
                overflow-wrap: anywhere;
            }
            .spark {
                margin-left: 4px;
                font-size: 19px;
            }
        }
        .timeline {
            font-variant-numeric: tabular-nums;
            b {
                color: var(--game-ink);
            }
            input {
                flex: 1;
                min-width: 40px;
                cursor: pointer;
                accent-color: var(--game-ink);
            }
        }
        .decisions {
            border-top: 1px solid var(--ui-line);
            padding-top: 6px;
            margin-top: 6px;
        }
        .transport,
        .switches {
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
            button {
                flex: 1 0 auto;
                white-space: nowrap;
            }
        }
        p {
            margin: 6px 0 0;
            color: var(--ui-contact);
        }
        @container (max-width: 740px) {
            .switches button {
                gap: 3px;
                padding-inline: 6px;
                svg {
                    display: none;
                }
            }
        }
        @container (max-width: 550px) {
            .switches,
            .transport {
                gap: 4px;
                button {
                    padding: 4px 6px;
                    font-size: 12px;
                }
            }
            .coach {
                gap: 0 6px;
                flex-wrap: wrap;
                font-size: 12px;
                .spark {
                    display: none;
                }
                strong {
                    max-width: 100%;
                }
                .reason {
                    flex: 1 1 160px;
                }
            }
        }
        @container (max-width: 464px) {
            .advice .preview {
                padding-inline: 4px;
                svg {
                    display: none;
                }
            }
            .forecast div {
                flex-basis: 100%;
            }
            .forecast button {
                flex: 1;
            }
            .switches {
                display: grid;
                grid-template-columns: repeat(20, minmax(0, 1fr));
                button {
                    padding-inline: 1px;
                    grid-column: span 5;
                    &:nth-child(-n + 5) {
                        grid-column: span 4;
                    }
                }
                &.social {
                    grid-template-columns: repeat(12, minmax(0, 1fr));
                    button {
                        grid-column: span 3;
                        &:nth-child(-n + 3) {
                            grid-column: span 4;
                        }
                    }
                }
            }
        }
        @container (max-width: 310px) {
            .switches:not(.social) {
                grid-template-columns: repeat(3, minmax(0, 1.64fr)) repeat(2, minmax(0, 1fr));
                button {
                    grid-column: auto;
                    min-height: 37px;
                    &:last-child {
                        grid-column: span 2;
                    }
                }
            }
        }
    }
</style>
