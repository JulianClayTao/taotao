<template>
    <!-- 切换玩法时只修改草稿，确认后才替换存档 -->
    <dialog
        ref="dialog"
        class="game-setup"
        @close="setupAction.close"
        aria-labelledby="setup-title"
    >
        <header>
            <div>
                <small>{{ game.en }}</small>
                <h2 id="setup-title">{{ game.name }} · 开局设置</h2>
            </div>
            <button type="button" aria-label="关闭开局设置" @click="dialog.close()">×</button>
        </header>
        <section class="settings">
            <div class="modes" role="group" aria-label="选择玩法">
                <button
                    v-for="(mode, i) in modes"
                    :key="mode.id"
                    :aria-pressed="draft.variant === mode.id"
                    @click="setupAction.switchMode(mode.id)"
                >
                    <span>0{{ i + 1 }}</span>
                    <strong>{{ mode.name }} <em v-if="mode.id === game.legend">专属</em></strong>
                    <small>{{ mode.text }}</small>
                </button>
            </div>

            <!-- 进入挑战册尚未开局，保留进行中的存档 -->
            <button
                class="legends"
                v-if="draft.variant === game.legend"
                @click="dialog.close('legend')"
            >
                <b>专属挑战 · 三关</b> <span>查看目标与星级 →</span>
            </button>

            <!-- 题目进度按游戏保存，可任选关卡练习 -->
            <template v-if="draft.variant === 'challenge'">
                <h3
                    >选择关卡 <small>已通过 {{ cleared.length }} / {{ puzzles.length }}</small></h3
                >
                <div class="puzzles">
                    <button
                        v-for="(item, i) in puzzles"
                        :key="item.name"
                        :aria-pressed="draft.challenge === i"
                        @click="draft.challenge = i"
                    >
                        <span>{{ cleared.includes(i) ? '✓' : i + 1 }}</span>
                        <b>{{ item.name }}</b>
                        <small
                            >{{ setupAction.puzzleSide(item) }} · {{ item.moves }} 步{{
                                item.save ? '做活' : ''
                            }}</small
                        >
                    </button>
                </div>
            </template>

            <!-- 对弈选边与赛制参数 -->
            <div v-else class="fields">
                <label v-if="sides">
                    {{ sideTitle }}
                    <select v-model="draft.side">
                        <option v-for="(value, i) in sides" :value="i" :key="value">{{
                            value
                        }}</option>
                    </select>
                </label>
                <template v-if="id === 'go'">
                    <label
                        >棋盘规格
                        <select v-model="draft.size">
                            <option v-for="n in [9, 13, 19]" :key="n" :value="n"
                                >{{ n }} 路 · {{ n }} × {{ n }}</option
                            >
                        </select>
                    </label>
                    <label v-if="draft.variant === 'race'">
                        目标提子
                        <select v-model="draft.goal">
                            <option v-for="n in raceGoals" :key="n" :value="n"
                                >先提 {{ n }} 子获胜</option
                            >
                        </select>
                    </label>
                    <label v-if="draft.variant === 'odds' || draft.variant === 'race'"
                        >黑方让子布局
                        <select v-model="draft.handicap">
                            <option v-if="draft.variant === 'race'" :value="0"
                                >不让子 · 黑先行</option
                            >
                            <option v-for="n in 8" :key="n" :value="n + 1"
                                >黑置 {{ n + 1 }} 子 · 白先行</option
                            >
                        </select>
                    </label>
                </template>
                <template v-if="id === 'xiangqi' && draft.variant === 'odds'">
                    <label
                        >让子方向
                        <select v-model="draft.give">
                            <option :value="false">电脑让我</option>
                            <option :value="true">我让电脑</option>
                        </select>
                    </label>
                    <label
                        >让出棋子
                        <select v-model="draft.odds">
                            <option v-for="(item, key) in oddsPieces" :key="key" :value="key">{{
                                item.label
                            }}</option>
                        </select>
                    </label>
                </template>
                <label v-if="draft.variant === 'timed'"
                    >每方用时
                    <select v-model="draft.clock">
                        <option v-for="(item, key) in timeControls" :key="key" :value="key"
                            >{{ item.minutes }} 分钟{{
                                item.bonus ? ' · 每步加 ' + item.bonus + ' 秒' : ''
                            }}</option
                        >
                    </select>
                </label>
                <label v-if="draft.variant === 'swap'"
                    >连珠规则
                    <select v-model="draft.restricted">
                        <option :value="false">自由连五</option>
                        <option :value="true">黑方禁手</option>
                    </select>
                </label>
                <label v-if="draft.variant === 'front'">
                    控站目标
                    <select v-model="draft.points">
                        <option v-for="n in railGoals" :key="n" :value="n">联盟 {{ n }} 分</option>
                    </select>
                </label>
                <label v-if="['four', 'front', 'raid'].includes(draft.variant)"
                    >战场情报
                    <select v-model="draft.open">
                        <option :value="false">{{
                            draft.variant === 'raid' ? '暗棋 · 敌方隐藏' : '暗棋 · 盟军可见'
                        }}</option>
                        <option :value="true">明棋 · 全盘可见</option>
                    </select>
                </label>

                <!-- 狼人杀角色配置 -->
                <template v-if="id === 'werewolf'">
                    <label v-if="draft.variant === 'moon'"
                        >四神配置
                        <select v-model="draft.pair" @change="draft.role = ''">
                            <option v-for="(pair, key) in moonPairs" :key="key" :value="key"
                                >预言家、女巫、{{ pair.join('、') }}</option
                            >
                        </select>
                    </label>
                    <label
                        >警长竞选
                        <select v-model="draft.badge">
                            <option :value="true">开启 · 1.5 票</option>
                            <option :value="false">关闭 · 一人一票</option>
                        </select>
                    </label>
                </template>

                <!-- 点将与身份练习 -->
                <template v-if="id === 'kingdoms'">
                    <label
                        >规则版本
                        <select v-model="draft.mode">
                            <option value="classic">经典版 · 108 张</option>
                            <option value="army">军争版 · 160 张</option>
                        </select>
                    </label>
                    <label
                        >你的武将
                        <select v-model="draft.hero" @change="setupAction.selectHero">
                            <option value="">随机点将</option>
                            <option
                                v-for="([name, skills, hp, faction], i) in generals"
                                :key="name"
                                :value="name"
                                >{{ i >= 25 ? '新 · ' : '' }}{{ faction }} · {{ name }} ·
                                {{ hp }} 血 · {{ skills }}</option
                            >
                        </select>
                    </label>
                    <label v-if="draft.variant === 'siege'">
                        同伴武将
                        <select v-model="draft.partner">
                            <option value="">随机同伴</option>
                            <option
                                v-for="[name, skills] in generals"
                                :key="name"
                                :disabled="draft.hero === name"
                                :value="name"
                                >{{ name }} · {{ skills }}</option
                            >
                        </select>
                    </label>
                </template>
                <label v-if="identities.length"
                    >你的身份
                    <select v-model="draft.role">
                        <option value="">随机身份</option>
                        <option v-for="name in identities" :key="name" :value="name">{{
                            name
                        }}</option>
                    </select>
                </label>
            </div>

            <!-- 所选玩法的规则与独有技能 -->
            <div v-if="hero" class="skills">
                <p v-for="skill in hero[1].split(' ')" :key="skill"
                    ><b>{{ skill }}</b
                    >　{{ skillRules[skill] }}</p
                >
            </div>
            <div class="brief">
                <p>{{ guide.intro }}</p>
                <details>
                    <summary>查看此玩法的详细规则</summary>
                    <p v-for="[title, text] in guide.rows" :key="title"
                        ><b>{{ title }}</b
                        >　{{ text }}</p
                    >
                </details>
            </div>
        </section>

        <!-- 取消不丢失当前进度 -->
        <footer>
            <small v-if="unfinished">开始后替换本局进度，未完成的对局不计战绩。</small>
            <div>
                <button @click="dialog.close()">取消</button>
                <button class="confirm" @click="setupAction.start">{{
                    draft.variant === 'challenge' ? '开始挑战' : '开始对局'
                }}</button>
            </div>
        </footer>
    </dialog>
