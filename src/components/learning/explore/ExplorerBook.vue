<template>
    <!-- 原生模态框保留课堂进度，关闭后焦点回到原按钮 -->
    <Teleport to="body">
        <dialog
            class="fieldbook lesson-dialog"
            ref="popup"
            aria-label="探险家护照与收藏图鉴"
            @cancel.prevent="emit('close')"
            @click.self="emit('close')"
        >
            <div class="inside">
                <header>
                    <div class="identity">
                        <el-icon><Compass /></el-icon>
                        <div
                            ><h2>探险家护照</h2
                            ><small
                                >{{ stars }} / {{ total }} 星章　·　{{ earned }} /
                                {{ cards.length }} 收藏</small
                            ></div
                        >
                    </div>
                    <button class="close" aria-label="关闭护照" @click="emit('close')">×</button>
                </header>
                <nav aria-label="护照栏目">
                    <button
                        v-for="(title, n) in tabs"
                        :key="n"
                        :aria-pressed="tab === n"
                        @click="albumAction.tab(n)"
                        >{{ title }}</button
                    >
                </nav>

                <!-- 六馆印章和接续入口 -->
                <section class="seals" v-if="!tab">
                    <article
                        v-for="hall in halls"
                        :key="hall.course"
                        :style="albumAction.colors(hall.course)"
                    >
                        <div class="cover">
                            <img :src="records[hall.course].artwork.cover" alt="" />
                            <div
                                ><h3>{{ records[hall.course].name }}</h3>
                                <small
                                    >★ {{ hall.count }} / {{ hall.total }}　·　收藏
                                    {{ hall.found }} 张</small
                                ></div
                            >
                        </div>
                        <progress
                            :value="hall.count"
                            :max="hall.total"
                            :aria-label="records[hall.course].name"
                        ></progress>
                        <div class="badges">
                            <span
                                v-for="(goal, i) in [1, Math.ceil(hall.total / 2), hall.total]"
                                :key="goal"
                                :class="{ stamped: hall.count >= goal }"
                                >{{ ranks[i] }} {{ goal }}★</span
                            >
                        </div>
                        <div class="actions"
                            ><button @click="albumAction.filter(hall.course)">看图鉴</button>
                            <button
                                class="primary"
                                @click="albumAction.go(hall.next || hall.cards[0].link)"
                                >{{ hall.count === hall.total ? '再体验' : '去探索' }} →</button
                            ></div
                        >
                    </article>
                </section>

                <!-- 可筛选图鉴和自由布置的六格展柜 -->
                <template v-else>
                    <div class="filters" v-if="tab === 1">
                        <select aria-label="选择场馆" v-model="group" @change="albumAction.reset">
                            <option value="">全部场馆</option>
                            <option v-for="hall in halls" :key="hall.course" :value="hall.course">{{
                                records[hall.course].name
                            }}</option>
                        </select>
                        <button
                            v-for="(title, n) in ['全部', '已发现', '待发现']"
                            :key="n"
                            :aria-pressed="status === n"
                            @click="
                                status = n;
                                albumAction.reset();
                            "
                            >{{ title }}</button
                        >
                    </div>
                    <p v-else>最多展出六件收藏。按加入顺序摆放，点选展品可以调整位置。</p>
                    <div class="album">
                        <div class="sheets">
                            <div class="tiles">
                                <button
                                    v-for="card in visible"
                                    :key="card.id"
                                    :class="{ locked: !card.earned }"
                                    :aria-pressed="card === selected"
                                    :style="albumAction.colors(card.course)"
                                    @click="chosen = card.id"
                                >
                                    <CollectionArt :card="card" />
                                    <b>{{ card.name }}</b>
                                    <small>{{ card.earned ? '★ 已发现' : '待发现' }}</small>
                                </button>
                                <button
                                    v-for="n in empty"
                                    :key="'space' + n"
                                    class="slot"
                                    @click="
                                        albumAction.filter('');
                                        status = 1;
                                    "
                                    >＋ 选收藏</button
                                >
                            </div>
                            <div class="pager" v-if="tab === 1">
                                <button
                                    aria-label="上一页"
                                    :disabled="page === 0"
                                    @click="albumAction.page(-1)"
                                    >‹</button
                                >
                                <span>{{ page + 1 }} / {{ pages }}　·　{{ list.length }} 张</span>
                                <button
                                    aria-label="下一页"
                                    :disabled="page + 1 >= pages"
                                    @click="albumAction.page(1)"
                                    >›</button
                                >
                            </div>
                        </div>
                        <article
                            v-if="selected"
                            class="details"
                            :style="albumAction.colors(selected.course)"
                        >
                            <div class="big" :class="{ locked: !selected.earned }"
                                ><CollectionArt :card="selected"
                            /></div>
                            <div>
                                <h3>{{ selected.name }}</h3>
                                <small>{{
                                    selected.earned
                                        ? selected.tag
                                        : records[selected.course].name + ' · 待发现'
                                }}</small>
                                <p>{{
                                    selected.earned
                                        ? selected.note
                                        : '完成「' + selected.link.label + '」就能收藏这张卡片。'
                                }}</p>
                            </div>
                            <div class="actions">
                                <button
                                    v-if="tab === 2"
                                    :disabled="selected.id === showcase[0]"
                                    @click="albumAction.first"
                                    >移到首位</button
                                >
                                <button v-if="selected.earned" @click="albumAction.toggle">{{
                                    showcase.includes(selected.id) ? '移出展柜' : '放入展柜'
                                }}</button>
                                <button
                                    v-if="tab === 1"
                                    class="primary"
                                    @click="albumAction.go(selected.link)"
                                    >{{ selected.earned ? '再体验' : '去发现' }} →</button
                                >
                            </div>
                        </article>
                        <article v-else class="blank"
                            ><h3>{{ tab === 2 ? '我的第一件藏品' : '没有符合筛选的卡片' }}</h3>
                            <p>{{
                                tab === 1 && status === 2
                                    ? '都找齐啦！换一个馆继续探索吧。'
                                    : '完成一次探索，收集属于你的发现。'
                            }}</p>
                            <button @click="albumAction.tab(0)">去看看六个馆</button></article
                        >
                    </div>
                </template>
                <footer role="status">{{
                    notice || '每关只收一枚星章，同一张卡片可以在不同关卡发现。'
                }}</footer>
            </div>
        </dialog>
    </Teleport>
