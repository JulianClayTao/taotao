<template>
    <!-- 相机转动时，标记和球面上的航线一起移动 -->
    <div class="atlas">
        <div ref="host" class="viewport" v-show="!flat" aria-hidden="true"></div>
        <div v-if="flat" class="flat"><img :src="earth" alt="世界陆地示意图" /></div>
        <div ref="pins" class="markers" :class="{ flat }">
            <button
                v-for="(point, i) in points"
                :key="point.id"
                class="spot"
                :aria-label="'定位' + point.name"
                :aria-pressed="route.includes(point.id)"
                @click="emit('pick', point.id)"
                >{{ i + 1 }}</button
            >
        </div>
        <small>{{ flat ? '平面地图' : '拖动旋转' }} · 海岸线示意</small>
    </div>
</template>
<script setup>
    import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';

    import { SceneManager } from '@/utils/threeScene';
    import { releaseModel } from '@/utils/releaseModel';
    import { useMotionPreview } from '@/hooks/useMotionPreview';
    import earth from '@/assets/learning/earth.webp';

    const props = defineProps({
        points: { type: Array, required: true },
        route: { type: Array, required: true },
        turn: Number
    });

    const host = ref(null);
    const pins = ref(null);
    const flat = ref(false);
    const { play, progress, seek } = useMotionPreview();
    let ctx;
    let start;
    let end;
    let routeLine;
    let sunlight;

    const emit = defineEmits(['pick']);

    const sites = computed(() =>
        props.points.map((point) => {
            const lat = THREE.MathUtils.degToRad(point.lat);
            const lon = THREE.MathUtils.degToRad(point.lon);
            return new THREE.Vector3(
                Math.cos(lat) * Math.cos(lon),
                Math.sin(lat),
                -Math.cos(lat) * Math.sin(lon)
            );
        })
    );

    watch([() => props.turn, () => props.route, flat], () => globeAction.locate(), {
        flush: 'post'
    });
    watch(progress, (value) => {
        if (!ctx || !start || flat.value) return;
        const step = value * value * (3 - 2 * value);
        ctx.camera.position.copy(start).applyQuaternion(new THREE.Quaternion().slerp(end, step));
        ctx.controls.update();
        ctx.invalidate();
    });

    onMounted(() => {
        try {
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
            if (!context) {
                flat.value = true;
                return;
            }
            const renderer = new THREE.WebGLRenderer({
                canvas,
                context,
                alpha: true,
                antialias: true
            });
            ctx = SceneManager.create(host.value, renderer);
        } catch {
            flat.value = true;
            return;
        }
        ctx.scene.background = null;
        ctx.controls.enablePan = false;
        ctx.controls.enableZoom = false;
        ctx.controls.enableDamping = false;
        ctx.controls.addEventListener('start', globeAction.stop);
        ctx.scene.getObjectByProperty('isAmbientLight', true).intensity = 1.9;
        sunlight = ctx.scene.getObjectByProperty('isDirectionalLight', true);
        sunlight.intensity = 2.15;
        const texture = new THREE.TextureLoader().load(
            earth,
            () => ctx?.invalidate(),
            undefined,
            () => {
                if (ctx) flat.value = true;
            }
        );
        texture.colorSpace = THREE.SRGBColorSpace;
        ctx.model = new THREE.Group();
        const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(1, 80, 48),
            new THREE.MeshLambertMaterial({ map: texture })
        );
        ctx.model.add(sphere);
        const equator = Array.from({ length: 129 }, (_, i) =>
            new THREE.Vector3().setFromSphericalCoords(1.004, Math.PI / 2, (i * Math.PI) / 64)
        );
        const line = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(equator),
            new THREE.LineDashedMaterial({ color: 0xfff4b8, dashSize: 0.045, gapSize: 0.027 })
        );
        line.computeLineDistances();
        ctx.model.add(line);
        ctx.scene.add(ctx.model);
        ctx.scene.onBeforeRender = globeAction.labels;
        ctx.onResize = globeAction.size;
        globeAction.size();
        globeAction.locate();
    });

    onBeforeUnmount(() => {
        if (!ctx) return;
        ctx.controls.removeEventListener('start', globeAction.stop);
        SceneManager.clearModel(ctx);
        SceneManager.dispose(ctx);
        ctx = null;
    });

    const globeAction = {
        stop() {
            seek(progress.value);
        },

        size() {
            const height = ctx.height;
            const fit = Math.min(1, ctx.width / height);
            ctx.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(0.39 / fit));
            ctx.camera.updateProjectionMatrix();
        },

        labels() {
            const buttons = pins.value?.children;
            if (!buttons || flat.value) return;
            for (const [i, site] of sites.value.entries()) {
                const button = buttons[i];
                if (!button) continue;
                // 单位球上，视线朝向切面背后的点不显示标记。
                button.hidden = site.dot(ctx.camera.position) < 1;
                if (button.hidden) continue;
                const v = site.clone().project(ctx.camera);
                button.style.left = (1 + v.x) * 50 + '%';
                button.style.top = (1 - v.y) * 50 + '%';
            }
        },

        locate() {
            globeAction.stop();
            if (flat.value) {
                props.points.forEach(({ lat, lon }, i) => {
                    const button = pins.value.children[i];
                    button.hidden = false;
                    button.style.left = (lon + 180) / 3.6 + '%';
                    button.style.top = (90 - lat) / 1.8 + '%';
                });
                return;
            }
            if (!ctx) return;
            if (routeLine) {
                ctx.model.remove(routeLine);
                releaseModel(routeLine);
                routeLine = null;
            }
            const path = props.route.map(
                (id) => sites.value[props.points.findIndex((point) => point.id === id)]
            );
            if (path.length > 1) {
                const samples = [];
                for (let j = 1; j < path.length; j++) {
                    const arc = new THREE.Quaternion().setFromUnitVectors(path[j - 1], path[j]);
                    for (let k = 0; k <= 48; k++) {
                        const t = k / 48;
                        const q = new THREE.Quaternion().slerp(arc, t);
                        samples.push(
                            path[j - 1]
                                .clone()
                                .applyQuaternion(q)
                                .multiplyScalar(1.006 + Math.sin(t * Math.PI) * 0.09)
                        );
                    }
                }
                routeLine = new THREE.Line(
                    new THREE.BufferGeometry().setFromPoints(samples),
                    new THREE.LineBasicMaterial({ color: 0xffda46 })
                );
                ctx.model.add(routeLine);
            }
            const target = path.at(-1) || sites.value[0];
            sunlight.position
                .copy(target)
                .multiplyScalar(6)
                .add(new THREE.Vector3(-2, 5, 2));
            if (!path.length || matchMedia('(prefers-reduced-motion: reduce)').matches) {
                start = null;
                ctx.camera.position.copy(target).multiplyScalar(3);
                ctx.controls.update();
            } else {
                start = ctx.camera.position.clone();
                end = new THREE.Quaternion().setFromUnitVectors(start.clone().normalize(), target);
                seek();
                play(0.6);
            }
            ctx.invalidate();
        }
    };
