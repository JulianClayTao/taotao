<template>
    <!-- 规则内独立试演，被动技也可查看，不向对局发送操作 -->
    <section class="skill-preview" aria-label="技能演示">
        <div class="preview-controls">
            <label
                >技能演示
                <select v-model="skill">
                    <optgroup v-for="[hero, skills] in generals" :key="hero" :label="hero">
                        <option v-for="name in skills.split(' ')" :key="name" :value="name">{{
                            name
                        }}</option>
                    </optgroup>
                </select>
            </label>
            <button type="button" @click="previewAction.play">重播</button>
        </div>
        <div class="stage" :style="{ '--duration': cueMotionMs.skill + 'ms' }">
            <!-- 道具和武将并排演示，避免立绘遮住刃迹与技能印记 -->
            <div ref="host" class="props">
                <SkillEmblem v-if="flat" :key="serial" :cue="cue" />
            </div>
            <BattleCutIn :key="'cut-' + serial" :hero="hero" :cue="cue" preview />
        </div>
    </section>
</template>

<script setup>
    import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';

    import BattleCutIn from './BattleCutIn.vue';
    import SkillEmblem from './SkillEmblem.vue';

    import { generals } from '@/config/kingdomsArmy';
    import { cueMotionMs, skillProgress } from '@/config/kingdomsDeck';
    import { createSkillStage } from '@/services/games/skillStage';

    const host = ref(null),
        skill = ref('武圣'),
        flat = ref(false),
        serial = ref(0);
    let renderer, scene, camera, stage, observer, frame;

    const hero = computed(() => {
        const portrait = generals.findIndex((row) => row[1].split(' ').includes(skill.value));
        return { label: generals[portrait][0], portrait };
    });
    const cue = computed(() => ({
        kind: 'skill',
        name: skill.value,
        convertedTo: skill.value === '龙胆' ? '闪' : undefined
    }));

    watch(skill, () => previewAction.play());
    onMounted(() => {
        try {
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: true,
                powerPreference: 'low-power'
            });
        } catch {
            flat.value = true;
            return;
        }
        renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
        host.value.appendChild(renderer.domElement);
        scene = new THREE.Scene();
        scene.add(new THREE.HemisphereLight(0xecfaff, 0x58809d, 2.1));
        const key = new THREE.DirectionalLight(0xffedce, 2.5);
        key.position.set(-3, 5, 4);
        scene.add(key);
        camera = new THREE.PerspectiveCamera(37, 1, 0.1, 30);
        camera.position.set(0.5, 2.0, 6.8);
        camera.lookAt(0, 0.12, 0);
        stage = createSkillStage(scene);
        observer = new ResizeObserver(() => {
            const { clientWidth: w, clientHeight: h } = host.value;
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.zoom = Math.min(1, camera.aspect / 1.16);
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
        });
        observer.observe(host.value);
        previewAction.play();
    });
    onBeforeUnmount(() => {
        cancelAnimationFrame(frame);
        observer?.disconnect();
        stage?.dispose();
        renderer?.dispose();
        renderer?.forceContextLoss();
    });

    const previewAction = {
        play() {
            serial.value++;
            if (!stage) return;
            cancelAnimationFrame(frame);
            stage.start(
                skill.value,
                new THREE.Vector3(-1.25, 0.1, 0.4),
                new THREE.Vector3(1.15, 0.1, -0.35)
            );
            const start = performance.now();
            const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
            function draw(now) {
                // 演示区收势后保留道具，方便看清轮廓。
                const t = reduced ? 0.62 : skillProgress(now - start);
                stage.sample(t, 0, 0, 0, true);
                renderer.render(scene, camera);
                if (!reduced && t < 1) frame = requestAnimationFrame(draw);
            }
            draw(start);
        }
    };
</script>

<style scoped lang="scss">
    .skill-preview {
        border: 1px solid var(--ui-line);
        background: var(--ui-base);
        .preview-controls {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 6px 8px;
            background: var(--ui-panel);
            button,
            select {
                background: var(--ui-raised);
                border: 1px solid var(--ui-line);
                border-radius: 4px;
                padding: 5px 10px;
                font: inherit;
                color: var(--ui-text);
                cursor: pointer;
                &:focus-visible,
                &:hover {
                    outline: 1px solid var(--ui-accent);
                }
            }
            label {
                display: flex;
                align-items: center;
                gap: 8px;
            }
        }
        .stage {
            position: relative;
            height: clamp(135px, 22vh, 200px);
            overflow: hidden;
            background: radial-gradient(ellipse at 50% 85%, var(--ui-raised), var(--ui-base) 72%);
            .props {
                position: absolute;
                inset: 0 52% 0 0;
            }
            .battle-cut {
                left: 43%;
            }
            :deep(canvas) {
                display: block;
                width: 100%;
                height: 100%;
            }
            .skill-emblem {
                position: absolute;
                inset: 3% auto auto 50%;
                width: 100%;
                height: 94%;
            }
        }
    }
</style>
