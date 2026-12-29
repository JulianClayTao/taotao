<template>
    <!-- 旋转和器官拾取共用一台相机，图层切换才重建几何体 -->
    <div
        class="model"
        ref="host"
        aria-label="人体分层示意模型"
        @pointerdown="viewAction.start"
        @pointerup="viewAction.pick"
    >
        <svg v-if="flat" class="fallback" viewBox="0 0 200 320" aria-label="人体正面示意图">
            <g stroke="#528da8" stroke-width="24" fill="none" stroke-linecap="round">
                <path d="M33 188L58 108H142L167 188M75 210V292M125 210V292" />
            </g>
            <circle cx="100" cy="59" r="47" fill="#ffca9b" />
            <rect x="53" y="97" width="94" height="128" rx="35" fill="#6bbec5" />
            <g
                v-for="[id, x, y] of dots[layer]"
                :key="id"
                :transform="'translate(' + x + ' ' + y + ')'"
                @click="emit('pick', id)"
            >
                <circle
                    r="17"
                    :fill="id === focus ? '#ffd76e' : 'white'"
                    stroke="#cd5763"
                    stroke-width="2"
                />
                <text font-size="11" fill="#5e3039" y="4" text-anchor="middle">
                    {{ organs[id].name }}
                </text>
            </g>
        </svg>
    </div>
</template>

<script setup>
    import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';

    import { SceneManager } from '@/utils/threeScene';
    import { organs } from '@/config/explore/anatomy';
    import { buildBody } from '@/utils/learning/explore/bodyShape';

    const props = defineProps({ layer: Number, focus: Number, turn: Number });
    const dots = [
        [
            [3, 100, 35],
            [14, 100, 93],
            [1, 68, 127],
            [0, 122, 127],
            [13, 72, 166],
            [2, 128, 168],
            [12, 99, 201]
        ],
        [
            [8, 100, 51],
            [9, 77, 128],
            [10, 110, 173],
            [11, 75, 260]
        ],
        [
            [4, 78, 45],
            [5, 146, 60],
            [6, 112, 62],
            [7, 86, 82]
        ]
    ];
    const host = ref(null);
    const flat = ref(false);
    const ray = new THREE.Raycaster();
    let ctx;
    let parts;
    let point;
    let tint;
    const emit = defineEmits(['pick', 'flat']);
    watch([() => props.layer, () => props.turn], ([layer], [previous]) => {
        if (layer !== previous) viewAction.draw();
        else viewAction.front();
    });

    watch(
        () => props.focus,
        () => viewAction.highlight()
    );

    onMounted(() => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
        if (!context) {
            flat.value = true;
            emit('flat');
            return;
        }
        try {
            ctx = SceneManager.create(
                host.value,
                new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
            );
        } catch {
            flat.value = true;
            emit('flat');
            return;
        }
        ctx.scene.background = null;
        ctx.scene.getObjectByProperty('isAmbientLight', true).intensity = 2.1;
        ctx.scene.getObjectByProperty('isDirectionalLight', true).intensity = 2.35;
        ctx.controls.enablePan = false;
        ctx.controls.enableZoom = false;
        ctx.controls.enableDamping = false;
        ctx.controls.minPolarAngle = 1.1;
        ctx.controls.maxPolarAngle = 2;
        ctx.onResize = viewAction.resize;
        viewAction.draw();
    });

    onBeforeUnmount(() => {
        if (!ctx) return;
        viewAction.clear();
        SceneManager.clearModel(ctx);
        SceneManager.dispose(ctx);
    });

    const viewAction = {
        clear() {
            if (!tint) return;
            for (const [object, material] of tint) {
                object.material.dispose();
                object.material = material;
            }
            tint = null;
        },

        highlight() {
            if (!ctx) return;
            viewAction.clear();
            tint = new Map();
            for (const piece of parts.get(props.focus) || []) {
                tint.set(piece, piece.material);
                piece.material = piece.material.clone();
                piece.material.emissive.setHex(0xffbb27);
                piece.material.emissiveIntensity = 0.69;
            }
            ctx.invalidate();
        },

        resize() {
            const fit = Math.min(1, (ctx.width / ctx.height) * (props.layer === 2 ? 1.05 : 1.85));
            ctx.camera.fov = THREE.MathUtils.radToDeg(
                2 * Math.atan((props.layer === 2 ? 0.18 : 0.332) / fit)
            );
            ctx.camera.updateProjectionMatrix();
        },

        draw() {
            if (!ctx) return;
            viewAction.clear();
            SceneManager.clearModel(ctx);
            const next = buildBody(props.layer);
            parts = next.parts;
            ctx.model = next.model;
            ctx.scene.add(next.model);
            viewAction.front();
            viewAction.highlight();
        },

        front() {
            if (!ctx) return;
            ctx.controls.target.set(0, props.layer === 2 ? 1.35 : 0, 0);
            ctx.camera.position.set(0, ctx.controls.target.y, 8.5);
            ctx.controls.update();
            viewAction.resize();
            ctx.invalidate();
        },

        start(event) {
            point = [event.clientX, event.clientY];
        },

        pick(event) {
            if (
                !ctx ||
                !point ||
                Math.hypot(event.clientX - point[0], event.clientY - point[1]) > 5
            )
                return;
            const rect = host.value.getBoundingClientRect();
            ray.setFromCamera(
                {
                    x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
                    y: 1 - ((event.clientY - rect.top) / rect.height) * 2
                },
                ctx.camera
            );
            const hit = ray.intersectObjects(ctx.model.children, false)[0];
            const id = hit?.object.userData.organ;
            if (id !== undefined) emit('pick', id);
        }
    };
</script>

<style scoped lang="scss">
    .model {
        width: 100%;
        height: 100%;
        position: relative;
        cursor: grab;
        &:active {
            cursor: grabbing;
        }
        .fallback,
        :deep(canvas) {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
    }
</style>
