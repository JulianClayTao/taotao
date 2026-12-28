<template>
    <LessonFrame class="playground" title="思维游乐园" tools-label="挑战手册" :style="theme">
        <!-- 不同玩法各自记住最近选中的关卡 -->
        <template #settings>
            <nav class="routes" aria-label="选择玩法">
                <button
                    v-for="(item, i) in games"
                    :key="item.id"
                    :aria-pressed="active === i"
                    @click="i !== active && stageAction.visit(i, positions[i])"
                    >{{ item.name }}</button
                >
                <button @click="$router.push('/learn/coding')">编程 ↗</button>
            </nav>
        </template>

        <!-- 重玩或离开时销毁当前场景，清掉动画和播放队列 -->
        <div class="studio">
            <div class="banner">
                <strong>{{ game.titles[tier] }}</strong>
                <button v-if="canSpeak" @click="voiceAction.play(instruction)">听玩法</button>
            </div>
            <component
                :is="game.component"
                :key="id + '-' + attempt"
                :puzzle="game.tasks[index]"
                v-bind="game.id === 'mirror' ? { tier } : {}"
                @finish="stageAction.finish"
                @notice="stageAction.notice"
            />
        </div>

        <template #tools>
            <!-- 星星按关卡去重，任意关都可以直接试玩 -->
            <div class="booklet">
                <div class="stars">
                    <h2>我的星星</h2>
                    <span>{{ saved ? '★' : '临时' }} {{ stars.size }} / {{ total }}</span>
                </div>
                <div class="choose">
                    <button
                        v-for="(label, i) in levels"
                        :key="label"
                        :aria-pressed="tier === i"
                        @click="stageAction.visit(active, i * perTier)"
                        >{{ label }}</button
                    >
                </div>
                <div class="stages" aria-label="选择关卡">
                    <button
                        v-for="n in perTier"
                        :key="n"
                        :aria-label="'第' + n + '关' + (stageAction.earned(n) ? '，已完成' : '')"
                        :aria-current="index % perTier === n - 1 ? 'step' : undefined"
                        @click="stageAction.visit(active, tier * perTier + n - 1)"
                    >
                        {{ n }}<span v-if="stageAction.earned(n)">★</span>
                    </button>
                </div>

                <!-- 玩法提示与过关反馈保留在画面内 -->
                <div class="coach" :class="{ won }">
                    <img src="@/assets/learning/buddy.svg" alt="" />
                    <strong v-if="won">{{
                        stars.size === total ? '全园通关啦！' : '过关啦！'
                    }}</strong>
                    <p role="status">{{ speechError || message || instruction }}</p>
                </div>
                <div class="actions">
                    <button @click="stageAction.visit(active, index)">重来</button>
                    <button class="sunny" @click="stageAction.next">{{ nextText }}</button>
                </div>
            </div>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed, onBeforeMount } from 'vue';

    import TuneBox from './TuneBox.vue';
    import MirrorArt from './MirrorArt.vue';
    import FruitScale from './FruitScale.vue';
    import LessonFrame from './LessonFrame.vue';
    import PictureGrid from './PictureGrid.vue';

    import { levels } from '@/config/adventure';
    import { tunes, scales, mosaics, picturePuzzles } from '@/config/playground';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { recordStudy } from '@/services/learning/studyLog';

    const storageKey = 'taotao.learn.play.v2';
    const games = [
        {
            id: 'scale',
            name: '水果天平',
            component: FruitScale,
            tasks: scales,
            accent: '#b04d32',
            tint: '#ffe4ca',
            titles: ['一样重吗？', '少了一种水果', '数目也要对'],
            guide: '点水果放上天平，凑够左边的格数。点盘里的水果能拿走它。',
            reward: '两边一样重，天平平了！'
        },
        {
            id: 'mirror',
            name: '镜子画室',
            component: MirrorArt,
            tasks: mosaics,
            accent: '#7050ab',
            tint: '#e9e1ff',
            titles: ['照镜子', '双色拼图', '水中倒影'],
            guide: '看虚线另一边的图案，选颜色，涂出和它对称的另一半。',
            reward: '两边沿虚线对折，正好能重合！'
        },
        {
            id: 'tune',
            name: '节拍乐队',
            component: TuneBox,
            tasks: tunes,
            accent: '#385eaf',
            tint: '#dcecff',
            titles: ['四拍小曲', '六拍接龙', '听听空拍'],
            guide: '听示范，看亮起的音符。每列一拍，点好格子再点检查。',
            reward: '节拍和音高都对啦，试试自己编一首吧！'
        },
        {
            id: 'grid',
            name: '图形数独',
            component: PictureGrid,
            tasks: picturePuzzles,
            accent: '#1c7067',
            tint: '#d3f5e5',
            titles: ['两种图案', '三行三列', '四行四列'],
            guide: '横着看，竖着看，每种图案只能有一个。点空位，再选下面的图。',
            reward: '每行每列都配齐啦！'
        }
    ];
    const perTier = scales.length / levels.length;
    const total = games.reduce((sum, item) => sum + item.tasks.length, 0);
    const positions = ref(games.map(() => 0));
    const active = ref(0);
    const attempt = ref(0);
    const won = ref(false);
    const saved = ref(true);
    const message = ref('');
    const stars = ref(new Set());
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const game = computed(() => games[active.value]);
    const theme = computed(() => ({ '--accent': game.value.accent, '--tint': game.value.tint }));
    const index = computed(() => positions.value[active.value]);
    const tier = computed(() => Math.floor(index.value / perTier));
    const id = computed(() => game.value.id + '-' + index.value);
    const instruction = computed(() => {
        if (game.value.id === 'scale' && tier.value === 2) {
            return '按指定个数放水果，凑够左边的格数。点盘里的水果可以拿走。';
        }
        if (game.value.id === 'tune' && tier.value === 2) {
            return '听示范，没声音的一拍要留空。再点一次音符就能取消。';
        }
        return game.value.guide;
    });
    const nextText = computed(() => {
        if (index.value === game.value.tasks.length - 1) return '换个玩法';
        if (index.value % perTier === perTier - 1) return '升级挑战';
        return '下一关';
    });

    onBeforeMount(() => stageAction.restore());

    const stageAction = {
        restore() {
            try {
                const current = localStorage.getItem(storageKey);
                const data = JSON.parse(current ?? localStorage.getItem('taotao.learn.play.v1'));
                if (!data || typeof data !== 'object') return;
                // 小兔编程已独立，旧版第一项是小兔，保留其余三项的关卡位置。
                if (
                    current === null &&
                    Array.isArray(data.positions) &&
                    data.positions.length === 4
                ) {
                    data.positions = data.positions.slice(1);
                    if (Number.isInteger(data.active)) data.active = Math.max(0, data.active - 1);
                }
                if (Array.isArray(data.stars)) {
                    const keys = new Set(
                        games.flatMap((item) => item.tasks.map((_, i) => item.id + '-' + i))
                    );
                    stars.value = new Set(data.stars.filter((key) => keys.has(key)));
                }
                if (Number.isInteger(data.active) && games[data.active]) active.value = data.active;
                if (Array.isArray(data.positions)) {
                    positions.value = games.map((item, i) => {
                        const at = data.positions[i];
                        return Number.isInteger(at) && at >= 0 && at < item.tasks.length ? at : 0;
                    });
                }
            } catch {
                saved.value = false;
            }
        },

        save() {
            try {
                localStorage.setItem(
                    storageKey,
                    JSON.stringify({
                        stars: [...stars.value],
                        active: active.value,
                        positions: positions.value
                    })
                );
                saved.value = true;
            } catch {
                saved.value = false;
            }
        },

        earned(n) {
            return stars.value.has(game.value.id + '-' + (tier.value * perTier + n - 1));
        },

        visit(i, at) {
            voiceAction.stop();
            active.value = i;
            positions.value[i] = at;
            attempt.value++;
            message.value = '';
            won.value = false;
            stageAction.save();
        },

        next() {
            if (index.value + 1 < game.value.tasks.length) {
                stageAction.visit(active.value, index.value + 1);
                return;
            }
            const next = (active.value + 1) % games.length;
            stageAction.visit(next, positions.value[next]);
        },

        notice(text) {
            speechError.value = '';
            won.value = false;
            message.value = text;
        },

        finish() {
            speechError.value = '';
            won.value = true;
            message.value = game.value.reward;
            recordStudy('playground', id.value, 'completed');
            stars.value.add(id.value);
            stageAction.save();
        }
    };