</script>
<style scoped lang="scss">
    .atlas {
        position: relative;
        min-height: 0;
        .viewport,
        .markers {
            position: absolute;
            inset: 0;
        }
        .viewport {
            cursor: grab;
            &:active {
                cursor: grabbing;
            }
        }
        .markers {
            pointer-events: none;
            button.spot {
                position: absolute;
                translate: -50% -50%;
                pointer-events: auto;
                min-height: 34px;
                min-width: 34px;
                padding: 0;
                color: #143e54;
                background: white;
                border: 3px solid #288a92;
                box-shadow: 0 4px 9px #14365344;
                border-radius: 50%;
                font-size: 16px;
                &[aria-pressed='true'] {
                    z-index: 1;
                    background: #ffcf54;
                    border-color: #b6611c;
                    color: #4b2a08;
                }
                &[hidden] {
                    display: none;
                }
            }
        }
        .flat {
            position: absolute;
            inset: 0;
            margin: auto;
            width: auto;
            max-width: 94%;
            height: auto;
            max-height: 84%;
            aspect-ratio: 2;
            img {
                width: 100%;
                height: 100%;
                border-radius: 12px;
            }
        }
        small {
            position: absolute;
            bottom: 7px;
            left: 10px;
            font-size: 12px;
            color: #236672;
            pointer-events: none;
        }
    }
</style>
