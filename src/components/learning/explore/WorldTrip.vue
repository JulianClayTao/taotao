<template>
    <!-- 每关可自由转动地球、查阅线索，航线按点击顺序串联 -->
    <section class="field">
        <div class="ocean">
            <WorldGlobe :points="points" :route="route" :turn="turn" @pick="atlasAction.pick" />
            <div class="passport">
                <TravelCard v-if="current && mode !== 'wild'" :place="current" />
                <div v-if="mode === 'wild'" class="wild"
                    ><span aria-hidden="true">{{ animal.icon }}</span
                    ><div
                        ><b>{{ animal.animal }}</b
                        ><p>{{ task.clue }}</p></div
                    ></div
                >
                <template v-else-if="mode === 'fly'">
                    <strong>飞行计划 · {{ route.length }} / {{ task.order.length }}</strong>
                    <p>{{
                        route.map((id) => places[id].name).join(' → ') ||
                        '点选第一站，再安排下一站。'
                    }}</p>
                </template>
                <template v-else>
                    <strong>{{ current?.name || '旅行手记' }}</strong>
                    <p>{{
                        current
                            ? current.note
                            : '赤道把地球分成南、北两个半球。从赤道向北走，北纬的度数越来越大。'
                    }}</p>
                </template>
                <div class="location" v-if="current">
                    <b>{{ current.region }}</b>
                    <small>{{ coordinates }}</small>
                </div>
            </div>
        </div>

        <!-- 备选地点始终可达，背面的地点也能直接定位 -->
        <nav aria-label="目的地">
            <button
                v-for="(item, i) in points"
                :key="item.id"
                :aria-pressed="route.includes(item.id)"
                @click="atlasAction.pick(item.id)"
            >
                <em>{{ i + 1 }}</em
                >{{ item.name
                }}<small v-if="mode === 'fly' && route.includes(item.id)"
                    >第{{ route.indexOf(item.id) + 1 }}站</small
                >
            </button>
        </nav>
    </section>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import TravelCard from './TravelCard.vue';
    import WorldGlobe from './WorldGlobe.vue';

    import { shuffled } from '@/utils/games/session';
    import { places } from '@/config/explore/atlas';

    const props = defineProps({ mode: String, task: Object, turn: Number });
    const route = ref([]);
    const choices = ref(shuffled(props.task.options));
    const emit = defineEmits(['change']);
    const animal = computed(() => places[props.task.order[0]]);
    const points = computed(() =>
        choices.value.map((id) => {
            const item = places[id];
            if (props.mode !== 'wild') return item;
            return { ...item, lat: item.animalLat, lon: item.animalLon, name: item.region };
        })
    );
    const current = computed(() => points.value.find((point) => point.id === route.value.at(-1)));
    const coordinates = computed(() => {
        const { lat, lon } = current.value;
        return (
            (lat > 0 ? '北纬' : '南纬') +
            Math.abs(lat).toFixed(1) +
            '° · ' +
            (lon > 0 ? '东经' : '西经') +
            Math.abs(lon).toFixed(1) +
            '°'
        );
    });

    watch(
        () => props.turn,
        () => {
            route.value = [];
            choices.value = shuffled(props.task.options);
        }
    );

    const atlasAction = {
        pick(id) {
            emit('change');
            if (props.mode !== 'fly') route.value = [id];
            else if (route.value.includes(id))
                route.value = route.value.filter((item) => item !== id);
            else route.value = [...route.value, id];
        },

        check() {
            const { order } = props.task;
            if (!route.value.length) return { ok: false, message: '点一个地名，让地球转向那里。' };
            if (props.mode === 'fly') {
                if (route.value.length !== order.length)
                    return {
                        ok: false,
                        message: '需要 ' + order.length + ' 站。再点已选的站可以取消。'
                    };
                const wrong = order.findIndex((id, i) => id !== route.value[i]);
                if (wrong >= 0)
                    return {
                        ok: false,
                        message:
                            '看看第 ' +
                            (wrong + 1) +
                            ' 站。' +
                            places[order[wrong]].region +
                            ' 在等你。'
                    };
                return { ok: true, message: '顺利抵达！' + current.value.note };
            }
            if (order[0] !== current.value.id)
                return { ok: false, message: '这里是' + current.value.region + '。再看看线索！' };
            return {
                ok: true,
                message:
                    props.mode === 'wild'
                        ? '到家啦！' + props.task.clue
                        : '找到啦！' + current.value.note
            };
        }
    };

    defineExpose({ check: atlasAction.check });
