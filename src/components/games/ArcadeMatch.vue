<template>
    <!-- 每个游戏按各自的操作顺序排布战场与控制台 -->
    <section
        class="arcade-match"
        @pointerdown.capture="controls.enableSound"
        @keydown.capture="controls.enableSound"
        @keydown.esc="controls.dismiss"
        :class="[
            'layout-' + game.id,
            { expanded: snapshot?.four || snapshot?.cols >= 13 || (social && snapshot?.cols >= 8) },
            { scenic: !prefs.studio, siege: !!snapshot?.siege },
            { tallied: !!snapshot?.tally, deploying: !!snapshot?.preparing },
            { upright: snapshot?.rotated && upright },
            { daylight: game.id === 'werewolf' && snapshot && !snapshot.night }
        ]"
        :style="{
            '--game-ink': game.id === 'kingdoms' ? 'var(--ui-accent)' : game.accent,
            '--scene-art': 'url(' + (prefs.studio ? game.backdrop || game.art : game.panorama) + ')'
        }"
    >
        <header class="match-banner">
            <img v-if="game.id === 'kingdoms'" class="banner-cover" :src="game.art" alt="" />
            <div class="banner-art" aria-hidden="true"></div>
            <div class="banner-title"
                ><small>{{ game.en }}</small
                ><h1>{{ game.name }}</h1
                ><p>{{ snapshot?.edition || game.edition }}</p></div
            >
            <div class="scene-choices">
                <button
                    v-if="!replay && !practice"
                    class="daily-trial"
                    @click="matchAction.journey"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 6h16v13H4zM4 7l8 6 8-6M4 19l6-7m4 0 6 7" />
                    </svg>
                    每日战书
                </button>
                <button
                    class="change-scene"
                    @click="matchAction.toggle('studio')"
                    :title="prefs.studio ? '切换到' + game.scene : '切换到街机房'"
                    :aria-label="prefs.studio ? '切换到' + game.scene : '切换到街机房'"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M2 19 9 6l6 13ZM13.5 15l3.5-6 5 10h-7" />
                        <circle cx="17" cy="5" r="2" />
                    </svg>
                    {{ prefs.studio ? '街机房' : game.scene }}
                </button>
            </div>
            <div class="menu">
                <template v-if="practice">
                    <button @click="matchAction.rules" :aria-expanded="state.rules">规则</button>
                    <button @click="controls.endPractice(true)">重新试走</button>
                    <button @click="controls.endPractice()">返回原谱</button>
                </template>
                <template v-else-if="!replay">
                    <span v-if="record?.trial" class="level-lock"
                        >{{ levelText[trialLevel(record.trial.index)] }}难度</span
                    >
                    <OpponentLevel v-else v-model="prefs.difficulty" />
                    <button @click="matchAction.rules" :aria-expanded="state.rules">规则</button>
                    <button @click="matchAction.history()">战绩</button>
                    <button @click="matchAction.restart">{{
                        game.id === 'kingdoms' ? '点将开局' : '玩法设置'
                    }}</button>
                </template>
                <button v-else @click="controls.leaveReplay">返回对局</button>
            </div>
        </header>

        <!-- 对局视窗与单机控制条 -->
        <section class="arena" :aria-label="game.name + '对局'">
            <div class="playfield">
                <div class="arena-bar">
                    <span>{{ tableTitle }}</span>
                    <span v-if="clocks" class="clocks" aria-label="对局用时">
                        <b
                            v-for="(time, i) in clocks"
                            :key="i"
                            :class="{
                                running: snapshot.turn === i && !result,
                                urgent: time <= 10000
                            }"
                            >{{ i ? '电脑' : '你' }} {{ matchAction.time(time) }}</b
                        >
                    </span>
                    <b v-else-if="quickScore" class="quick-score">
                        <em v-if="run.auto">托管中</em>
                        {{ quickScore }}
                    </b>
                    <b v-else-if="run.auto" class="auto-light">托管中</b>
                    <b v-else-if="frame && !shelf.warning && !replay && !practice">{{
                        result ? '已结算' : '已自动保存'
                    }}</b>
                    <b v-if="!clocks">{{ roundText }}</b>
                </div>
                <GameTable
                    v-if="snapshot"
                    ref="tableView"
                    :key="tableFrame.rotated ? 'sideways' : 'normal'"
                    :game="game"
                    :snapshot="tableFrame"
                    :targets="choices.targets"
                    :inspection="state.inspection"
                    :selected="state.source"
                    :playable="choices.hand"
                    :cue="cue"
                    :suggestion="activeGuide"
                    :fast="prefs.fast"
                    :flat="prefs.flat"
                    :studio="prefs.studio"
                    @switch="matchAction.toggle('flat')"
                    :moment="frame?.moment"
                    :animate="frame?.type === 'play' || (!!replay && run.playing)"
                    @ready="state.sceneReady = $event"
                    @card="inputAction.handCard"
                    @pick="inputAction.pick"
                    @seats="(points) => (seatPoints = points)"
                />
                <KingdomEffects
                    v-if="game.id === 'kingdoms' && snapshot"
                    :key="frame.revision + '-' + run.animating"
                    :snapshot="kingdomView"
                    :seats="seatPoints"
                    :rendered="state.sceneReady"
                    @cue="controls.finishCue"
                />
                <!-- 关键动作在桌边短暂亮起，不挡住点击区域 -->
                <StrategyReveal
                    v-if="revealedPlan"
                    :key="'plan-' + frame.revision"
                    :result="revealedPlan"
                />
                <div
                    v-else-if="impact"
                    :key="'impact-' + frame.revision"
                    class="impact"
                    :class="game.id"
                    aria-hidden="true"
                >
                    <span><MoveEmblem :game="game.id" :name="impact" />{{ impactTitle }}</span>
                </div>
                <div v-if="state.notice" class="event-caption warning" role="status">{{
                    state.notice
                }}</div>
                <div v-else-if="state.inspection" class="event-caption" role="status">{{
                    state.inspection.label
                }}</div>
                <div
                    v-else-if="snapshot?.event"
                    :key="snapshot.event.serial"
                    class="event-caption"
                    >{{ snapshot.event.text }}</div
                >

                <!-- 续玩、暂停及异常恢复不会覆盖原存档 -->
                <div v-if="run.error" class="cover">
                    <div class="result-box" role="alert">
                        <strong>暂时无法继续</strong>
                        <p>{{ run.error }}</p>
                        <button @click="controls.retry">重新载入</button>
                        <button v-if="practice" @click="controls.endPractice()">返回原谱</button>
                        <button v-else-if="replay" @click="controls.leaveReplay">退出回放</button>
                        <button v-else @click="matchAction.restart">重新开局</button>
                    </div>
                </div>
                <div v-else-if="run.paused" class="cover">
                    <div class="result-box">
                        <small
                            >{{ snapshot?.edition || game.name }} ·
                            {{ frame?.cursor ?? 0 }} 步</small
                        >
                        <strong>{{ run.returning ? '发现未完对局' : '已暂停' }}</strong>
                        <p>{{ snapshot?.info || '正在恢复局面…' }}</p>
                        <button class="primary" :disabled="!snapshot" @click="controls.togglePause"
                            >继续对局</button
                        >
                    </div>
                </div>

                <!-- 结算可收起，方便检查终盘 -->
                <template v-else-if="result && !run.animating && !replay">
                    <div
                        v-if="!state.finalBoard"
                        class="finish"
                        :class="[snapshot.outcome, { delayed: impact }]"
                    >
                        <div class="rays" aria-hidden="true"
                            ><i v-for="i in 18" :key="i" :style="{ '--i': i }"></i
                        ></div>
                        <div class="result-box" role="status">
                            <div class="result-heading">
                                <MoveEmblem
                                    :game="game.id"
                                    :name="frame.moment || snapshot.event?.effect || '终局'"
                                />
                                <div>
                                    <small
                                        >{{ snapshot.edition || game.name }} ·
                                        {{ frame.cursor }} 步</small
                                    >
                                    <strong>{{ resultHeading }}</strong>
                                </div>
                            </div>
                            <p>{{ result }}</p>
                            <p v-if="practice">试走结束 · 不计入战绩和挑战</p>
                            <div v-else-if="settlement?.award" class="award">
                                <b
                                    >{{ settlement.award.name }}　{{
                                        '★'.repeat(settlement.award.stars)
                                    }}{{ '☆'.repeat(3 - settlement.award.stars) }}</b
                                >
                                <p
                                    >{{ settlement.award.goalMet ? '已达成' : '未达成' }} ·
                                    {{ settlement.award.goal }}</p
                                >
                                <p v-if="!settlement.award.clean && settlement.award.stars"
                                    >代打、托管或悔棋后最多一星</p
                                >
                            </div>
                            <div v-if="practice" class="result-actions">
                                <button class="primary" @click="controls.endPractice(true)"
                                    >再试一次</button
                                >
                                <button @click="controls.endPractice()">回到起点</button>
                                <button @click="state.finalBoard = true">查看终盘</button>
                            </div>
                            <div v-else class="result-actions">
                                <button
                                    title="回看关键步骤，或从当时的选择试走"
                                    @click="matchAction.history(settlement)"
                                    >结算详情</button
                                >
                                <button @click="controls.watchRecord()">对局回放</button>
                                <button @click="state.finalBoard = true">查看终盘</button>
                                <button :class="{ primary: !canNext }" @click="matchAction.start">{{
                                    retryLabel
                                }}</button>
                                <button v-if="record.trial" @click="matchAction.journey"
                                    >挑战册</button
                                >
                                <button v-if="isPuzzle" @click="matchAction.restart">选关</button>
                                <button v-if="canNext" class="primary" @click="matchAction.next"
                                    >下一关</button
                                >
                            </div>
                        </div>
                    </div>
                    <button v-else class="show-result" @click="state.finalBoard = false"
                        >查看结算</button
                    >
                </template>
            </div>

            <ArcadeControls
                :controls="controls"
                :prefs="prefs"
                :run="run"
                :board-game="!social"
                :can-act="canAct"
                :busy="busy"
                :frame="frame"
                :replay="replay"
                :practice="practice"
                :forecast="canAct ? forecast : null"
                :suggestion="suggestion"
                :warning="shelf.warning"
                @toggle="matchAction.toggle"
                @locate="inputAction.locate"
            />
        </section>

        <!-- 当前身份、轮次和私有提示 -->
        <aside class="situation"
            ><small>{{ social ? '席位情报' : '对局状态' }}</small
            ><h2 aria-live="polite">{{ run.error || snapshot?.status || '正在开局…' }}</h2
            ><b>{{ snapshot?.info }}</b>
            <MatchObjective
                v-if="snapshot"
                :snapshot="snapshot"
                :trial="practice ? null : record?.trial"
                :progress="trialProgress"
                :game="game"
                :fast="prefs.fast"
            />
            <details v-if="snapshot?.siege && snapshot.skillText" class="own-skill">
                <summary>武将技能 · {{ snapshot.objective }}</summary>
                <p>{{ snapshot.skillText }}</p>
            </details>
            <p v-else-if="snapshot?.skillText">{{ snapshot.skillText }}</p
            ><p
                v-if="
                    game.id !== 'kingdoms' &&
                    !(game.id === 'go' && (snapshot?.tally || snapshot?.mobility))
                "
                >{{ snapshot?.detail }}</p
            >
            <p
                v-if="
                    game.id === 'kingdoms' &&
                    !snapshot?.siege &&
                    !snapshot?.strategy &&
                    snapshot?.objective
                "
                >{{ snapshot.objective }}</p
            >
            <p v-if="snapshot?.revealed?.length"
                >五谷明牌 · {{ snapshot.revealed.join('　') }}</p
            ></aside
        >

        <!-- 手牌、议事选项或棋盘命令 -->
        <section class="commands">
            <div class="panel-head"
                ><h3>{{ commandTitle }}</h3>
                <button v-if="snapshot?.rotated" @click="upright = !upright">{{
                    upright ? '切换横盘' : '切换竖盘'
                }}</button>
                <button
                    v-if="state.source !== null || state.focus !== null"
                    @click="inputAction.clear"
                    >取消选择</button
                ></div
            >
            <p v-if="practice" class="objective"
                >从原谱第 {{ practice.origin }} 步试走 · 不影响存档和战绩
                <template v-if="frame?.practice?.original"
                    ><br />原走法 · {{ frame.practice.original }}</template
                >
            </p>
            <p v-if="snapshot?.objective && game.id !== 'kingdoms'" class="objective">{{
                snapshot.objective
            }}</p>

            <!-- 桌牌支持直接点选，紧凑的列表也可用键盘操作或在无 WebGL 时使用 -->
            <select
                v-if="game.id === 'kingdoms' && snapshot?.hand.length && !issuing"
                class="hand-picker"
                aria-label="选择手牌"
                :disabled="!canAct"
                :value="choices.selectedHand"
                @change="inputAction.source($event.target.value || null)"
            >
                <option value="">手牌（{{ snapshot.hand.length }}）</option>
                <option
                    v-for="card in snapshot.hand"
                    :key="card.id"
                    :value="card.source"
                    :disabled="
                        busy ||
                        !!result ||
                        snapshot.turn !== 0 ||
                        !choices.hand.includes(card.source)
                    "
                    >{{ card.source === suggestion?.source ? '★ ' : '' }}{{ card.source }}</option
                >
            </select>

            <!-- 响应、发动技能、选择目标和结束出牌共用当前行动列表 -->
            <div class="command-options">
                <div v-if="replay" class="review-step">
                    <p>{{ frame?.caption || '正在还原对局…' }}</p>
                    <select
                        v-if="moments.length"
                        aria-label="跳转关键步骤"
                        :value="frame?.moment ? frame.cursor : ''"
                        @change="controls.seek(Number($event.target.value))"
                    >
                        <option value="" disabled>跳转关键步骤</option>
                        <option v-for="item in moments" :key="item.cursor" :value="item.cursor">
                            第 {{ item.cursor }} 步 · {{ item.moment }}
                        </option>
                    </select>
                </div>
                <p v-else-if="!canAct">{{ waitingText }}</p>
                <template v-else>
                    <div v-if="choices.commandSources.length" class="hand"
                        ><button
                            v-for="card in choices.commandSources"
                            :key="card"
                            :class="{
                                current: card === state.source,
                                suggested: card === suggestion?.source
                            }"
                            @click="inputAction.source(card)"
                            >{{ card }}</button
                        ></div
                    >
                    <p v-if="hint">{{ hint }}</p>
                    <!-- 狼人可在同一组席位上选择两种说法 -->
                    <PatrolClaim
                        v-if="claims.length"
                        :key="frame.revision"
                        :choices="claims"
                        :focus="state.focus"
                        :board="snapshot.board"
                        :suggestion="suggestion"
                        :selected="activeGuide?.index"
                        @change="controls.dismiss"
                        @play="controls.play"
                    />
                    <div v-if="actions.length" class="action-list" :class="{ orders: issuing }"
                        ><button
                            v-for="a in actions"
                            :key="a.index"
                            :class="{ suggested: a.index === activeGuide?.index }"
                            @click="controls.play(a.index)"
                            :title="a.order ? a.label : undefined"
                            :aria-label="
                                seatMarks?.[a.target]
                                    ? a.label + ' · 私记 ' + seatMarks[a.target]
                                    : a.label
                            "
                        >
                            <template v-if="a.order">
                                <span
                                    ><MoveEmblem
                                        v-if="snapshot.strategy"
                                        :game="game.id"
                                        :name="a.order.name"
                                    />{{ a.order.name
                                    }}<template v-if="a.order.name === '列盾'">
                                        · {{ snapshot.board[a.target].label }}</template
                                    ></span
                                >
                                <small>{{ a.order.description }}</small>
                            </template>
                            <template v-else
                                >{{ a.label
                                }}<small v-if="seatMarks?.[a.target]" class="ballot-note">{{
                                    seatMarks[a.target]
                                }}</small></template
                            >
                        </button></div
                    >
                    <details v-if="!social && options.length" class="keyboard"
                        ><summary>键盘选点</summary
                        ><label
                            >合法行动<select
                                v-model.number="state.option"
                                @change="controls.dismiss"
                                ><option v-for="a in options" :key="a.index" :value="a.index">{{
                                    a.label
                                }}</option></select
                            ></label
                        ><button @click="controls.play(state.option)">执行</button></details
                    >
                </template>
            </div>
        </section>

        <!-- 棋谱或发言时间线 -->
        <aside class="chronicle">
            <div class="log-head">
                <h3>{{ game.log }}</h3>
                <button v-if="social && snapshot" @click="matchAction.intel">{{
                    game.id === 'kingdoms' ? '武将情报' : '票型与查验'
                }}</button>
            </div>
            <ol v-if="snapshot?.history.length">
                <li v-for="(entry, i) in snapshot.history.slice(0, social ? 60 : 12)" :key="i">{{
                    entry
                }}</li>
            </ol>
            <p v-else>等待首手</p>
        </aside>

        <!-- 在当前回放进度查看已知信息，冻结时不推进下一条记录 -->
        <dialog v-if="social" ref="intelDialog" class="seat-dialog" @close="matchAction.closeIntel">
            <SeatIntel
                v-if="state.intel && snapshot"
                :snapshot="snapshot"
                :kingdom="game.id === 'kingdoms'"
                :marks="seatMarks"
                @mark="matchAction.mark"
                @close="intelDialog.close()"
            />
        </dialog>

        <!-- 规则、历史和重开期间冻结对局 -->
        <ArcadeJourney
            ref="journeyDialog"
            :game="game"
            :progress="shelf.progress"
            :unfinished="!!shelf.current?.cursor || shelf.damaged"
            @start="controls.start"
            @close="run.modal = false"
        />
        <ArcadeHistory
            :game="game"
            ref="historyDialog"
            :shelf="shelf"
            :name="game.name"
            @close="run.modal = false"
            @play="controls.watchRecord"
        />
        <dialog ref="dialog" class="rules-dialog" @close="matchAction.closeRules">
            <h2>{{ game.name }} · {{ snapshot?.edition || game.edition }}</h2>
            <p>{{ guide.intro }}</p>
            <details open>
                <summary>本桌规则</summary>
                <p v-for="[title, text] in guide.rows" :key="title"
                    ><b>{{ title }}</b
                    >{{ text }}</p
                >
            </details>
            <details>
                <summary>提示、托管与续玩</summary>
                <p
                    >金色标记是建议行动，点击建议可以定位。选中棋子、手牌或议席后，提示会跟随选择调整。</p
                >
                <p
                    >代打只执行一步。自动托管可以随时接管，快速模式会缩短等待和演出时间。点击暂停可以暂时离开。</p
                >
                <p v-if="!social"
                    >悔棋回到你上一次行动前，重做恢复原来的应手。改走其他招法后会清除后续旧棋谱。</p
                >
                <p
                    >每款游戏各保留一局本机进度。回放支持逐步查看和跳转关键步骤，不会替换进度或重复计分。</p
                >
            </details>
            <template v-if="game.id === 'kingdoms'">
                <SkillPreview v-if="state.rules" />
                <details
                    ><summary>武将图鉴 · {{ generals.length }} 将</summary>
                    <div v-for="[name, skills] in generals" :key="name">
                        <h3>{{ name }}</h3>
                        <p v-for="skill in skills.split(' ')" :key="skill"
                            >{{ skill }} · {{ skillRules[skill] }}</p
                        >
                    </div>
                </details>
                <details
                    ><summary>本局卡牌 · {{ cardRules.length }} 种</summary
                    ><p v-for="[name, rule] in cardRules" :key="name"
                        ><b>{{ name }}</b
                        >　{{ rule }}</p
                    ></details
                > </template
            ><button @click="dialog.close()">回到对局</button></dialog
        >
        <GameSetup
            ref="restartDialog"
            :game="game"
            :cleared="shelf.cleared"
            @legend="journeyDialog.open(true)"
            :unfinished="!!shelf.current || shelf.damaged"
            @start="controls.start"
            @close="run.modal = false"
        />
    </section>
