<template>
    <LessonFrame class="adventure" title="小兔闯关岛" tools-label="探险手册">
        <!-- 地图可直接选择难度，闯关时将焦点留给任务 -->
        <template #settings>
            <nav class="routes" aria-label="冒险设置">
                <template v-if="!task">
                    <button
                        v-for="(label, i) in levels"
                        :key="label"
                        :aria-pressed="level === i"
                        @click="mapAction.choose(world, i)"
                        >{{ label }}</button
                    >
                </template>
                <button v-else @click="mapAction.home">回地图</button>
                <button v-if="canSpeak" :aria-pressed="sound" @click="gameAction.audio">{{
                    sound ? '朗读开' : '朗读关'
                }}</button>
            </nav>
        </template>

        <!-- 岛上每个地点都能独立开始，虚线只引导探索顺序 -->
        <div v-if="!task" class="atlas">
            <div class="summary">
                <h2>{{ saved ? '今天去哪儿？' : '进度仅本次有效' }}</h2>
                <span
                    >★ {{ total }} / {{ maximum }}　·　勋章 {{ badges }} /
                    {{ islands.length * levels.length }}</span
                >
            </div>
            <div class="island">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <path
                        v-for="width in [12, 4]"
                        :key="width"
                        :d="route"
                        fill="none"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        vector-effect="non-scaling-stroke"
                        :stroke-width="width"
                        :stroke="width === 12 ? '#fff3bb' : '#b77439'"
                        :stroke-dasharray="width === 4 ? '4 10' : 'none'"
                    />
                </svg>
                <button
                    v-for="(entry, i) in islands"
                    :key="entry.id"
                    class="pin"
                    :aria-label="entry.name"
                    :aria-pressed="world === i"
                    :style="{ left: points[i][0] + '%', top: points[i][1] + '%' }"
                    @click="mapAction.choose(i, level)"
                >
                    <QuestToken :code="entry.art" />
                    <strong>{{ entry.short }}</strong>
                    <b v-if="mapAction.complete(i, level)">★</b>
                </button>
            </div>
            <footer>
                <button class="mix" @click="mapAction.practice(false)">随机挑战</button>
                <button :disabled="!reviews.length" @click="mapAction.practice(true)"
                    >再练错题 · {{ reviews.length }}</button
                >
                <button class="sunny" @click="mapAction.start(next)">{{ launch }} →</button>
            </footer>
        </div>
        <QuestTask
            v-else
            :key="serial"
            :task="task"
            :id="playing.id"
            :solved="solved"
            @result="gameAction.judge"
            @count="gameAction.count"
        />

        <!-- 选岛、查看已获得的星星和回放完成的关卡 -->
        <template #tools>
            <div class="journal" v-if="!task">
                <div class="identity">
                    <QuestToken :code="entry.art" />
                    <div
                        ><h2>{{ entry.name }}</h2
                        ><span>{{ levels[level] }} · {{ entry.goals[level] }}</span></div
                    >
                </div>
                <div class="stops">
                    <button
                        v-for="(name, i) in entry.stops"
                        :key="name"
                        :disabled="!mapAction.open(i)"
                        :aria-current="next === i ? 'step' : undefined"
                        @click="mapAction.start(i)"
                    >
                        <span>{{ i + 1 }}. {{ name }}</span>
                        <span
                            class="stars"
                            v-if="mapAction.open(i)"
                            :aria-label="mapAction.score(i) + ' 颗星'"
                            >{{ '★'.repeat(mapAction.score(i))
                            }}{{ '☆'.repeat(rounds - mapAction.score(i)) }}</span
                        >
                        <el-icon v-else><Lock /></el-icon>
                    </button>
                </div>
                <div class="medals" aria-label="本难度的勋章">
                    <p>{{ levels[level] }}勋章</p>
                    <button
                        v-for="(item, i) in islands"
                        :key="item.id"
                        :class="{ won: mapAction.complete(i, level) }"
                        :aria-label="
                            item.name + (mapAction.complete(i, level) ? '已获得勋章' : '未获得勋章')
                        "
                        @click="mapAction.choose(i, level)"
                        ><QuestToken :code="item.art"
                    /></button>
                </div>
            </div>

            <!-- 卡住时可以听题或查看提示，过关后留时间听解释 -->
            <div class="coach" v-else>
                <div class="progress">
                    <strong
                        >{{ mode || levels[level] }} · {{ playing.short }}
                        {{ current.stop + 1 }} 关</strong
                    >
                    <span>{{ position + 1 }} / {{ length }}</span>
                </div>
                <div class="feedback" :class="{ won: solved }">
                    <div v-if="solved" class="prize" aria-hidden="true">
                        <QuestToken v-if="finished && last && !mode" :code="playing.art" />
                        <b v-else>{{ finished ? '★★★' : '★' }}</b>
                    </div>
                    <img v-else src="@/assets/learning/buddy.svg" alt="" />
                    <h2>{{ headline }}</h2>
                    <p role="status">{{ speechError || message }}</p>
                    <small v-if="!dailySaved">本次进度未写入本机</small>
                </div>
                <div class="actions">
                    <button v-if="canSpeak" @click="gameAction.read"
                        ><el-icon><Headset /></el-icon> {{ solved ? '听讲解' : '听题' }}</button
                    >
                    <button v-if="!solved" @click="gameAction.help">看提示</button>
                    <button v-else class="sunny" @click="gameAction.advance"
                        >{{ advanceLabel }} →</button
                    >
                </div>
            </div>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, watch, computed, shallowRef, onBeforeMount } from 'vue';
    import { useRoute } from 'vue-router';
    import { Lock, Headset } from '@element-plus/icons-vue';

    import QuestTask from './QuestTask.vue';
    import QuestToken from './QuestToken.vue';
    import LessonFrame from './LessonFrame.vue';

    import { levels, rounds, islands } from '@/config/adventure';
    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { saveTrip, stageKey, reviewKey, restoreTrip } from '@/services/learning/trip';
    import { mission } from '@/utils/learning/mission';
    import { advancePlan } from '@/utils/learning/studyPlan';
    import { savePlan, todayPlan, recordStudy } from '@/services/learning/studyLog';

    const points = [
        [10, 65],
        [30, 70],
        [50, 64],
        [70, 70],
        [90, 65],
        [90, 27],
        [70, 32],
        [50, 27],
        [30, 32],
        [10, 27]
    ];
    const route = 'M' + points.map((point) => point.join(' ')).join('L');
    const maximum =
        islands.reduce((sum, item) => sum + item.stops.length * rounds, 0) * levels.length;
    const trip = restoreTrip();
    const { island: routeIsland, practice } = useRoute().query;
    const daily = ref(null);
    const dailySaved = ref(true);
    const requested = islands.findIndex((island) => island.id === routeIsland);
    const saved = ref(trip.saved);
    const level = ref(trip.level);
    const world = ref(requested < 0 ? trip.world : requested);
    const scores = ref(trip.scores);
    const sound = ref(trip.sound);
    const task = shallowRef(null);
    const reviews = ref(trip.reviews);
    const queue = shallowRef([]);
    const position = ref(0);
    const mode = ref('');
    const serial = ref(0);
    const solved = ref(false);
    const tip = ref(false);
    const missed = ref(false);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();

    const entry = computed(() => islands[world.value]);
    const total = computed(() => Object.values(scores.value).reduce((sum, n) => sum + n, 0));
    const badges = computed(() =>
        levels.reduce(
            (count, _, tier) =>
                count + islands.filter((_, i) => mapAction.complete(i, tier)).length,
            0
        )
    );
    const next = computed(() =>
        Math.max(
            0,
            entry.value.stops.findIndex((_, i) => mapAction.score(i) < rounds)
        )
    );
    const launch = computed(() => {
        if (mapAction.complete(world.value, level.value)) return '再玩一次';
        const action = next.value || mapAction.score(0) ? '继续' : '出发';
        return action + ' · 第 ' + (next.value + 1) + ' 关';
    });
    const current = computed(() => queue.value[position.value]);
    const playing = computed(() => islands.find((item) => item.id === current.value.id));
    const length = computed(() => queue.value.length);
    const finished = computed(() => position.value === length.value - 1);
    const last = computed(() => current.value.stop === playing.value.stops.length - 1);
    const headline = computed(() => {
        if (!solved.value)
            return missed.value ? '差一点，再试试' : playing.value.stops[current.value.stop];
        if (!finished.value) return '答对啦！';
        if (mode.value) return mode.value + '完成！';
        return last.value ? playing.value.short + '勋章到手！' : '过关啦！';
    });
    const message = computed(() => {
        if (solved.value) return task.value.fact;
        if (tip.value || missed.value) return task.value.hint;
        if (mode.value === '每日五题' && current.value.review)
            return '这是之前没答对的题。试着自己完成一次吧。';
        if (mode.value === '再练错题') return '自己答对一次，题目就会从错题里移走。';
        if (task.value.type === 'basket') return '点空格放水果，再点一下能取出。';
        if (task.value.type === 'memory') return '先看图，记好再翻牌。';
        if (task.value.type === 'shadow') return '暗下来的灯被挡住了，看看还有哪几盏亮着。';
        return playing.value.goals[current.value.level] + '。遇到困难，点一下提示。';
    });
    const advanceLabel = computed(() => {
        if (!finished.value) return '下一题';
        return mode.value || last.value ? '回地图' : '下一关';
    });

    watch(
        [scores, world, level, sound, reviews],
        () => {
            saved.value = saveTrip({
                world: world.value,
                level: level.value,
                sound: sound.value,
                scores: scores.value,
                reviews: reviews.value
            });
        },
        { deep: true, flush: 'sync' }
    );

    onBeforeMount(() => {
        if (practice === 'daily') mapAction.daily();
        if (practice === 'review' && reviews.value.length) mapAction.practice(true);
    });

    const mapAction = {
        daily() {
            const plan = todayPlan();
            daily.value = plan;
            dailySaved.value = savePlan(plan);
            mode.value = '每日五题';
            queue.value = plan.tasks;
            position.value = plan.done === plan.tasks.length ? 0 : plan.done;
            gameAction.begin();
        },

        key(index, island = world.value, tier = level.value) {
            return stageKey(tier, islands[island].id, index);
        },

        score(index) {
            return scores.value[mapAction.key(index)] || 0;
        },

        open(index) {
            return index === 0 || mapAction.score(index - 1) === rounds;
        },

        complete(island, tier) {
            return (
                scores.value[mapAction.key(islands[island].stops.length - 1, island, tier)] ===
                rounds
            );
        },

        choose(index, tier) {
            world.value = index;
            level.value = tier;
            if (sound.value) voiceAction.play(entry.value.name + '。' + entry.value.goals[tier]);
        },

        start(index) {
            if (!mapAction.open(index)) return;
            mode.value = '';
            queue.value = Array.from({ length: rounds }, (_, round) => ({
                id: entry.value.id,
                level: level.value,
                stop: index,
                round
            }));
            const done = mapAction.score(index);
            position.value = done === rounds ? 0 : done;
            gameAction.begin();
        },

        // 加练不改变主线关卡和星星，复习时独立答对才移除记录。
        practice(review) {
            mode.value = review ? '再练错题' : '随机挑战';
            if (review) {
                if (!reviews.value.length) return;
                queue.value = shuffled(reviews.value).slice(0, 5);
            } else {
                queue.value = shuffled(islands)
                    .slice(0, 5)
                    .map((item) => ({
                        id: item.id,
                        level: level.value,
                        stop: Math.floor(Math.random() * item.stops.length),
                        round: Math.floor(Math.random() * rounds)
                    }));
            }
            position.value = 0;
            gameAction.begin();
        },

        home() {
            voiceAction.stop();
            task.value = null;
        }
    };

    const gameAction = {
        begin() {
            if (mode.value !== '每日五题') dailySaved.value = true;
            voiceAction.stop();
            serial.value++;
            solved.value = false;
            tip.value = false;
            missed.value = false;
            task.value = mission(current.value);
            if (sound.value) gameAction.read();
        },

        read() {
            const item = task.value;
            if (solved.value) {
                voiceAction.play(item.fact);
                return;
            }
            const text = item.voice || item.caption;
            voiceAction.play((text ? text + '。' : '') + item.prompt);
        },

        audio() {
            sound.value = !sound.value;
            if (!sound.value) voiceAction.stop();
            else if (task.value) gameAction.read();
            else voiceAction.play(entry.value.name + '。' + entry.value.goals[level.value]);
        },

        help() {
            recordStudy('adventure', reviewKey(current.value), 'retry');
            tip.value = true;
            if (sound.value) voiceAction.play(task.value.hint);
        },

        count(number) {
            if (sound.value) voiceAction.play(String(number), number > 1);
        },

        judge(ok) {
            if (solved.value) return;
            const key = reviewKey(current.value);
            const recorded = reviews.value.findIndex((item) => reviewKey(item) === key);
            if (!ok) {
                if (recorded < 0) reviews.value.push(current.value);
                missed.value = true;
                gameAction.help();
                return;
            }
            solved.value = true;
            const independent = !missed.value && !tip.value;
            recordStudy('adventure', key, independent ? 'independent' : 'guided');
            const isDaily = mode.value === '每日五题';
            if (isDaily && advancePlan(daily.value, current.value))
                dailySaved.value = savePlan(daily.value);
            const review = mode.value === '再练错题' || isDaily;
            if (review && independent && recorded >= 0) {
                reviews.value.splice(recorded, 1);
            }
            const index = current.value.stop;
            const reached = position.value + 1;
            if (!mode.value && reached > mapAction.score(index)) {
                scores.value[mapAction.key(index)] = reached;
            }
            if (sound.value)
                voiceAction.play(
                    headline.value + '。' + task.value.fact,
                    task.value.type === 'count'
                );
        },

        advance() {
            if (!solved.value) return;
            if (!finished.value) {
                position.value++;
                gameAction.begin();
            } else if (mode.value || last.value) mapAction.home();
            else mapAction.start(current.value.stop + 1);
        }
    };