</script>
<style scoped lang="scss">
    .school.playground {
        --wash: #fff2d6;
        --space: clamp(7px, 1.6vh, 18px);
        @media (max-width: 1090px) {
            .routes button {
                font-size: clamp(12px, 1.52vw, 15px);
                padding-inline: clamp(5px, 1.15vw, 12px);
            }
        }
        .studio,
        .booklet {
            display: grid;
            height: 100%;
            gap: var(--space);
            grid-template-columns: minmax(0, 1fr);
        }
        .studio {
            grid-template-rows: auto minmax(0, 1fr);
            .banner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: clamp(18px, 2vw, 28px);
                button {
                    color: var(--accent);
                    font-size: 15px;
                    border-radius: var(--control-radius);
                }
            }
            :deep(.game) {
                display: grid;
                grid-template-columns: minmax(0, 1fr);
                grid-template-rows: minmax(0, 1fr) auto;
                gap: var(--space);
                .scene {
                    container-type: size;
                    position: relative;
                    display: grid;
                    place-items: center;
                    overflow: hidden;
                    border-radius: var(--curve);
                }
                .controls {
                    display: flex;
                    align-items: stretch;
                    justify-content: center;
                    gap: clamp(4px, 1vw, 12px);
                    button {
                        padding-inline: clamp(5px, 1.1vw, 17px);
                    }
                }
            }
        }
        .booklet {
            grid-template-rows: auto auto auto minmax(0, 1fr) auto;
            .stars,
            .choose,
            .stages,
            .actions {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                button {
                    flex: 1;
                    padding-inline: 6px;
                    min-width: 0;
                }
            }
            .stars span {
                border-radius: var(--control-radius);
                background: #ffefbd;
                padding: 6px 12px;
                color: #955214;
                font-weight: 800;
            }
            .stages button {
                position: relative;
                span {
                    position: absolute;
                    right: -3px;
                    top: -8px;
                    color: #ffa51a;
                    text-shadow: 0 0 3px #fff;
                }
            }
            .actions button.sunny {
                flex: 1.4;
            }
            .coach {
                background: linear-gradient(155deg, var(--tint), #fff8e8);
                padding: var(--pad);
                border-radius: var(--curve);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: var(--gap);
                text-align: center;
                img {
                    width: min(65%, 15vh);
                    min-height: 0;
                    object-fit: contain;
                    filter: drop-shadow(0 5px 3px #845b391a);
                }
                strong {
                    color: var(--accent);
                    font-size: clamp(18px, 2vw, 26px);
                }
                p {
                    font-size: clamp(16px, 1.4vw, 21px);
                    font-weight: 700;
                    line-height: 1.65;
                }
                &.won {
                    background: radial-gradient(#fffadd, #fff1b8);
                }
            }
        }
        @media (max-width: 990px), (max-height: 630px) {
            --space: 8px;
            .booklet .coach p {
                font-size: 15px;
                line-height: 1.4;
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .booklet {
                grid-template: auto auto auto / auto minmax(0, 1fr);
                .stars {
                    h2 {
                        display: none;
                    }
                    span {
                        font-size: 13px;
                    }
                }
                .stages {
                    grid-column: 1/-1;
                }
                .coach {
                    grid-column: 1/-1;
                    flex-direction: row;
                    padding: 5px 7px;
                    text-align: left;
                    justify-content: start;
                    min-height: 55px;
                    img {
                        width: 38px;
                    }
                    strong {
                        display: none;
                    }
                    p {
                        font-size: 14px;
                    }
                }
                .actions {
                    grid-column: 1/-1;
                }
            }
            .studio .banner button {
                min-height: 30px;
                font-size: 13px;
            }
        }
        @media (max-height: 640px) and (max-width: 760px) and (min-height: 521px) {
            --tap: 33px;
            --space: 6px;
            .booklet .coach {
                min-height: 46px;
                img {
                    display: none;
                }
                p {
                    font-size: 13px;
                }
            }
        }
        @media (max-height: 520px) {
            --space: 5px;
            .booklet {
                .stars span {
                    padding: 4px;
                    font-size: 12px;
                }
                .coach {
                    padding: 4px;
                    img,
                    strong {
                        display: none;
                    }
                    p {
                        font-size: 13px;
                    }
                }
                .stages {
                    gap: 3px;
                }
            }
            .studio .banner button {
                font-size: 13px;
            }
        }
        @media (max-width: 650px) and (max-height: 520px) {
            :deep(.lesson-heading h1) {
                display: none;
            }
            .routes button {
                font-size: 13px;
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .won img {
                animation: cheer 0.4s ease-out 2;
            }
        }
    }
    @keyframes cheer {
        50% {
            transform: translateY(-6%) rotate(7deg);
        }
    }
</style>
