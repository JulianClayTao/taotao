<template>
    <div ref="hall" class="game-hall">
        <!-- 大厅入口、关键词搜索和随机开局 -->
        <header class="lobby-bar">
            <div class="wrap">
                <ReturnLink class="brand" to="/" aria-label="返回首页大厅"
                    ><BrandSeal /><b>TaoTao</b></ReturnLink
                >
                <ReturnLink class="hall-back" to="/" label="返回大厅" />

                <label class="game-search">
                    <el-icon aria-hidden="true"><Search /></el-icon>
                    <input
                        v-model="keyword"
                        type="search"
                        placeholder="搜索游戏或玩法"
                        aria-label="搜索游戏或玩法"
                    />
                </label>
                <button class="shuffle" :disabled="!visibleGames.length" @click="gameAction.random">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        aria-hidden="true"
                    >
                        <rect
                            x="3.6"
                            y="3.6"
                            width="16.8"
                            height="16.8"
                            rx="4"
                            transform="rotate(-15 12 12)"
                        />
                        <path
                            stroke-linecap="round"
                            stroke-width="2.8"
                            d="M7.1 9.2h.01M14.8 7.1h.01M12 12h.01M9.2 16.9h.01M16.9 14.8h.01"
                        />
                    </svg>
                    随机一局
                </button>
            </div>
        </header>

        <!-- 标题、玩法分区与本机收藏 -->
        <section class="shelf wrap" aria-labelledby="game-title">
            <div class="shelf-heading">
                <h1 id="game-title" data-entry-receiver>
                    <img
                        src="@/assets/boardgames/table.webp"
                        width="120"
                        height="80"
                        alt=""
                    />桌游馆
                </h1>
                <div class="filters" role="group" aria-label="游戏分类">
                    <button
                        v-for="item in groups"
                        :key="item"
                        :aria-pressed="filter === item"
                        @click="filter = item"
                        >{{ item }}</button
                    >
                    <button
                        class="saved"
                        :aria-pressed="filter === SAVED"
                        aria-label="我的收藏"
                        @click="filter = SAVED"
                    >
                        <el-icon aria-hidden="true"><StarFilled /></el-icon
                        ><span><span class="possessive">我的</span>收藏</span>
                    </button>
                </div>
            </div>
            <p v-if="warning" role="status" class="warning">{{ warning }}</p>

            <!-- 链接和收藏按钮分开，点星标不会打开游戏 -->
            <div
                ref="results"
                class="game-results"
                role="region"
                tabindex="0"
                aria-label="游戏目录"
            >
                <div v-if="visibleGames.length" class="game-grid">
                    <article v-for="game in visibleGames" :key="game.path" class="game-card">
                        <RouterLink
                            :to="game.path"
                            :data-tool-path="game.path"
                            class="cover-link"
                            @click.capture.left.exact="gameAction.remember(game.path)"
                        >
                            <div class="scene">
                                <img
                                    :src="getToolCover(game)"
                                    width="640"
                                    height="386"
                                    alt=""
                                    decoding="async"
                                />
                            </div>
                            <div class="caption">
                                <div>
                                    <h2>{{ game.name }}</h2>
                                    <p>{{ game.highlights }}</p>
                                </div>
                                <span class="play" aria-hidden="true">
                                    <svg viewBox="0 0 20 20" fill="currentColor">
                                        <path
                                            d="M5 4.5c0-1.6 1.4-2.3 2.8-1.5l9 5.4c1.3.8 1.3 2.4 0 3.2l-9 5.4C6.4 17.8 5 17.1 5 15.5z"
                                        />
                                    </svg>
                                </span>
                            </div>
                        </RouterLink>
                        <button
                            class="favorite"
                            :aria-pressed="favorites.includes(game.path)"
                            :aria-label="'收藏' + game.name"
                            :title="favorites.includes(game.path) ? '取消收藏' : '加入收藏'"
                            @click="gameAction.toggle(game.path)"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                stroke-linejoin="round"
                                stroke-width="2"
                                aria-hidden="true"
                            >
                                <path
                                    d="m12 2.6 3 6.1 6.8 1-4.9 4.8 1.1 6.7-6-3.2-6 3.2 1.1-6.7-4.9-4.8 6.8-1z"
                                />
                            </svg>
                        </button>
                    </article>
                </div>
                <div v-else class="empty-state">
                    <el-icon aria-hidden="true"
                        ><StarFilled v-if="emptyFavorites" /><Search v-else
                    /></el-icon>
                    <p role="status">{{
                        emptyFavorites
                            ? '点封面上的星星，把喜欢的游戏收藏到这里'
                            : '没有找到匹配的游戏'
                    }}</p>
                    <button @click="gameAction.reset">查看全部游戏</button>
                </div>
            </div>
        </section>
    </div>
