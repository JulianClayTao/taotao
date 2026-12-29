<template>
    <!-- 同主题共享可回放的原理示意，不代替线下观察 -->
    <div class="model-stage">
        <div class="theatre">
            <small>示意 · {{ group.name }} · {{ group.modes[mode] }}</small>
            <div class="coach"
                ><img src="@/assets/learning/buddy.svg" alt="" /><span>{{ caption }}</span></div
            >
            <svg
                viewBox="0 0 500 280"
                role="img"
                :aria-label="group.demo"
                stroke-linejoin="round"
                stroke-linecap="round"
            >
                <ScienceModel v-if="project.section === 0" v-bind="scene" />
                <CraftModel v-else-if="project.section === 1" v-bind="scene" />
                <BuildModel v-else v-bind="scene" />
            </svg>
            <button type="button" class="speed" :aria-pressed="slow" @click="modelAction.speed"
                >慢放</button
            >
        </div>
        <div class="choices">
            <button
                v-for="(label, i) in group.modes"
                :key="label"
                :aria-pressed="mode === i"
                @click="modelAction.switch(i)"
                >{{ label }}</button
            >
            <button class="sunny" @click="modelAction.toggle">{{ label }}</button>
        </div>
        <input
            type="range"
            min="0"
            max="100"
            step="1"
            :value="Math.round(progress * 100)"
            aria-label="演示进度"
            @input="modelAction.drag($event.target.value)"
        />
    </div>
</template>

<script setup>
    import { ref, computed } from 'vue';

    import BuildModel from './BuildModel.vue';
    import CraftModel from './CraftModel.vue';
    import ScienceModel from './ScienceModel.vue';

    import { useMotionPreview } from '@/hooks/useMotionPreview';

    const props = defineProps({ project: { type: Object, required: true } });
    const group = props.project.group;
    const mode = ref(0);
    const slow = ref(false);
    const initial = ref(true);
    const { playing, progress, seek, play } = useMotionPreview();
    seek(0.48);

    const scene = computed(() => ({ kind: group.id, mode: mode.value, p: progress.value }));
    const caption = computed(() => {
        if (initial.value) return '动一动下面的滑杆，看看会发生什么？';
        return group.demo;
    });
    const label = computed(() => {
        if (playing.value) return '暂停';
        if (progress.value >= 1) return '再看一遍';
        return group.action;
    });

    const modelAction = {
        switch(index) {
            mode.value = index;
            seek(progress.value);
        },

        drag(percent) {
            initial.value = false;
            seek(Number(percent) / 100);
        },

        demonstrate(index) {
            initial.value = false;
            mode.value = index;
            seek(0.1);
            modelAction.toggle();
        },

        toggle() {
            if (initial.value) seek();
            initial.value = false;
            play(slow.value ? 8 : 4);
        },

        speed() {
            slow.value = !slow.value;
            if (!playing.value) return;
            seek(progress.value);
            modelAction.toggle();
        }
    };

    defineExpose({ demonstrate: modelAction.demonstrate });
</script>

<style scoped lang="scss">
    .model-stage {
        height: 100%;
        min-height: 0;
        display: grid;
        grid-template: minmax(0, 1fr) auto auto / minmax(0, 1fr);
        gap: 6px;
        .theatre {
            position: relative;
            container-type: size;
            overflow: hidden;
            min-height: 0;
            border-radius: 14px;
            display: grid;
            place-items: center;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            background:
                radial-gradient(ellipse at 54% 48%, #ffffffdf, transparent 66%),
                linear-gradient(150deg, var(--tint), #fff1d5);
            &::before {
                position: absolute;
                inset: 0;
                content: '';
                background: radial-gradient(#12535417 1px, transparent 1.7px) 0 0/18px 18px;
            }
            svg {
                width: 100%;
                height: 100%;
                position: relative;
                max-width: 850px;
            }
            .coach {
                position: absolute;
                z-index: 2;
                bottom: 10px;
                left: 12px;
                right: 12px;
                display: flex;
                align-items: center;
                gap: 6px;
                pointer-events: none;
                img {
                    width: clamp(40px, 10cqw, 66px);
                }
                span {
                    background: #fffef5;
                    border-radius: 14px 14px 14px 3px;
                    color: #2a5154;
                    font-size: clamp(13px, 2.55cqw, 17px);
                    font-weight: 700;
                    box-shadow: 0 3px 0 #24323111;
                    padding: 9px 12px;
                    line-height: 1.45;
                }
            }
            @container (max-height: 160px) {
                small,
                .coach {
                    display: none;
                }
                svg {
                    padding: 0 24px;
                }
            }
            @container (min-height:355px) {
                svg {
                    padding: 32px 0 62px;
                }
            }
            @container (min-height:161px) and (max-height:354px) {
                .coach {
                    display: none;
                }
                svg {
                    padding-top: 27px;
                }
            }
            small,
            .speed {
                position: absolute;
                top: 10px;
                z-index: 1;
                font-size: 13px;
                font-weight: 800;
            }
            small {
                left: 10px;
                padding: 5px 10px;
                color: white;
                background: #244959df;
                border-radius: 8px;
            }
            button.speed {
                right: 10px;
                min-height: 34px;
                padding: 5px 12px;
            }
        }
        .choices {
            display: flex;
            align-items: center;
            gap: 6px;
            button {
                flex: 1;
                font-size: clamp(13px, 1.1vw, 18px);
                padding: 5px;
            }
        }
        input {
            width: 100%;
            height: 24px;
            accent-color: var(--accent);
            cursor: pointer;
            margin: 0;
        }
        @media (max-height: 640px), (max-width: 760px) {
            gap: 3px;
            .theatre {
                small {
                    font-size: 11px;
                    top: 4px;
                    left: 4px;
                    padding: 3px 6px;
                }
                button.speed {
                    top: 4px;
                    right: 4px;
                    font-size: 12px;
                    min-height: 30px;
                }
            }
            input {
                height: 18px;
            }
        }
    }
</style>