</script>
<style scoped lang="scss">
    .school.adventure {
        --ink: #214b4d;
        --wash: #fff0ca;
        --tint: #cbf3ed;
        --accent: #077b76;
        .atlas {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            gap: var(--gap);
            height: 100%;
            .summary,
            footer {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 5px;
            }
            h2 {
                font-size: clamp(18px, 2vw, 30px);
            }
            .summary span {
                color: #9c5612;
                background: #fff4d8;
                border-radius: var(--control-radius);
                padding: 7px 14px;
                font-weight: 800;
            }
            footer button {
                padding-inline: clamp(9px, 1vw, 20px);
                &.mix {
                    color: var(--accent);
                    background: var(--tint);
                }
                &.sunny {
                    margin-left: auto;
                }
                font-size: clamp(16px, 1.6vw, 24px);
            }
            .island {
                position: relative;
                container-type: size;
                isolation: isolate;
                overflow: hidden;
                border-radius: calc(var(--curve) * 0.8);
                background:
                    url('@/assets/learning/treasure.webp') center/100% 100% no-repeat,
                    #74d7e9;
                > svg {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    pointer-events: none;
                }
                .pin {
                    --size: min(13cqw, 22cqh, 112px);
                    position: absolute;
                    translate: -50% -50%;
                    display: grid;
                    place-items: center;
                    min-height: 0;
                    width: var(--size);
                    aspect-ratio: 1;
                    padding: 0;
                    border: clamp(3px, 0.5cqw, 6px) solid white;
                    background: white;
                    border-radius: 50%;
                    box-shadow:
                        0 4px #bd6c35,
                        0 7px 8px #5b41114d;
                    .token {
                        width: 94%;
                        border-radius: 50%;
                    }
                    strong {
                        position: absolute;
                        top: 87%;
                        white-space: nowrap;
                        padding: 0.18em 0.55em;
                        color: #fff;
                        background: #235254;
                        border-radius: 25px;
                        font-size: clamp(13px, 2.2cqw, 22px);
                        box-shadow: 0 3px 0 #133032;
                    }
                    b {
                        position: absolute;
                        right: -10%;
                        top: 0;
                        color: #ffdc51;
                        background: #a45226;
                        border-radius: 50%;
                        padding: 4px;
                    }
                    &:is(:hover, :focus-visible, [aria-pressed='true']) {
                        background: white;
                        border-color: #ffcb45;
                        box-shadow:
                            0 0 0 4px #c67527,
                            0 9px 10px #64451871;
                        strong {
                            background: #ffdf69;
                            color: #713807;
                            box-shadow: 0 3px #b96522;
                        }
                    }
                    @media (prefers-reduced-motion: no-preference) {
                        &[aria-pressed='true'] .token {
                            animation: wave 2.6s ease-in-out infinite;
                        }
                    }
                }
                @container (aspect-ratio < 1.2) {
                    .pin {
                        --size: 15cqw;
                    }
                }
            }
        }
        .journal,
        .coach {
            display: flex;
            flex-direction: column;
            gap: var(--gap);
            height: 100%;
            justify-content: center;
            .identity,
            .progress,
            .actions {
                display: flex;
                gap: 10px;
                align-items: center;
            }
            .identity .token {
                width: 24%;
                border-radius: 24%;
                background: white;
                padding: 2px;
            }
            .identity span {
                display: block;
                margin-top: 5px;
            }
            .stops {
                display: grid;
                gap: var(--gap);
                button {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 4px;
                    min-height: clamp(44px, 8vh, 72px);
                    font-size: clamp(15px, 1.4vw, 21px);
                    .stars {
                        font-size: 0.95em;
                        color: #b66520;
                    }
                    &[aria-current='step'] .stars {
                        color: #ffdd70;
                    }
                }
            }
            .medals {
                display: grid;
                grid-template-columns: repeat(5, minmax(0, 1fr));
                gap: 8px;
                p {
                    grid-column: 1/-1;
                    font-weight: 700;
                }
                button {
                    padding: 3px;
                    min-height: 0;
                    justify-self: center;
                    width: min(100%, 8vh);
                    aspect-ratio: 1;
                    border-radius: 50%;
                    .token {
                        width: 100%;
                        border-radius: 50%;
                    }
                    &:not(.won) {
                        opacity: 0.48;
                        filter: grayscale(1);
                    }
                    &.won {
                        border: 3px solid #ffce6c;
                    }
                }
            }
            .progress {
                justify-content: space-between;
                color: var(--accent);
                font-size: clamp(15px, 1.5vw, 22px);
            }
            .feedback {
                .prize {
                    display: grid;
                    place-items: center;
                    max-height: 18vh;
                    b {
                        font-size: min(7vh, 48px);
                        color: #ffbf2e;
                        text-shadow: 0 3px #b56921;
                    }
                    .token {
                        width: min(16vh, 140px);
                        background: white;
                        border: 6px solid #ffce67;
                        box-shadow: 0 5px #da942b;
                        border-radius: 50%;
                        padding: 6px;
                    }
                    @media (prefers-reduced-motion: no-preference) {
                        animation: prize 0.5s ease-out;
                    }
                }
                text-align: center;
                display: grid;
                justify-items: center;
                gap: var(--gap);
                img {
                    width: min(54%, 19vh);
                }
                p {
                    font-size: clamp(17px, 1.55vw, 23px);
                    line-height: 1.65;
                }
                &.won h2 {
                    color: #ab550d;
                }
            }
            .actions button {
                flex: auto;
                font-size: clamp(14px, 1.3vw, 18px);
                padding-inline: 8px;
            }
        }
        @media (max-height: 640px) {
            .journal .medals {
                display: none;
            }
        }
        @media (max-width: 990px), (max-height: 630px) {
            .atlas {
                .summary span {
                    padding: 5px 8px;
                    font-size: 13px;
                }
                footer {
                    font-size: 13px;
                    button {
                        padding-inline: 9px;
                    }
                }
            }
            .journal .identity span {
                font-size: 14px;
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .atlas {
                .island {
                    background-size: cover;
                    .pin {
                        --size: min(15cqw, 19cqh);
                        strong {
                            padding: 0.14em 0.6em;
                        }
                    }
                }
                footer button {
                    font-size: clamp(12px, 3.4vw, 16px);
                    padding-inline: clamp(6px, 2.4vw, 12px);
                }
                .summary h2 {
                    font-size: 16px;
                }
                .summary span {
                    font-size: 12px;
                }
            }
            .journal,
            .coach {
                .identity {
                    justify-content: center;
                    .token {
                        display: none;
                    }
                    > div {
                        display: flex;
                        gap: 8px;
                        align-items: center;
                    }
                    span {
                        margin: 0;
                        font-size: 13px;
                    }
                    h2 {
                        font-size: 17px;
                    }
                }
                .medals {
                    display: none;
                }
                .stops {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    button {
                        padding: 5px 9px;
                        min-height: 38px;
                        font-size: 14px;
                        .stars {
                            font-size: 12px;
                        }
                    }
                }
                .feedback {
                    .prize {
                        display: none;
                    }
                    img {
                        display: none;
                    }
                    h2 {
                        font-size: 17px;
                    }
                    p {
                        font-size: 15px;
                        line-height: 1.35;
                    }
                }
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            :deep(.lesson-heading h1) {
                font-size: 16px;
            }
            .atlas {
                .summary h2 {
                    font-size: 16px;
                }
                footer button {
                    font-size: 13px;
                    padding-inline: 8px;
                }
                footer {
                    justify-content: center;
                }
                .island .pin {
                    --size: min(12cqw, 20cqh);
                    strong {
                        font-size: 12px;
                    }
                }
            }
            .journal,
            .coach {
                .identity .token,
                .feedback .prize,
                .feedback img {
                    display: none;
                }
                .stops button {
                    min-height: 34px;
                    font-size: 13px;
                    padding: 3px 5px;
                }
                .feedback p {
                    font-size: 14px;
                    line-height: 1.35;
                }
                .actions button {
                    font-size: 12px;
                }
            }
        }
    }
    @keyframes prize {
        0% {
            transform: scale(0.3) rotate(-20deg);
        }
        70% {
            transform: scale(1.1) rotate(5deg);
        }
    }
    @keyframes wave {
        40% {
            transform: rotate(-7deg);
        }
        60% {
            transform: rotate(5deg);
        }
    }
</style>