</template>

<script setup>
    import { ref, computed, reactive } from 'vue';

    import {
        moonPairs,
        raceGoals,
        railGoals,
        challenges,
        matchModes,
        villageDeck
    } from '@/config/arcadeModes';
    import { oddsPieces, timeControls } from '@/config/chessPuzzles';
    import { generals } from '@/config/kingdomsArmy';
    import { roles, courtRoles, skillRules } from '@/config/kingdomsDeck';
    import { matchGuide } from '@/utils/games/matchGuide';

    const props = defineProps({
        game: { type: Object, required: true },
        cleared: { type: Array, required: true },
        unfinished: Boolean
    });
    const defaults = {
        variant: matchModes[props.game.id][0].id,
        side: 0,
        challenge: 0,
        size: 9,
        handicap: 2,
        goal: 3,
        points: 12,
        clock: 'quick',
        odds: 'knight',
        give: false,
        badge: false,
        role: '',
        pair: 'guard',
        restricted: true,
        open: false,
        mode: 'army',
        partner: '',
        hero: ''
    };
    const draft = reactive({ ...defaults });
    const id = props.game.id;
    const modes = matchModes[id];
    const puzzles = challenges[id] ?? [];
    const dialog = ref(null);
    const emit = defineEmits(['close', 'start', 'legend']);
    const hero = computed(
        () => id === 'kingdoms' && generals.find(([name]) => name === draft.hero)
    );
    const guide = computed(() => matchGuide(props.game, draft));
    const sideTitle = computed(() => {
        if (draft.variant === 'swap') return '开局职责';
        return id === 'kingdoms' ? '先手安排' : '你的执方';
    });
    const sides = computed(() => {
        if (draft.variant === 'swap') return ['摆子方 · 摆前三手', '选色方 · 决定是否交换'];
        if (['duel', 'pairs', 'stratagem'].includes(draft.variant)) return ['我先手', '对方先手'];
        if (id === 'chess') return ['白方 · 先行', '黑方 · 后行'];
        if (id === 'xiangqi') return ['红方 · 先行', '黑方 · 后行'];
        const preset = draft.variant === 'odds' || (draft.variant === 'race' && draft.handicap);
        if (id === 'go' && preset) return ['黑方 · 受让', '白方 · 让子先行'];
        if (['go', 'gomoku'].includes(id)) return ['黑方 · 先行', '白方 · 后行'];
        return null;
    });
    const identities = computed(() => {
        if (id === 'werewolf') return [...new Set(villageDeck(draft.variant, draft.pair))];
        if (id === 'kingdoms' && !sides.value && draft.variant !== 'siege')
            return [...new Set(draft.variant === 'court' ? courtRoles : roles)];
        return [];
    });

    const setupAction = {
        close() {
            if (dialog.value.returnValue === 'legend') emit('legend');
            else emit('close');
        },

        open(record) {
            dialog.value.returnValue = '';
            Object.assign(draft, defaults, record?.setup, {
                mode: record?.mode ?? 'army',
                hero: record?.hero ?? ''
            });
            if (draft.variant === 'race') draft.handicap = record.setup.handicap ?? 0;
            dialog.value.showModal();
            dialog.value.querySelector('.settings').scrollTop = 0;
        },

        selectHero() {
            if (draft.partner === draft.hero) draft.partner = '';
        },

        switchMode(variant) {
            if (draft.variant === variant) return;
            draft.variant = variant;
            draft.role = '';
            if (variant === 'race') draft.handicap = 0;
            if (variant === 'odds' && !draft.handicap) draft.handicap = 2;
            if (id === 'werewolf') draft.badge = variant !== 'village';
            if (variant === 'challenge') {
                const next = puzzles.findIndex((_, i) => !props.cleared.includes(i));
                draft.challenge = Math.max(0, next);
            }
        },

        puzzleSide(item) {
            if (item.fen?.endsWith(' b')) return '黑先';
            if (id === 'xiangqi') return '红先';
            if (id === 'chess') return '白先';
            const white = id === 'go' ? item.white : item.side === 1;
            return white ? '白先' : '黑先';
        },

        start() {
            const { mode, hero, variant } = draft;
            const setup = { variant };
            if (sides.value && variant !== 'challenge') setup.side = draft.side;
            if (identities.value.length) setup.role = draft.role;
            if (variant === 'siege' && draft.partner) setup.partner = draft.partner;
            if (variant === 'challenge') setup.challenge = draft.challenge;
            if (id === 'go' && variant !== 'challenge') {
                setup.size = draft.size;
                if (variant === 'odds' || (variant === 'race' && draft.handicap))
                    setup.handicap = draft.handicap;
                if (variant === 'race') setup.goal = draft.goal;
            }
            if (id === 'werewolf') Object.assign(setup, { pair: draft.pair, badge: draft.badge });
            if (id === 'xiangqi' && variant === 'odds')
                Object.assign(setup, { give: draft.give, odds: draft.odds });
            if (variant === 'timed') setup.clock = draft.clock;
            if (variant === 'swap') setup.restricted = draft.restricted;
            if (variant === 'front') setup.points = draft.points;
            if (['four', 'front', 'raid'].includes(variant)) setup.open = draft.open;
            dialog.value.close();
            emit('start', { mode, hero, setup });
        }
    };

    defineExpose({ open: setupAction.open });
