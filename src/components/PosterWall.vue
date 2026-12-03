<template>
    <!-- 按可见工具数量拼版，保持链接与键盘的遍历顺序 -->
    <div class="poster-wall">
        <div
            v-for="group in groups"
            :key="group[0].path"
            class="poster-group"
            :data-count="group.length"
        >
            <ToolPoster
                v-for="(tool, index) in group"
                :key="tool.path"
                :tool="tool"
                :landscape="group.length === 3 && index < 2"
                :featured="
                    (group.length === 5 && index === 0) || (group.length === 3 && index === 2)
                "
                @pointerenter="emit('preview', tool.path)"
                @focus="emit('preview', tool.path)"
            />
        </div>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import ToolPoster from './ToolPoster.vue';

    const props = defineProps({ tools: { type: Array, required: true } });
    const emit = defineEmits(['preview']);

    const groups = computed(() => {
        const spreads = [];
        let start = 0;
        while (start < props.tools.length) {
            // 剩六张时拆成四加二，避免最后一张孤立成行。
            const length = props.tools.length - start === 6 ? 4 : 5;
            spreads.push(props.tools.slice(start, start + length));
            start += length;
        }
        return spreads;
    });
</script>

<style lang="scss" scoped>
    .poster-wall {
        --gutter: clamp(10px, 1.15vw, 18px);
        display: grid;
        gap: var(--gutter);

        .poster-group {
            display: grid;
            gap: var(--gutter);
            grid-auto-rows: clamp(252px, 20vw, 320px);

            @each $index, $area in (1: a, 2: b, 3: c, 4: d, 5: e) {
                > :nth-child(#{$index}) {
                    grid-area: $area;
                }
            }

            &[data-count='1'] {
                grid-template: 'a' clamp(280px, 24vw, 340px) / minmax(0, 480px);
            }

            &[data-count='2'] {
                grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
                grid-template-areas: 'a b';
            }

            &[data-count='3'] {
                grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
                grid-template-areas: 'a c' 'b c';
                grid-auto-rows: clamp(198px, 14vw, 228px);
            }

            &[data-count='4'] {
                grid-template-columns: minmax(0, 5fr) minmax(0, 2fr) minmax(0, 5fr);
                grid-template-areas: 'a a b' 'c d d';
            }

            &[data-count='5'] {
                grid-template-columns: minmax(0, 5fr) minmax(0, 3fr) minmax(0, 1fr) minmax(0, 3fr);
                grid-template-areas: 'a b b c' 'a d e e';
            }

            @media (max-width: 960px) {
                &[data-count='3'] {
                    grid-auto-rows: minmax(220px, auto);
                }

                &[data-count='5'] {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    grid-template-areas: 'a b' 'a c' 'd e';
                    grid-auto-rows: 240px;
                }
            }

            @media (max-width: 600px) {
                &[data-count='2'],
                &[data-count='4'],
                &[data-count='5'] {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    grid-auto-rows: clamp(180px, 47vw, 235px);
                }

                &[data-count='4'] {
                    grid-template-areas: 'a b' 'c d';
                }

                &[data-count='5'] {
                    grid-template-areas: 'a a' 'b c' 'd e';
                    grid-template-rows: clamp(320px, 90vw, 440px);
                }

                &[data-count='3'] {
                    grid-template-columns: minmax(0, 1fr);
                    grid-template-areas: 'a' 'b' 'c';
                    grid-template-rows: auto auto clamp(320px, 78vw, 420px);
                }
            }
        }
    }
</style>