</template>

<script setup>
    import { ref, watch, computed, reactive, onMounted, shallowRef, onBeforeUnmount } from 'vue';

    import GameSetup from './GameSetup.vue';
    import GameTable from './GameTable.vue';
    import SeatIntel from './SeatIntel.vue';
    import MoveEmblem from './MoveEmblem.vue';
    import PatrolClaim from './PatrolClaim.vue';
    import SkillPreview from './SkillPreview.vue';
    import ArcadeHistory from './ArcadeHistory.vue';
    import ArcadeJourney from './ArcadeJourney.vue';
    import OpponentLevel from './OpponentLevel.vue';
    import ArcadeControls from './ArcadeControls.vue';
    import KingdomEffects from './KingdomEffects.vue';
    import MatchObjective from './MatchObjective.vue';
    import StrategyReveal from './StrategyReveal.vue';

    import { challenges } from '@/config/arcadeModes';
    import { armyDeck, generals } from '@/config/kingdomsArmy';
    import { cardRule, skillRules } from '@/config/kingdomsDeck';
    import { useArcadeSession } from '@/hooks/useArcadeSession';
    import { matchGuide } from '@/utils/games/matchGuide';
    import {
        tableChoices,
        actionTargets,
        inspectStones,
        tableInstruction
    } from '@/utils/games/tableInput';
    import { replayMoments } from '@/utils/games/matchReview';
    import { levelText, outcomeText, saveLibrary } from '@/utils/games/arcadeRecords';
    import { trialList, trialLevel, trialTarget } from '@/utils/games/arcadeProgress';

    const props = defineProps({ game: { type: Object, required: true } });
    const state = reactive({
        source: null,
        focus: null,
        inspection: null,
        option: 0,
        notice: '',
        sceneReady: false,
        rules: false,
        intel: false,
        finalBoard: false
    });
    const {
        run,
        shelf,
        prefs,
        frame,
        forecast,
        snapshot,
        suggestion,
        busy,
        canAct,
        replay,
        practice,
        settlement,
        clocks,
        cue,
        controls
    } = useArcadeSession(props.game.id, state);
    const seatPoints = shallowRef([]);
    const tableView = ref(null);
    const dialog = ref(null);
    const restartDialog = ref(null);
    const journeyDialog = ref(null);
    const historyDialog = ref(null);
    const intelDialog = ref(null);
    const phone =
        props.game.id === 'junqi'
            ? matchMedia('(max-width: 560px) and (orientation: portrait)')
            : null;
    const upright = ref(!!phone?.matches);
    let warningTimer;
    // 只调整棋台的展示方向，存档、交互和 Worker 始终使用同一组站号。
    const tableFrame = computed(() => {
        const frame = snapshot.value;
        if (frame?.rotated && upright.value) return { ...frame, rotated: false };
        return frame;
    });
    const activeGuide = computed(() =>
        canAct.value ? (forecast.value ?? suggestion.value) : suggestion.value
    );
    const record = computed(() => replay.value ?? frame.value?.record ?? shelf.current);
    const seatMarks = computed(() => {
        if (props.game.id !== 'werewolf' || replay.value || practice.value || !shelf.current)
            return null;
        return shelf.marks;
    });
    const trialProgress = computed(() => {
        const current = record.value;
        if (practice.value || !current?.trial || !snapshot.value) return null;
        const cursor = frame.value.cursor;
        const target = trialTarget(current, snapshot.value, cursor);
        const assisted = current.steps.slice(0, cursor).some((step) => step.by === 'assist');
        const capped = !replay.value && (assisted || !!current.rewinds);
        return { ...target, capped };
    });
    const setup = computed(() => record.value?.setup ?? {});
    const guide = computed(() => matchGuide(props.game, setup.value));
    const isPuzzle = computed(() => setup.value.variant === 'challenge');
    const retryLabel = computed(() => {
        if (record.value?.trial) return '重试战书';
        return isPuzzle.value ? '重试本题' : '再来一局';
    });
    const resultHeading = computed(() => {
        const outcome = snapshot.value?.outcome;
        if (isPuzzle.value) return outcome === 'win' ? '挑战成功' : '再试一次';
        return outcomeText[outcome];
    });
    const canNext = computed(() => {
        if (snapshot.value?.outcome !== 'win') return false;
        const trial = record.value?.trial;
        if (trial && !trial.day)
            return trial.index + 1 < trialList(props.game.id, trial.legend).length;
        return (
            isPuzzle.value && (setup.value.challenge ?? 0) + 1 < challenges[props.game.id].length
        );
    });
    const options = computed(() => frame.value?.options ?? []);
    const kingdomView = computed(() => {
        if (run.animating) return snapshot.value;
        return { ...snapshot.value, cues: [] };
    });
    const social = computed(() => props.game.social);
    const cardRules = computed(() => {
        const names = new Set(armyDeck(snapshot.value?.mode).map((card) => card.name));
        return Array.from(names, (name) => [name, cardRule(name)]);
    });
    const tableTitle = computed(() => {
        if (practice.value) return '试走 · 原谱第 ' + practice.value.origin + ' 步';
        if (replay.value) return '回放 · ' + (frame.value?.cursor ?? 0) + ' 步';
        const edition = snapshot.value?.edition || props.game.edition;
        if (snapshot.value?.playerRole) return edition + ' · ' + snapshot.value.playerRole;
        return edition;
    });
    const result = computed(() => snapshot.value?.result);
    const impact = computed(() => {
        if (prefs.fast) return '';
        if (
            props.game.id === 'kingdoms' &&
            !['列盾', '运粮', '借风', '盾守', '破釜', '同策', '调粮', '固守', '破军'].includes(
                frame.value?.moment
            )
        )
            return '';
        if (frame.value?.type !== 'play' && !run.playing) return '';
        return frame.value?.moment;
    });
    const revealedPlan = computed(() => {
        if (!snapshot.value?.strategy || !impact.value) return null;
        return snapshot.value.strategy.history[0];
    });
    const impactTitle = computed(() => {
        const current = snapshot.value;
        if (impact.value === '封气') return '封住 ' + current.sealed.length + ' 点';
        if (impact.value === '破阵' || impact.value === '潜入')
            return (
                impact.value +
                ' · ' +
                current.tally.scores[current.board[current.event.at].side] +
                '/' +
                current.tally.goal
            );
        if (impact.value === '揭棋' && current.reveal)
            return current.reveal.from + ' → ' + current.reveal.label;
        if (impact.value === '夹珠' || impact.value === '连夹')
            return impact.value + ' × ' + current.captured.length / 2;
        if (impact.value === '抢提' || impact.value === '提子')
            return impact.value + ' ' + current.captured.length;
        return impact.value;
    });
    const quickScore = computed(() => {
        const { tally, siege, exiles, board, patrol, strategy, left, mobility } =
            snapshot.value ?? {};
        if (strategy) return '第 ' + strategy.round + ' 轮斗策';
        if (left) return '本手余 ' + left + ' 子';
        if (mobility) return '可落 · 黑 ' + mobility[0] + ' 白 ' + mobility[1];
        if (tally)
            return (
                tally.title +
                '　' +
                tally.names[0] +
                ' ' +
                tally.scores[0] +
                ' ∶ ' +
                tally.scores[1] +
                ' ' +
                tally.names[1] +
                '　/ ' +
                tally.goal
            );
        if (siege)
            return (
                '军令 ' +
                siege.orders +
                ' · ' +
                (siege.fury ? '破釜' : '守将') +
                ' ' +
                siege.hp +
                '/' +
                siege.max
            );
        if (exiles || patrol) return board.filter((p) => !p.dead).length + ' 人在场';
        return '';
    });
    const roundText = computed(() => {
        if (!snapshot.value) return '准备棋台';
        if (snapshot.value.result) return '终局';
        if (replay.value && !social.value) return snapshot.value.info;
        const id = props.game.id;
        let unit = '手';
        if (['kingdoms', 'xiangqi', 'chess'].includes(id)) unit = '回合';
        if (id === 'werewolf') unit = snapshot.value.night ? '夜' : '天';
        return '第 ' + snapshot.value.round + ' ' + unit;
    });
    const moments = computed(() => (replay.value ? replayMoments(replay.value) : []));
    const waitingText = computed(() => {
        if (run.paused) return '已暂停';
        if (cue.value) return '正在结算' + cue.value.name + '…';
        if (run.auto) return '自动托管中';
        if (result.value) return '本局已结束';
        return busy.value ? '正在行动…' : '等待电脑行动…';
    });
    const choices = computed(() => tableChoices(props.game, options.value, snapshot.value, state));
    const hint = computed(() =>
        tableInstruction(props.game.id, snapshot.value, setup.value.variant, state, choices.value)
    );
    const claims = computed(() => choices.value.buttons.filter((a) => a.pair));
    const actions = computed(() =>
        claims.value.length ? choices.value.buttons.filter((a) => !a.pair) : choices.value.buttons
    );
    const issuing = computed(() => ['赤壁军令', '暗选军策'].includes(snapshot.value?.phase));
    const commandTitle = computed(() => {
        if (replay.value) return '回放记录';
        if (snapshot.value?.phase === '暗选军策')
            return '暗选军策 · 第 ' + snapshot.value.strategy.round + ' 轮';
        if (issuing.value) return '赤壁军令 · ' + snapshot.value.siege.orders + ' 枚';
        return props.game.command;
    });

    watch(frame, () => {
        state.inspection = null;
        state.notice = '';
        inputAction.clear();
        state.option = 0;
        state.finalBoard = false;
    });
    watch(suggestion, (value) => {
        if (value && state.source === null && state.focus === null) state.option = value.index;
    });

    onMounted(() => phone?.addEventListener('change', inputAction.orient));
    onBeforeUnmount(() => {
        phone?.removeEventListener('change', inputAction.orient);
        clearTimeout(warningTimer);
    });

    const matchAction = {
        time(ms) {
            const seconds = Math.ceil(ms / 1000);
            return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
        },

        rules() {
            run.modal = true;
            state.rules = true;
            dialog.value.showModal();
        },

        closeRules() {
            run.modal = false;
            state.rules = false;
        },

        intel() {
            run.modal = true;
            state.intel = true;
            intelDialog.value.showModal();
        },

        mark(seat, value) {
            if (!seatMarks.value) return;
            const next = { ...shelf.marks };
            if (value) next[seat] = value;
            else delete next[seat];
            shelf.marks = next;
            saveLibrary(props.game.id, shelf);
        },

        closeIntel() {
            state.intel = false;
            run.modal = false;
        },

        journey() {
            run.modal = true;
            journeyDialog.value.open(!!record.value?.trial?.legend);
        },

        history(summary) {
            run.modal = true;
            historyDialog.value.open(summary);
        },

        restart() {
            run.modal = true;
            restartDialog.value.open(record.value);
        },

        start() {
            const { mode, hero, setup, trial } = record.value;
            controls.start({ mode, hero, setup, trial });
        },

        next() {
            if (!canNext.value) return;
            const trial = record.value?.trial;
            if (trial) {
                controls.start({ trial: { ...trial, index: trial.index + 1 } });
                return;
            }
            controls.start({
                setup: { ...setup.value, challenge: (setup.value.challenge ?? 0) + 1 }
            });
        },

        toggle(key) {
            prefs[key] = !prefs[key];
            if (key === 'sound' && prefs.sound) controls.enableSound();
            controls.playSound('select');
        }
    };
    const inputAction = {
        orient(event) {
            upright.value = event.matches;
        },

        clear() {
            controls.dismiss();
            state.source = null;
            state.focus = null;
        },

        locate() {
            const choice = suggestion.value;
            if (!canAct.value || !choice) return;
            state.inspection = null;
            tableView.value?.locate(choice);
            state.source = choice.source ?? null;
            state.focus = choice.target ?? null;
            state.option = choice.index;
            controls.playSound('select');
        },

        handCard(value) {
            if (!canAct.value) return;
            if (
                state.source === value &&
                choices.value.candidates.length === 1 &&
                choices.value.candidates[0].target === undefined
            ) {
                controls.play(choices.value.candidates[0].index);
                return;
            }
            inputAction.source(value);
        },

        source(value) {
            if (!canAct.value) return;
            controls.playSound('select');
            state.source = state.source === value ? null : value;
            state.focus = null;
        },

        pick(i) {
            const current = snapshot.value;
            if (!current || run.paused || run.modal || run.error) return;
            if (props.game.id === 'go' && current.board[i] && !current.territory) {
                controls.dismiss();
                state.notice = '';
                state.inspection = inspectStones(current.board, i, state.inspection);
                controls.playSound('select');
                return;
            }
            state.inspection = null;
            if (!canAct.value) return;
            const blocked = snapshot.value?.blocked?.find((p) => p.at === i);
            state.notice = '';
            if (blocked) {
                controls.dismiss();
                clearTimeout(warningTimer);
                state.notice = blocked.reason;
                warningTimer = setTimeout(() => {
                    state.notice = '';
                }, 2200);
                return;
            }
            const matches = choices.value.candidates.filter(
                (a) =>
                    actionTargets(a).includes(i) &&
                    (social.value || a.source === undefined || a.source === state.source)
            );
            if (matches.length === 1) {
                controls.play(matches[0].index);
                return;
            }
            if (matches.length) {
                controls.dismiss();
                state.focus = i;
                return;
            }
            // 先点金色目的地时只选中来源，避免玩家试探提示时直接走棋。
            const hint = suggestion.value;
            if (
                !social.value &&
                state.source === null &&
                hint?.target === i &&
                Number.isInteger(hint.source)
            ) {
                inputAction.locate();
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
