<template>
    <!-- 实验单可带上当前搭建图样和已完成的观察，照片、手绘及录音不参与打印 -->
    <Teleport to="body">
        <dialog
            ref="popup"
            class="lab-sheet"
            aria-label="实验单预览"
            @cancel.prevent="emit('close')"
            @click.self="emit('close')"
        >
            <nav>
                <label v-if="completed.length"
                    ><input type="checkbox" v-model="include" />带上最近记录</label
                >
                <b v-else-if="sketch?.data">附探索图纸</b>
                <b v-else>{{ sketch ? '附当前摆法' : '空白实验单' }}</b>
                <button @click="sheetAction.print">打印 / 存 PDF</button>
                <button aria-label="关闭实验单" @click="emit('close')">×</button>
            </nav>

            <article>
                <header>
                    <div
                        >小小创造家　/　{{ project.group.name }}　·　{{
                            levels[project.level]
                        }}</div
                    >
                    <span>约 {{ project.minutes }} 分钟</span>
                </header>
                <h1>{{ project.title }}</h1>
                <div class="name">小小研究员　____________　　 日期　____________</div>
                <section>
                    <h2>01　准备材料</h2>
                    <p>{{ project.supply }}</p>
                    <p class="safety">请大人陪同。{{ project.group.safety }}</p>
                </section>
                <section>
                    <h2>02　我的猜想</h2>
                    <p>{{ project.prompt }}</p>
                    <div class="options"
                        ><span v-for="v in answers" :key="v">□ {{ v }}</span></div
                    >
                </section>
                <section>
                    <h2>03　一步一步做</h2>
                    <p v-for="(step, i) in project.steps" :key="i">□　{{ i + 1 }}. {{ step }}</p>
                </section>

                <!-- 观察区留出第二轮的位置，方便直接比较 -->
                <section>
                    <h2
                        >04　观察并记录 ·
                        {{ hasCounts(project) ? project.measure : '观察结果' }}</h2
                    >
                    <div class="rounds">
                        <div v-for="(row, i) in rows" :key="i">
                            <b>第 {{ offset + i + 1 }} 次</b>
                            <p v-if="row"
                                >我猜 {{ answers[row.guess] }}<br />{{
                                    roundOutcome(project, row)
                                }}</p
                            >
                            <template v-else-if="hasCounts(project)">
                                <p v-for="v in project.options" :key="v">{{ v }}　________</p>
                            </template>
                            <p v-else>我看到或听到的现象</p>
                        </div>
                    </div>
                </section>
                <section>
                    <h2>05　画下发现</h2>
                    <TownSheet v-if="sketch?.data" :kind="project.group.id" :sketch="sketch" />
                    <PlanGrid v-else-if="sketch" :kind="project.group.id" :sketch="sketch" />
                    <div v-else class="sketch">
                        <span>我只改变了 ____________________</span>
                        <span>我还想试 ______________________</span>
                    </div>
                </section>
                <footer>和家人说一说　{{ project.questions[0][0] }}？</footer>
            </article>
        </dialog>
    </Teleport>
</template>
<script setup>
    import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

    import PlanGrid from './PlanGrid.vue';
    import TownSheet from './TownSheet.vue';

    import { levels } from '@/config/maker/catalog';
    import { hasCounts, roundOutcome } from '@/services/learning/makerLog';

    const props = defineProps({ project: Object, rounds: Array, sketch: Object });
    const answers = [...props.project.options, '差不多', '还没想好'];
    const popup = ref(null);
    const include = ref(false);
    const emit = defineEmits(['close']);
    const completed = computed(() => (props.rounds || []).filter((row) => row.finished));
    const offset = computed(() => (include.value ? Math.max(0, completed.value.length - 2) : 0));
    const rows = computed(() => {
        const last = include.value ? completed.value.slice(-2) : [];
        return [last[0], last[1]];
    });

    onMounted(() => popup.value.showModal());
    onBeforeUnmount(() => popup.value?.close());

    const sheetAction = {
        print() {
            window.print();
        }
    };
</script>
<style scoped lang="scss">
    .lab-sheet {
        width: min(96vw, 740px);
        max-width: 96vw;
        max-height: 94dvh;
        margin: auto;
        padding: 0;
        border: 0;
        border-radius: 14px;
        color: #234457;
        overflow: auto;
        font:
            500 16px/1.5 'Microsoft YaHei',
            sans-serif;
        &::backdrop {
            background: #0a2e49ac;
        }
        nav,
        header,
        .options,
        .rounds {
            display: flex;
            gap: 10px;
            align-items: center;
        }
        nav {
            position: sticky;
            top: 0;
            background: #e4f7f2;
            color: #185d57;
            padding: 12px;
            > :first-child {
                margin-right: auto;
            }
            label {
                cursor: pointer;
                display: flex;
                gap: 5px;
                align-items: center;
            }
            input {
                accent-color: #087966;
                width: 17px;
                height: 17px;
            }
            button {
                border: none;
                border-radius: 9px;
                background: #096e63;
                color: white;
                padding: 9px 13px;
                font: inherit;
                font-weight: 700;
                cursor: pointer;
                &:last-child {
                    background: white;
                    color: #174d51;
                }
            }
        }
        article {
            padding: 26px 7%;
            background: white;
            overflow-wrap: anywhere;
        }
        header {
            justify-content: space-between;
            border-bottom: 2px solid #176d66;
            color: #176d66;
            font-weight: 700;
            padding-bottom: 6px;
        }
        h1 {
            font-size: 1.65em;
            margin: 10px 0 5px;
        }
        h2 {
            font-size: 1.14em;
            margin: 0 0 4px;
            color: #125f60;
        }
        p {
            margin: 4px 0;
        }
        .safety {
            color: #7d4d28;
        }
        section {
            margin-top: 18px;
        }
        .options {
            flex-wrap: wrap;
            gap: 3px 19px;
        }
        .rounds {
            align-items: stretch;
            > div {
                flex: 1;
                padding: 10px;
                min-height: 95px;
                border: 1px solid #739ca0;
                border-radius: 8px;
            }
        }
        .sketch {
            padding: 12px;
            min-height: 135px;
            display: grid;
            align-content: space-between;
            gap: 15px;
            border: 1px dashed #739ca0;
            border-radius: 8px;
        }
        footer {
            font-weight: 700;
            border-top: 1px solid #739ca0;
            margin-top: 19px;
            padding-top: 10px;
        }
        @media screen and (max-width: 530px) {
            font-size: 14px;
            nav {
                padding: 8px;
                gap: 5px;
                font-size: 13px;
                button {
                    padding: 8px;
                }
            }
            article {
                padding: 14px;
            }
        }
    }
    @media print {
        :global(body:has(> dialog.lab-sheet[open]) > :not(dialog.lab-sheet)) {
            display: none !important;
        }
        .lab-sheet[open] {
            position: static;
            inset: auto;
            display: block;
            width: 100%;
            margin: 0;
            max-width: none;
            max-height: none;
            overflow: visible;
            font-size: 11pt;
            border-radius: 0;
            &::backdrop {
                display: none;
            }
            nav {
                display: none;
            }
            article {
                padding: 0;
            }
            section {
                margin-top: 3.5mm;
            }
            .rounds > div {
                min-height: 27mm;
            }
            .sketch {
                min-height: 53mm;
            }
            header,
            h2,
            .safety {
                color: #1d353c;
            }
        }
    }
</style>