</template>

<script setup>
    import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
    import { useRouter } from 'vue-router';
    import { Compass } from '@element-plus/icons-vue';

    import CollectionArt from './CollectionArt.vue';

    import { lessons } from '@/config/learning';
    import { readPassport, readShowcase, saveShowcase } from '@/services/learning/passport';

    const props = defineProps({ course: String, book: Object, discovery: Boolean });
    const tabs = ['六馆印章', '收藏图鉴', '我的展柜'];
    const ranks = ['初访', '深入', '全通'];
    const size = 6;
    const router = useRouter();
    const popup = ref(null);
    const records = Object.fromEntries(lessons.map((lesson) => [lesson.id, lesson]));
    const halls = readPassport(props.course, props.book);
    const cards = halls.flatMap((h) => h.cards);
    const total = halls.reduce((sum, h) => sum + h.total, 0);
    const stars = halls.reduce((sum, h) => sum + h.count, 0);
    const earned = cards.filter((card) => card.earned).length;
    const showcase = ref(readShowcase(cards));
    const tab = ref(0);
    const page = ref(0);
    const chosen = ref('');
    const group = ref(props.course || '');
    const status = ref(0);
    const notice = ref('');

    const emit = defineEmits(['close', 'open']);

    const list = computed(() => {
        if (tab.value === 2)
            return showcase.value.map((id) => cards.find((card) => card.id === id));
        return cards.filter((card) => {
            if (group.value && card.course !== group.value) return false;
            if (status.value === 1) return card.earned;
            if (status.value === 2) return !card.earned;
            return true;
        });
    });
    const pages = computed(() => Math.max(1, Math.ceil(list.value.length / size)));
    const visible = computed(() => list.value.slice(page.value * size, (page.value + 1) * size));
    const selected = computed(
        () => visible.value.find((card) => card.id === chosen.value) || visible.value[0]
    );
    const empty = computed(() => (tab.value === 2 ? size - visible.value.length : 0));
    onMounted(() => {
        if (props.discovery) {
            const recent = halls.find((hall) => hall.course === props.course)?.recent;
            tab.value = 1;
            const index = list.value.findIndex((card) => card.id === recent);
            if (index >= 0) {
                page.value = Math.floor(index / size);
                chosen.value = recent;
            }
        }
        popup.value.showModal();
    });

    onBeforeUnmount(() => popup.value?.close());
    const albumAction = {
        colors(course) {
            const { ink, tint } = records[course].artwork;
            return { '--ink': ink, '--tint': tint };
        },

        reset() {
            page.value = 0;
            chosen.value = '';
            notice.value = '';
        },

        tab(i) {
            tab.value = i;
            albumAction.reset();
        },

        filter(id) {
            group.value = id;
            status.value = 0;
            albumAction.tab(1);
        },

        page(n) {
            chosen.value = '';
            page.value += n;
            notice.value = '';
        },

        save(message) {
            notice.value = saveShowcase(showcase.value)
                ? message
                : '无法写入本机，调整只在当前护照生效。';
        },

        toggle() {
            const { id, name } = selected.value;
            if (showcase.value.includes(id)) {
                showcase.value = showcase.value.filter((key) => key !== id);
                albumAction.save(name + '已移出展柜，卡片仍在图鉴里。');
                return;
            }
            if (showcase.value.length === size) {
                notice.value = '展柜满了，先移出一件收藏再放入。';
                return;
            }
            showcase.value.push(id);
            albumAction.save(name + '已放入我的展柜。');
        },

        first() {
            const { id, name } = selected.value;
            showcase.value = [id, ...showcase.value.filter((key) => key !== id)];
            albumAction.save(name + '已移到首位。');
        },

        go(link) {
            emit('close');
            if (props.course === link.course) emit('open', link);
            else
                router.push({
                    name: link.course,
                    query: { chapter: link.chapter, task: link.key }
                });
        }
    };