</script>
<style scoped lang="scss">
    .field {
        height: 100%;
        min-height: 0;
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto;
        gap: var(--gap);
        .ocean {
            min-height: 0;
            display: grid;
            grid-template-columns: minmax(0, 1fr) 30%;
            align-items: stretch;
            padding: 8px 18px 8px 6px;
            border-radius: 14px;
            background:
                radial-gradient(circle at 33% 44%, #ffffe3, #aff0ee 46%, transparent 66%),
                linear-gradient(135deg, #8edbe9, #e5f6db);
            .passport {
                display: flow-root;
                padding: clamp(12px, 1.5vw, 26px);
                align-self: center;
                border: 2px solid #ffffffeb;
                background: linear-gradient(#fffef3, #fffbec);
                box-shadow:
                    0 6px 0 #75b6a440,
                    0 8px 16px #48746113;
                border-radius: 14px;
                strong {
                    color: #16725c;
                    font-size: clamp(17px, 1.5vw, 24px);
                }
                p {
                    margin: 9px 0 0;
                    font-size: clamp(15px, 1.2vw, 19px);
                    line-height: 1.6;
                }
                .location {
                    margin-top: 16px;
                    border-top: 2px dashed #a6cfb7;
                    padding-top: 12px;
                    display: grid;
                    gap: 4px;
                    color: #136655;
                    small {
                        font-weight: bold;
                    }
                }
                .wild span {
                    display: block;
                    font-size: clamp(40px, 6vw, 96px);
                    text-align: center;
                }
            }
        }
        nav {
            display: flex;
            gap: 7px;
            flex-wrap: wrap;
            button {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                flex: 1 1 auto;
                padding: 7px 10px;
                font-size: clamp(14px, 1.08vw, 18px);
                em {
                    font: 700 14px/24px system-ui;
                    min-width: 24px;
                    border-radius: 50%;
                    background: #e3f7ef;
                    color: #116651;
                }
                small {
                    color: #ffe9a8;
                }
            }
        }
        @media (max-width: 1080px) {
            .ocean {
                grid-template-columns: minmax(0, 1fr) 36%;
                padding-right: 9px;
            }
        }
        @media (max-width: 860px), (max-height: 610px) {
            .ocean .passport {
                padding: 9px;
                strong {
                    font-size: 15px;
                }
                p {
                    font-size: 13px;
                    line-height: 1.4;
                    margin-top: 4px;
                }
                .location {
                    margin-top: 6px;
                    padding-top: 4px;
                    font-size: 14px;
                }
                .wild span {
                    font-size: 32px;
                }
            }
            nav {
                gap: 5px;
                button {
                    font-size: 13px;
                    padding: 5px;
                    gap: 4px;
                    em {
                        font-size: 12px;
                        min-width: 19px;
                        line-height: 19px;
                    }
                }
            }
        }
        @media (max-width: 760px) and (min-height: 521px),
            (max-width: 480px),
            (max-width: 990px) and (min-height: 860px) {
            .ocean {
                padding: 5px;
                grid-template-columns: 1fr;
                grid-template-rows: minmax(0, 1fr) auto;
                .passport {
                    padding: 7px 9px;
                    border-radius: 9px;
                    box-shadow: none;
                    strong {
                        display: none;
                    }
                    p {
                        margin: 0;
                    }
                    .wild {
                        display: flex;
                        align-items: center;
                        gap: 10px;
                        b {
                            font-size: 14px;
                        }
                    }
                    .location {
                        clear: both;
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        flex-wrap: wrap;
                    }
                }
            }
            nav button {
                font-size: 13px;
                min-height: 36px;
            }
        }
        @media (max-width: 480px) and (max-height: 660px) {
            .ocean {
                gap: 3px;
                padding: 3px;
                .passport {
                    padding: 4px 6px;
                    p {
                        font-size: 12px;
                        line-height: 1.3;
                    }
                    .location {
                        font-size: 12px;
                        margin-top: 3px;
                        padding-top: 3px;
                    }
                }
            }
            nav {
                gap: 3px;
                button {
                    padding: 3px 4px;
                    min-height: 31px;
                    font-size: 12px;
                }
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            .ocean {
                grid-template-columns: 1fr 42%;
                padding: 2px;
                overflow: auto;
                .passport {
                    .wild span {
                        display: none;
                    }
                    strong {
                        display: none;
                    }
                }
            }
            nav button {
                min-height: 29px;
                padding: 3px;
            }
        }
    }
</style>
