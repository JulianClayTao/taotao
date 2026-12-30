<template>
    <!-- 按工坊切换地图，保留每个地点的星星 -->
    <Teleport to="body">
        <dialog
            ref="popup"
            class="islands"
            aria-label="动手探索岛"
            @cancel.prevent="emit('close')"
            @click.self="emit('close')"
        >
            <div class="atlas">
                <header>
                    <h2>动手探索岛</h2>
                    <b>★ {{ stars.length }} / {{ challenges.length }}</b>
                    <button aria-label="关闭探索岛" @click="emit('close')">×</button>
                </header>
                <nav aria-label="切换探索工坊">
                    <button
                        v-for="item in islands"
                        :key="item.title"
                        :aria-pressed="item === shop"
                        @click="choice = item.groups[0]"
                    >
                        {{ item.label }}
                        <small>{{ earned[item.title] }} / {{ item.groups.length * 6 }}</small>
                    </button>
                </nav>
                <section :style="{ '--tone': shop.ink, '--tint': shop.tint }">
                    <div class="stops">
                        <button
                            v-for="group in shop.groups"
                            :key="group.id"
                            :aria-pressed="choice.id === group.id"
                            @click="choice = group"
                        >
                            <TrialBadge :kind="group.id" />
                            <span>{{ group.shortName || group.name }}</span>
                            <small>★ {{ counts[group.id] }} / 6</small>
                        </button>
                    </div>
                </section>
                <!-- 分档选课，每个项目可独立开始 -->
                <footer>
                    <div
                        ><strong>{{ choice.name }}</strong
                        ><span>{{ choice.tip }}</span></div
                    >
                    <div class="rounds">
                        <button
                            v-for="entry in rounds"
                            :key="entry.id"
                            :class="{ earned: starIds.has(entry.id) }"
                            @click="emit('choose', entry)"
                        >
                            <small>{{ levels[entry.level] }}</small
                            >{{ entry.title }}
                            <b>{{ starIds.has(entry.id) ? '★' : '→' }}</b>
                        </button>
                    </div>
                </footer>
            </div>
        </dialog>
    </Teleport>
</template>
<script setup>
    import { ref, computed, onMounted, shallowRef, onBeforeUnmount } from 'vue';

    import TrialBadge from './TrialBadge.vue';

    import { levels, workshops, challenges } from '@/config/maker/catalog';

    const props = defineProps({ initial: Object, stars: Array });
    const islands = workshops.filter((w) => w.groups[0].tip);
    const firstLab = islands.find((w) => w.groups[0].id === 'jet') || islands[0];
    const popup = ref(null);
    const choice = shallowRef(props.initial.tip ? props.initial : firstLab.groups[0]);
    const emit = defineEmits(['close', 'choose']);
    const shop = computed(() =>
        islands.find((w) => w.groups.some((g) => g.id === choice.value.id))
    );
    const starIds = computed(() => new Set(props.stars));
    const earned = computed(() =>
        Object.fromEntries(
            islands.map((w) => [
                w.title,
                w.groups.reduce((total, g) => total + counts.value[g.id], 0)
            ])
        )
    );
    const rounds = computed(() => challenges.filter((row) => row.group.id === choice.value.id));
    const counts = computed(() => {
        const tally = {};
        for (const item of challenges) {
            const id = item.group.id;
            tally[id] = (tally[id] || 0) + Number(starIds.value.has(item.id));
        }
        return tally;
    });
    onMounted(() => popup.value.showModal());
    onBeforeUnmount(() => popup.value?.close());