</template>
<script setup>
    import { ref, watch, computed, nextTick, onMounted } from 'vue';
    import { useRouter } from 'vue-router';
    import { Search, StarFilled } from '@element-plus/icons-vue';

    import BrandSeal from '@/components/BrandSeal.vue';
    import ReturnLink from '@/components/ReturnLink.vue';

    import { tools, toolSection } from '@/config/tools';
    import { getToolCover } from '@/utils/toolCover';

    const SAVED = '我的收藏';
    const FAVORITES_KEY = 'taotao.games.favorites';
    const games = tools.filter((game) => toolSection(game) === 'games');
    const groups = Array.from(new Set(['全部游戏', ...games.map((game) => game.group)]));
    const router = useRouter();
    const history = router.options.history;
    const saved = history.state.catalogPosition;
    const hall = ref(null);
    const results = ref(null);
    const keyword = ref(saved?.keyword ?? '');
    const filter = ref([...groups, SAVED].includes(saved?.category) ? saved.category : groups[0]);
    const favorites = ref([]);
    const warning = ref('');

    const emptyFavorites = computed(() => filter.value === SAVED && !favorites.value.length);
    const visibleGames = computed(() => {
        const query = keyword.value.trim().toLowerCase();
        return games.filter((game) => {
            if (filter.value === SAVED) {
                if (!favorites.value.includes(game.path)) return false;
            } else if (filter.value !== groups[0] && game.group !== filter.value) return false;
            if (!query) return true;
            return [
                game.name,
                game.description,
                game.category,
                game.group,
                game.highlights,
                game.keywords
            ].some((text) => text?.toLowerCase().includes(query));
        });
    });

    watch([keyword, filter], () => {
        results.value.scrollTop = 0;
        hall.value.scrollTop = 0;
    });

    onMounted(async () => {
        try {
            const paths = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]');
            if (Array.isArray(paths)) {
                const known = new Set(paths);
                favorites.value = games
                    .filter((game) => known.has(game.path))
                    .map((game) => game.path);
            }
        } catch {
            warning.value = '未能读取本机收藏，仍可正常游戏。';
        }
        if (!saved) return;
        await nextTick();
        const panel = results.value;
        if (!panel) return;
        // 低高度的横屏窗口由外层滚动，常规视口只滚动游戏区。
        hall.value.scrollTop = saved.top;
        panel.scrollTop = saved.top;
        const link = panel.querySelector(`[data-tool-path="${CSS.escape(saved.path)}"]`);
        if (!link) return;
        link.focus({ preventScroll: true });
        const box = link.getBoundingClientRect();
        const area = panel.getBoundingClientRect();
        if (
            box.bottom <= Math.max(0, area.top) ||
            box.top >= Math.min(window.innerHeight, area.bottom)
        )
            link.scrollIntoView({ block: 'nearest' });
    });

    const gameAction = {
        remember(path) {
            history.replace(history.location, {
                catalogPosition: {
                    path,
                    keyword: keyword.value,
                    category: filter.value,
                    top: results.value.scrollTop + hall.value.scrollTop
                }
            });
        },

        random() {
            const list = visibleGames.value;
            if (!list.length) return;
            const game = list[Math.floor(Math.random() * list.length)];
            gameAction.remember(game.path);
            router.push(game.path);
        },

        toggle(path) {
            const list = favorites.value;
            favorites.value = list.includes(path)
                ? list.filter((entry) => entry !== path)
                : [...list, path];
            try {
                localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites.value));
                warning.value = '';
            } catch {
                warning.value = '无法保存收藏，本页内仍可使用。';
            }
        },

        reset() {
            keyword.value = '';
            filter.value = groups[0];
        }
    };