</script>

<style scoped lang="scss">
    .fieldbook {
        margin: auto;
        padding: 0;
        border: none;
        border-radius: 20px;
        background: #f4f7ed;
        color: #20464c;
        width: min(950px, 96vw);
        max-height: 94dvh;
        box-shadow: 0 24px 90px #052f4940;
        font:
            600 16px/1.45 'Microsoft YaHei',
            sans-serif;
        overscroll-behavior: contain;
        &::backdrop {
            background: #0e314c99;
        }
        .inside {
            padding: 22px;
            display: grid;
            gap: 14px;
        }
        h2,
        h3,
        p {
            margin: 0;
        }
        h3 {
            color: var(--ink, #194044);
            font-size: 19px;
        }
        small {
            font-size: 13px;
        }
        header,
        .identity,
        nav,
        .cover,
        .actions,
        .badges,
        .pager,
        .filters {
            display: flex;
            align-items: center;
            gap: 9px;
        }
        header {
            justify-content: space-between;
        }
        .identity .el-icon {
            font-size: 36px;
            padding: 8px;
            box-sizing: content-box;
            color: #fff3ae;
            background: #126955;
            border-radius: 15px;
        }
        button {
            border: 1px solid #cce1db;
            border-radius: 10px;
            background: white;
            color: inherit;
            cursor: pointer;
            font: inherit;
            padding: 8px 14px;
            min-height: 40px;
            line-height: 1.25;
            &:hover,
            &:focus-visible {
                border-color: #227564;
            }
            &:disabled {
                cursor: default;
                opacity: 0.5;
            }
        }
        button.primary,
        nav [aria-pressed='true'],
        .filters button[aria-pressed='true'] {
            background: var(--ink, #126955);
            color: white;
        }
        .close {
            font-size: 25px;
            padding: 4px 12px;
        }
        nav button,
        .actions button,
        .filters button {
            flex: 1;
        }
        .seals,
        .tiles {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 12px;
        }
        article {
            padding: 14px;
            border-radius: 14px;
            background: white;
            display: grid;
            gap: 10px;
            align-content: center;
            box-shadow: 0 3px 0 #2246360c;
        }
        .cover img {
            width: 28%;
            border-radius: 12px;
            background: var(--tint);
            padding: 5px;
        }
        progress {
            width: 100%;
            accent-color: var(--ink);
            height: 10px;
        }
        .badges {
            gap: 4px;
            span {
                flex: 1;
                padding: 5px 0;
                text-align: center;
                white-space: nowrap;
                border: 1px dashed #b7c8c0;
                color: #627774;
                border-radius: 7px;
                font-size: 12px;
            }
            .stamped {
                color: var(--ink);
                background: var(--tint);
                border-color: var(--ink);
                transform: rotate(-3deg);
            }
        }
        .actions button,
        .filters button {
            font-size: 14px;
            padding: 7px 4px;
        }
        .filters select {
            --ink: #20464c;
            --accent: #126955;
            max-width: 44%;
        }
        .album {
            display: grid;
            grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
            gap: 12px;
        }
        .tiles {
            button {
                display: grid;
                grid-template-rows: minmax(0, 1fr) auto auto;
                gap: 4px;
                height: clamp(126px, 20vh, 174px);
                padding: 7px;
                color: var(--ink);
                font-size: 14px;
                &[aria-pressed='true'] {
                    background: var(--tint);
                    border-color: var(--ink);
                    box-shadow: inset 0 0 0 1px var(--ink);
                }
                small {
                    font-size: 12px;
                }
            }
            button.slot {
                display: block;
                border: 2px dashed #c0d9cd;
                color: #4c786f;
                background: #ffffff6b;
            }
        }
        .locked .token {
            filter: grayscale(1);
            opacity: 0.55;
        }
        .pager {
            justify-content: center;
            margin-top: 10px;
            font-size: 14px;
            button {
                font-size: 22px;
                padding: 3px 14px;
            }
        }
        .details {
            align-content: space-between;
            .big {
                height: clamp(120px, 20vh, 190px);
                border-radius: 12px;
                background: var(--tint);
                padding: 10px;
            }
            p {
                font-size: 15px;
                margin-top: 6px;
            }
        }
        footer {
            font-size: 13px;
            color: #456764;
            text-align: center;
        }
        @media (max-width: 850px) {
            .seals {
                grid-template-columns: 1fr 1fr;
            }
            .inside {
                gap: 10px;
                padding: 14px;
            }
        }
        @media (max-width: 650px) {
            .inside {
                padding: 10px;
                gap: 9px;
            }
            h2 {
                font-size: 20px;
            }
            h3 {
                font-size: 16px;
            }
            .identity .el-icon {
                font-size: 25px;
            }
            small {
                font-size: 12px;
            }
            .filters select {
                --text-inset: 7px;
                --arrow-inset: 7px;
                --arrow-size: 12px;
                font-size: 13px;
                min-height: 36px;
            }
            button {
                padding: 6px 4px;
                font-size: 13px;
                min-height: 36px;
            }
            .actions,
            .filters,
            .cover,
            nav {
                gap: 4px;
            }
            .actions button,
            .filters button {
                font-size: 12px;
            }
            .seals,
            .tiles {
                gap: 7px;
            }
            .seals article {
                padding: 9px;
                gap: 6px;
                .cover {
                    flex-direction: column;
                    text-align: center;
                    img {
                        width: 56px;
                    }
                }
                .badges span {
                    font-size: 10px;
                    white-space: normal;
                }
            }
            .album {
                grid-template-columns: minmax(0, 1fr);
            }
            .tiles button {
                font-size: 12px;
                height: clamp(93px, 14vh, 131px);
                padding: 4px;
            }
            .details {
                grid-template-columns: 32% 1fr;
                align-items: center;
                padding: 9px;
                gap: 6px;
                .big {
                    height: 95px;
                    padding: 3px;
                }
                p {
                    font-size: 13px;
                }
                .actions {
                    grid-column: 1/-1;
                }
            }
            footer {
                font-size: 12px;
            }
        }
    }
</style>