</script>
<style scoped lang="scss">
    .islands {
        margin: auto;
        padding: 0;
        background: #fffaf1;
        color: #21414c;
        border: 0;
        border-radius: 18px;
        width: min(96vw, 920px);
        max-width: 96vw;
        max-height: 96dvh;
        overflow: auto;
        box-shadow: 0 16px 54px #0d364b45;
        font:
            600 16px/1.45 'Microsoft YaHei',
            sans-serif;
        &::backdrop {
            background: #0b314c99;
        }
        .atlas {
            display: grid;
            gap: 14px;
            padding: 18px 24px 24px;
            background: linear-gradient(#cfedfc, #eef9fb 52%, #fff9e7);
        }
        header,
        footer > div:first-child {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        h2,
        h3 {
            margin: 0;
        }
        h2 {
            font-size: 25px;
        }
        header b {
            padding: 5px 10px;
            border-radius: 10px;
            background: #ffecac;
            color: #864a18;
        }
        header button {
            margin-left: auto;
            font-size: 26px;
            width: 40px;
            height: 40px;
        }
        button {
            font: inherit;
            line-height: 1.3;
            cursor: pointer;
            border: 1px solid #d5e7e5;
            border-radius: 12px;
            color: inherit;
            background: #fff;
            box-shadow: 0 3px 0 #1d54581a;
            &:hover,
            &:focus-visible {
                outline: 2px solid #33866d;
                outline-offset: 1px;
            }
        }
        nav {
            display: grid;
            grid-template-columns: repeat(12, minmax(0, 1fr));
            gap: 4px;
            font-size: clamp(12px, 1.55vw, 15px);
            button {
                padding: 7px 2px;
                background: #ffffffbd;
                small {
                    font-size: 13px;
                    opacity: 0.84;
                    display: block;
                    margin-top: 2px;
                }
                &[aria-pressed='true'] {
                    background: #205767;
                    color: #fff;
                    border-color: #205767;
                }
            }
        }
        section {
            color: var(--tone);
            .stops {
                display: grid;
                grid-template-columns: repeat(5, minmax(0, 1fr));
                gap: 10px;
            }
            button {
                padding: 6px;
                display: grid;
                place-items: center;
                border: 2px solid white;
                background: linear-gradient(155deg, #fff 35%, var(--tint));
                &[aria-pressed='true'] {
                    border-color: var(--tone);
                    box-shadow: 0 3px var(--tone);
                }
                svg {
                    width: 100%;
                    height: clamp(52px, 9vh, 90px);
                }
                small {
                    opacity: 0.86;
                }
            }
        }
        footer {
            padding: 14px;
            background: #fffdf9;
            border-radius: 14px;
            box-shadow: 0 3px 10px #506c8412;
            strong {
                font-size: 18px;
                white-space: nowrap;
            }
            span {
                font-size: 14px;
                color: #41616c;
            }
            .rounds {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 8px;
                margin-top: 10px;
            }
            button {
                display: flex;
                gap: 7px;
                align-items: center;
                padding: 10px 8px;
                &.earned {
                    background: #fff1be;
                    border-color: #dfa952;
                    small {
                        background: #ffe18a;
                        color: #6a401d;
                    }
                }
                small {
                    font-size: 13px;
                    background: #e4f5ec;
                    color: #246351;
                    border-radius: 6px;
                    padding: 4px;
                }
                b {
                    margin-left: auto;
                    color: #a95712;
                }
            }
        }
        @media (max-width: 730px) {
            font-size: 14px;
            .atlas {
                padding: 10px;
                gap: 11px;
            }
            nav {
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 4px;
                button {
                    font-size: clamp(12px, 3.4vw, 14px);
                    padding: 6px 1px;
                    small {
                        font-size: 11px;
                    }
                }
            }
            section .stops {
                gap: 5px;
            }
            section button {
                padding: 4px 0;
                font-size: 12px;
                svg {
                    height: clamp(38px, 12vw, 58px);
                }
                small {
                    font-size: 11px;
                }
            }
            header h2 {
                font-size: 20px;
            }
            footer {
                padding: 10px;
                > div:first-child {
                    display: block;
                }
                strong {
                    display: block;
                }
                .rounds {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 6px;
                }
                button {
                    padding: 9px 4px;
                    gap: 3px;
                    font-size: 13px;
                    small {
                        padding: 2px;
                        font-size: 11px;
                    }
                }
            }
        }
        @media (min-width: 425px) and (max-width: 820px) {
            nav {
                grid-template-columns: repeat(6, minmax(0, 1fr));
            }
        }
        @media (max-width: 365px) {
            section .stops {
                gap: 2px;
            }
            section button {
                font-size: 11px;
            }
            .atlas {
                gap: 6px;
                padding: 8px;
            }
            nav button {
                padding: 4px 0;
            }
            footer {
                padding: 7px;
                .rounds button {
                    padding: 7px 3px;
                    font-size: 12px;
                    b {
                        display: none;
                    }
                }
            }
        }
        @media (max-height: 560px) and (min-width: 520px) {
            .atlas {
                padding: 10px;
                gap: 8px;
                grid-template-columns: 0.9fr 1.1fr;
            }
            header,
            nav {
                grid-column: 1/-1;
            }
            header button {
                height: 31px;
            }
            nav {
                grid-template-columns: repeat(6, minmax(0, 1fr));
                gap: 3px;
            }
            nav button {
                font-size: 12px;
                padding: 5px 0;
                small {
                    display: none;
                }
            }
            section .stops {
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 3px;
            }
            section button {
                font-size: 12px;
                padding: 0;
                svg {
                    height: 32px;
                }
            }
            footer {
                padding: 7px;
                > div:first-child {
                    display: none;
                }
                .rounds {
                    margin-top: 0;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
                button {
                    font-size: 12px;
                    padding: 5px 2px;
                    gap: 3px;
                    small {
                        font-size: 11px;
                        padding: 2px;
                    }
                }
            }
        }
    }
</style>