</script>
<style lang="scss" scoped>
    .game-hall {
        --forest: #174839;
        --action: #166448;
        --hue: #328465;
        --seal-size: 36px;
        --space: clamp(16px, 4.2vw, 72px);
        --gap: clamp(16px, 1.5vw, 24px);
        display: flex;
        flex-direction: column;
        height: 100%;
        background: radial-gradient(ellipse at 8% 0%, #f4ead7 0, transparent 39%), #faf8f1;
        color: #203b33;
        color-scheme: light;
        .wrap {
            width: min(100%, calc(1376px + var(--space) * 2));
            padding-inline: var(--space);
            margin-inline: auto;
        }
        button,
        input {
            font: inherit;
            color: inherit;
            border: none;
            background: none;
        }
        button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            white-space: nowrap;
        }
        button:disabled {
            opacity: 0.5;
            cursor: default;
        }
        a {
            color: inherit;
        }
        :is(a, button, .game-results):focus-visible {
            outline: 3px solid #218361;
            outline-offset: 3px;
        }
        .lobby-bar {
            border-bottom: 1px solid #e6e5d9;
            background: #fffef9;
            .wrap {
                display: flex;
                align-items: center;
                gap: clamp(12px, 1.4vw, 24px);
                padding-block: clamp(12px, 1.8vh, 21px);
            }
            .brand {
                display: flex;
                align-items: center;
                gap: 6px;
                font:
                    italic 700 26px Georgia,
                    serif;
                color: var(--forest);
                border-radius: 5px;
            }
            .hall-back {
                padding: 8px 0 8px 20px;
                border-left: 1px solid #deded3;
                font-size: 15px;
                font-weight: 600;
                color: #52665d;
                &:hover {
                    color: var(--action);
                }
            }
            .game-search {
                display: flex;
                align-items: center;
                gap: 10px;
                width: clamp(240px, 23vw, 356px);
                margin-left: auto;
                padding: 0 14px;
                border: 1px solid #dcdfd6;
                border-radius: 10px;
                background: #f8f8f3;
                font-size: 19px;
                color: #667a71;
                input {
                    width: 100%;
                    min-width: 0;
                    height: 42px;
                    font-size: 15px;
                    outline: none;
                    color: var(--forest);
                    &::placeholder {
                        color: #718078;
                    }
                }
                &:focus-within {
                    border-color: var(--action);
                    box-shadow: 0 0 0 3px #17674c16;
                    background: #fff;
                }
            }
            .shuffle {
                min-height: 44px;
                gap: 8px;
                padding-inline: 19px;
                border-radius: 10px;
                background: var(--action);
                color: white;
                font-weight: 700;
                font-size: 15px;
                svg {
                    width: 21px;
                    height: 21px;
                }
                &:enabled:hover {
                    background: #0e5039;
                }
            }
        }
        .shelf {
            display: flex;
            flex-direction: column;
            flex: 1;
            min-height: 0;
            .shelf-heading {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 16px;
                padding-block: clamp(18px, 3.1vh, 40px) clamp(12px, 2vh, 26px);
            }
            h1 {
                display: flex;
                align-items: center;
                gap: 10px;
                font-size: clamp(32px, 2.8vw, 44px);
                line-height: 1.25;
                letter-spacing: 0.03em;
                font-weight: 900;
                color: var(--forest);
                img {
                    width: auto;
                    margin-left: -0.34em;
                    height: clamp(62px, 8.7vh, 88px);
                }
            }
            .filters {
                display: flex;
                gap: 6px;
                align-items: center;
                button {
                    padding: 0 17px;
                    min-height: 42px;
                    border-radius: 9px;
                    font-size: 16px;
                    font-weight: 600;
                    color: #57655c;
                    &:hover {
                        background: #e9ede3;
                    }
                    &[aria-pressed='true'] {
                        color: #fff;
                        background: var(--action);
                    }
                }
                .saved {
                    gap: 6px;
                    .el-icon {
                        font-size: 21px;
                        color: #d99420;
                    }
                    &[aria-pressed='true'] .el-icon {
                        color: #ffcf5b;
                    }
                }
            }
            .warning {
                margin-bottom: 10px;
                font-size: 14px;
                color: #924a1a;
            }
        }
        .game-results {
            min-height: 0;
            flex: 1;
            padding: 8px 12px 28px;
            margin: 0 -12px;
            overflow-y: auto;
            scroll-padding-block: 10px;
            scrollbar-width: thin;
            scrollbar-color: #b8c8bb transparent;
            border-radius: 10px;
            .game-grid {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: var(--gap);
            }
            .empty-state {
                padding: clamp(36px, 13vh, 130px) 0;
                text-align: center;
                font-size: 16px;
                color: #566961;
                .el-icon {
                    font-size: 48px;
                    color: #9aae9e;
                }
                p {
                    margin: 14px 0 22px;
                }
                button {
                    min-height: 44px;
                    padding: 0 18px;
                    background: var(--action);
                    color: #fff;
                    border-radius: 9px;
                }
            }
        }
        .game-card {
            position: relative;
            background: white;
            border-radius: 16px;
            box-shadow:
                0 1px 2px #5545290e,
                0 5px 14px #4537100a,
                0 0 0 1px #57380d0a;
            .cover-link {
                display: flex;
                flex-direction: column;
                height: 100%;
                border-radius: inherit;
                overflow: hidden;
            }
            .scene {
                aspect-ratio: 640 / 386;
                background: #e8ebdb;
                overflow: hidden;
                img {
                    display: block;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }
            }
            .favorite {
                position: absolute;
                right: 10px;
                top: 10px;
                width: 36px;
                height: 36px;
                background: #fffef5f2;
                border-radius: 50%;
                color: #4f5749;
                box-shadow: 0 1px 5px #462d1420;
                svg {
                    width: 20px;
                    height: 20px;
                    fill: none;
                }
                &:hover {
                    color: #9b640b;
                    background: #fff;
                }
                &[aria-pressed='true'] {
                    color: #bc7611;
                    svg {
                        fill: #ffbc38;
                    }
                }
                &:focus-visible {
                    outline-color: white;
                    box-shadow: 0 0 0 3px #18583f;
                }
            }
            .caption {
                display: flex;
                flex: 1;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: clamp(14px, 1.22vw, 19px) clamp(15px, 1.35vw, 22px);
                h2 {
                    font-size: clamp(20px, 1.5vw, 24px);
                    line-height: 1.3;
                    font-weight: 750;
                    letter-spacing: 0.02em;
                }
                p {
                    margin-top: 6px;
                    font-size: clamp(13px, 1.04vw, 15px);
                    line-height: 1.5;
                    color: #69766f;
                }
                .play {
                    display: grid;
                    place-items: center;
                    width: 40px;
                    height: 40px;
                    flex: none;
                    background: #eaf4ed;
                    color: var(--action);
                    border-radius: 50%;
                    svg {
                        width: 19px;
                        height: 19px;
                    }
                }
            }
            .cover-link:is(:hover, :focus-visible) .play {
                color: white;
                background: var(--action);
            }
            @media (hover: hover) and (prefers-reduced-motion: no-preference) {
                transition:
                    transform 170ms ease,
                    box-shadow 170ms ease;
                .scene img {
                    transition: transform 240ms ease-out;
                }
                &:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 8px 18px #44361717;
                    .scene img {
                        transform: scale(1.035);
                    }
                }
            }
        }
        @media (min-width: 1081px) and (max-height: 810px) {
            .lobby-bar .wrap {
                padding-block: 10px;
            }
            .shelf .shelf-heading {
                padding-block: 14px 10px;
            }
            .shelf h1 img {
                height: 58px;
            }
            .game-card {
                .caption {
                    padding-block: 12px;
                }
            }
        }
        @media (max-width: 1080px) {
            .game-results .game-grid {
                grid-template-columns: repeat(3, minmax(0, 1fr));
            }
        }
        @media (max-width: 830px) {
            .game-results .game-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .shelf .filters {
                gap: 2px;
                button {
                    padding-inline: 10px;
                    font-size: 15px;
                }
            }
        }
        @media (max-width: 700px) {
            --space: 16px;
            --gap: 14px;
            --seal-size: 30px;
            .lobby-bar {
                .wrap {
                    flex-wrap: wrap;
                    gap: 10px 12px;
                    padding-block: 10px 12px;
                }
                .brand {
                    font-size: 22px;
                    gap: 4px;
                }
                .hall-back {
                    font-size: 14px;
                    padding-left: 12px;
                }
                .shuffle {
                    margin-left: auto;
                    min-height: 38px;
                    font-size: 14px;
                    padding-inline: 12px;
                    gap: 5px;
                }
                .game-search {
                    width: 100%;
                    order: 1;
                    input {
                        height: 38px;
                        font-size: 16px;
                    }
                }
            }
            .shelf {
                .shelf-heading {
                    flex-direction: column;
                    align-items: stretch;
                    gap: 10px;
                    padding-block: 12px 8px;
                }
                h1 {
                    font-size: 28px;
                    gap: 6px;
                    img {
                        height: 50px;
                    }
                }
                .filters {
                    justify-content: space-between;
                    button {
                        padding-inline: clamp(5px, 1.65vw, 12px);
                        font-size: 14px;
                        min-height: 38px;
                    }
                    .saved {
                        gap: 3px;
                        .possessive {
                            display: none;
                        }
                        .el-icon {
                            font-size: 18px;
                        }
                    }
                }
            }
            .game-card {
                border-radius: 12px;
                .scene {
                    aspect-ratio: 1.5;
                }
                .favorite {
                    top: 5px;
                    right: 5px;
                    width: 31px;
                    height: 31px;
                    svg {
                        width: 17px;
                        height: 17px;
                    }
                    &::after {
                        content: '';
                        position: absolute;
                        inset: -5px;
                    }
                }
                .caption {
                    padding: 11px 12px;
                    display: grid;
                    grid-template-columns: 1fr auto;
                    row-gap: 4px;
                    > div {
                        display: contents;
                    }
                    h2 {
                        font-size: 18px;
                    }
                    .play {
                        grid-row: 1;
                        grid-column: 2;
                        width: 26px;
                        height: 26px;
                        svg {
                            width: 14px;
                            height: 14px;
                        }
                    }
                    p {
                        grid-column: 1/-1;
                        margin: 0;
                        font-size: 13px;
                    }
                }
            }
        }
        @media (max-width: 374px) {
            --space: 12px;
            --gap: 10px;
            .lobby-bar .brand b {
                display: none;
            }
            .shelf .filters button {
                min-width: 36px;
                font-size: 13px;
                padding-inline: 4px;
            }
            .game-card .caption {
                padding: 9px;
                h2 {
                    font-size: 16px;
                }
                p {
                    font-size: 12px;
                }
            }
        }
        // 手机横屏缩成两行导航，第一排游戏仍能直接开启。
        @media (max-height: 545px) and (min-width: 540px) {
            --space: 16px;
            --gap: 12px;
            --seal-size: 28px;
            .lobby-bar {
                .wrap {
                    gap: 10px;
                    padding-block: 7px;
                }
                .brand b {
                    display: none;
                }
                .hall-back {
                    font-size: 14px;
                    padding-left: 10px;
                }
                .game-search {
                    width: min(35vw, 285px);
                    order: 0;
                    padding-inline: 10px;
                    input {
                        height: 36px;
                    }
                }
                .shuffle {
                    min-height: 38px;
                    margin-left: 0;
                    padding-inline: 12px;
                }
            }
            .shelf {
                .shelf-heading {
                    flex-direction: row;
                    align-items: center;
                    padding-block: 9px 2px;
                }
                h1 {
                    font-size: 23px;
                    gap: 4px;
                    img {
                        height: 42px;
                    }
                }
                .filters {
                    gap: 3px;
                    button {
                        font-size: 14px;
                        min-height: 36px;
                        padding-inline: 7px;
                    }
                    .saved .possessive {
                        display: none;
                    }
                }
            }
            .game-results .game-grid {
                grid-template-columns: repeat(auto-fill, minmax(174px, 1fr));
            }
            .game-card {
                .scene {
                    aspect-ratio: 1.76;
                }
                .caption {
                    padding: 9px 11px;
                    h2 {
                        font-size: 17px;
                    }
                    p {
                        margin-top: 2px;
                        font-size: 12px;
                    }
                    .play {
                        width: 28px;
                        height: 28px;
                    }
                }
            }
        }
        @media (max-height: 545px) {
            overflow-y: auto;
            .shelf,
            .game-results {
                flex: none;
                overflow: visible;
            }
        }
    }
</style>