</script>

<style scoped lang="scss">
    dialog.game-setup {
        margin: auto;
        position: fixed;
        width: min(670px, 95vw);
        max-width: 95vw;
        max-height: 90dvh;
        padding: 0;
        color: var(--ui-text);
        background: var(--ui-panel);
        border: 1px solid var(--trim);
        border-top: 3px solid var(--game-ink);
        border-radius: 9px;
        box-shadow: 0 24px 80px #01071488;
        &[open] {
            display: flex;
            flex-direction: column;
        }
        &::backdrop {
            background: #050c17be;
            backdrop-filter: blur(5px);
        }
        header,
        footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 10px;
            flex-shrink: 0;
            padding: 15px 22px;
        }
        header {
            background:
                linear-gradient(95deg, #101c26 15%, #0e1925e6 45%, #111a296b),
                var(--scene-art) center 37% / cover;
            color: #fff9ee;
            small {
                font: 11px var(--arcade-mono);
                letter-spacing: 0.2em;
                color: var(--game-ink);
            }
            h2 {
                font:
                    700 23px/1.4 'Songti SC',
                    serif;
                letter-spacing: 0.06em;
                margin: 2px 0 0;
                color: #fff9ee;
            }
            button {
                font-size: 22px;
                padding: 0;
                width: 34px;
                height: 34px;
            }
        }
        button,
        select {
            cursor: pointer;
            font: inherit;
            color: var(--ui-text);
            border: 1px solid var(--ui-line);
            background: var(--ui-raised);
            border-radius: 5px;
            padding: 8px 12px;
            min-width: 0;
            &:hover,
            &:focus-visible {
                border-color: var(--game-ink);
            }
            &:focus-visible {
                outline: 2px solid var(--game-ink);
                outline-offset: 2px;
            }
        }
        .settings {
            overflow: auto;
            min-height: 0;
            padding: 18px 22px;
            scrollbar-color: var(--trim) transparent;
            h3 {
                font-size: 15px;
                display: flex;
                justify-content: space-between;
                margin: 17px 0 9px;
            }
        }
        .legends {
            display: flex;
            justify-content: space-between;
            align-items: center;
            width: 100%;
            background: linear-gradient(115deg, var(--ui-raised), var(--ui-panel));
            border: 1px solid var(--trim);
            color: var(--game-ink);
            padding: 9px 12px;
            font-size: 13px;
            gap: 8px;
            flex-wrap: wrap;
            span {
                color: var(--ui-muted);
            }
        }
        .modes,
        .puzzles {
            display: grid;
            gap: 8px;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            button {
                text-align: left;
                position: relative;
                display: grid;
                column-gap: 10px;
                grid-template-columns: auto 1fr;
                align-items: center;
                padding: 12px;
                margin: 0;
                span {
                    font:
                        italic 18px Georgia,
                        serif;
                    color: var(--ui-muted);
                    grid-row: span 2;
                }
                em {
                    font: 600 10px/1.3 sans-serif;
                    padding: 1px 3px;
                    color: var(--game-ink);
                    border: 1px solid var(--trim);
                    border-radius: 3px;
                }
                strong,
                b {
                    font-size: 15px;
                }
                small {
                    font-size: 12px;
                    color: var(--ui-muted);
                    margin-top: 3px;
                }
                &[aria-pressed='true'] {
                    border-color: var(--game-ink);
                    color: var(--game-ink);
                    background:
                        linear-gradient(
                            105deg,
                            color-mix(in srgb, var(--game-ink) 17%, transparent),
                            transparent
                        ),
                        var(--ui-raised);
                    span {
                        color: inherit;
                    }
                    &::after {
                        content: '';
                        position: absolute;
                        right: 3px;
                        top: 3px;
                        border: 4px solid transparent;
                        border-top-color: currentColor;
                        border-right-color: currentColor;
                    }
                }
            }
        }
        .puzzles {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            button {
                padding: 8px;
                gap: 2px 6px;
                b {
                    font-size: 14px;
                }
            }
        }
        .fields {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
            gap: 12px;
            margin-top: 18px;
            label {
                font-size: 13px;
                color: var(--ui-muted);
                display: grid;
                gap: 6px;
                min-width: 0;
            }
            select {
                width: 100%;
                min-height: 40px;
            }
        }
        .brief,
        .skills {
            font-size: 13px;
            color: var(--ui-muted);
            padding: 10px 14px;
            margin-top: 16px;
            line-height: 1.75;
            background: var(--ui-base);
            border-left: 2px solid var(--trim);
            p {
                margin: 0;
            }
            summary,
            b {
                color: var(--game-ink);
            }
            details {
                margin-top: 6px;
                summary {
                    cursor: pointer;
                }
                p {
                    margin: 6px 0;
                }
            }
        }
        footer {
            border-top: 1px solid var(--ui-line);
            small {
                font-size: 12px;
                color: var(--ui-muted);
            }
            div {
                display: flex;
                gap: 8px;
                white-space: nowrap;
                margin-left: auto;
            }
            button {
                margin: 0;
            }
            .confirm {
                font-weight: 700;
                color: #102128;
                background: var(--game-ink);
            }
        }
        @media (max-width: 560px) {
            header,
            footer,
            .settings {
                padding: 12px;
            }
            header h2 {
                font-size: 19px;
            }
            .puzzles {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .modes button {
                padding: 10px;
                grid-template-columns: 1fr;
                span {
                    display: none;
                }
                strong {
                    font-size: 14px;
                }
            }
            .fields {
                grid-template-columns: 1fr;
            }
            footer {
                flex-wrap: wrap;
                button {
                    font-size: 14px;
                }
            }
        }
    }
</style>
