<template>
    <section class="comparison" aria-label="原片同步对照">
        <!-- 两种布局始终共用同一播放器和画布，切换时保留播放位置。 -->
        <div class="compare-bar">
            <h2>{{ overlay ? '拖动分界线对照' : '同步预览' }}</h2>
            <button :aria-pressed="overlay" @click="overlay = !overlay">{{
                overlay ? '恢复并排' : '叠合对照'
            }}</button>
        </div>
        <div class="screens" :class="{ overlay }" :style="{ '--split': split + '%' }">
            <div class="screen reference">
                <video
                    ref="video"
                    :src="referenceUrl"
                    muted
                    loop
                    playsinline
                    preload="auto"
                    @loadedmetadata="playAction.loaded"
                    @play="playing = true"
                    @pause="playing = false"
                    @seeked="playAction.sought"
                    @error="videoFailed = true"
                />
                <span class="caption">原视频</span>
                <p v-if="videoFailed" role="status">浏览器无法播放原片，可拖动时间轴预览渲染。</p>
            </div>
            <div class="screen replica">
                <canvas
                    ref="canvas"
                    aria-label="Three.js 实时光晕"
                    @webglcontextlost.prevent="gpuReady = false"
                    @webglcontextrestored="renderAction.restore"
                ></canvas>
                <span class="caption">Three.js 渲染</span>
                <p v-if="!gpuReady" role="status">实时对照需要 WebGL 2</p>
            </div>
            <template v-if="overlay">
                <i class="divider" aria-hidden="true"><b>‹ ›</b></i>
                <input
                    v-model.number="split"
                    class="wipe"
                    type="range"
                    min="0"
                    max="100"
                    aria-label="原视频与渲染的分界位置"
                />
            </template>
        </div>

        <!-- 时间轴按原片帧率定位。 -->
        <div class="transport">
            <button :disabled="videoFailed" @click="playAction.toggle">{{
                playing ? '暂停' : '播放'
            }}</button>
            <button :disabled="seconds <= 0" @click="playAction.step(-1)">上一帧</button
            ><button :disabled="Math.round(seconds * 30) >= lastFrame" @click="playAction.step(1)"
                >下一帧</button
            >
            <output>第 {{ Math.round(seconds * 30) + 1 }} 帧</output>
            <input
                type="range"
                min="0"
                :max="lastFrame"
                step="1"
                :value="Math.round(seconds * 30)"
                aria-label="对照时间轴"
                @input="playAction.seek(Number($event.target.value))"
            />
            <output>{{ seconds.toFixed(2) }} / {{ (lastFrame / 30).toFixed(2) }} s</output>
        </div>
    </section>
</template>

<script setup>
    import { ref, onMounted, onBeforeUnmount } from 'vue';

    import { createGlowScene } from '@/services/glowScene';
    import referenceUrl from '@/assets/preview/glowReference.mp4';

    const video = ref(null);
    const canvas = ref(null);
    const gpuReady = ref(true);
    const videoFailed = ref(false);
    const playing = ref(false);
    const overlay = ref(false);
    const split = ref(50);
    const seconds = ref(0);
    const lastFrame = ref(300);
    let scene;
    let observer;
    let callback = 0;
    let frame = 0;

    onMounted(() => {
        try {
            scene = createGlowScene(canvas.value);
            observer = new ResizeObserver(renderAction.resize);
            observer.observe(canvas.value);
            renderAction.resize();
        } catch {
            gpuReady.value = false;
        }
        if (video.value.requestVideoFrameCallback) {
            callback = video.value.requestVideoFrameCallback(playAction.displayFrame);
        } else {
            video.value.addEventListener('playing', playAction.poll);
        }
    });

    onBeforeUnmount(() => {
        video.value.cancelVideoFrameCallback?.(callback);
        video.value.removeEventListener('playing', playAction.poll);
        video.value.pause();
        cancelAnimationFrame(frame);
        observer?.disconnect();
        scene?.dispose();
    });

    const renderAction = {
        draw(time) {
            seconds.value = Math.min(lastFrame.value / 30, time);
            if (gpuReady.value) scene?.draw(seconds.value);
        },

        resize() {
            scene.resize(canvas.value.clientWidth, canvas.value.clientHeight);
            renderAction.draw(seconds.value);
        },

        restore() {
            gpuReady.value = true;
            renderAction.resize();
        }
    };

    const playAction = {
        loaded() {
            lastFrame.value = Math.max(0, Math.round(video.value.duration * 30) - 1);
            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) playAction.toggle();
        },

        async toggle() {
            if (!video.value.paused) {
                video.value.pause();
                return;
            }
            try {
                await video.value.play();
            } catch {
                // 浏览器限制自动播放时保留手动播放键。
                playing.value = false;
            }
        },

        step(offset) {
            video.value.pause();
            playAction.seek(Math.round(seconds.value * 30) + offset);
        },

        seek(index) {
            const time = Math.max(0, Math.min(lastFrame.value, index)) / 30;
            if (!videoFailed.value && video.value.readyState) video.value.currentTime = time;
            renderAction.draw(time);
        },

        sought() {
            renderAction.draw(video.value.currentTime);
        },

        displayFrame(now, metadata) {
            if (!video.value.seeking) renderAction.draw(metadata.mediaTime);
            callback = video.value.requestVideoFrameCallback(playAction.displayFrame);
        },

        poll() {
            cancelAnimationFrame(frame);
            if (video.value.paused) return;
            if (!video.value.seeking) renderAction.draw(video.value.currentTime);
            frame = requestAnimationFrame(playAction.poll);
        }
    };
</script>

<style scoped lang="scss">
    .comparison {
        display: grid;
        align-content: center;
        gap: 20px;
        width: min(1320px, 100%);
        min-height: 100%;
        margin: auto;
        padding: 24px 32px;
        &:has(.overlay) {
            max-width: calc((100vh - 255px) * 2.4 + 64px);
            min-width: 820px;
        }
        button {
            color: var(--ui-text);
            background: var(--ui-panel);
            border: 1px solid var(--ui-line);
            border-radius: 6px;
            padding: 8px 16px;
            cursor: pointer;
            &[aria-pressed='true'] {
                color: var(--ui-accent);
                border-color: currentColor;
            }
        }
        input {
            accent-color: var(--ui-accent);
        }
        .compare-bar,
        .transport {
            display: flex;
            align-items: center;
            gap: 14px;
        }
        .compare-bar {
            justify-content: space-between;
            h2 {
                font-size: clamp(18px, 2vw, 26px);
            }
        }
        .transport {
            padding: 14px;
            background: var(--ui-panel);
            border: 1px solid var(--ui-line);
            border-radius: 10px;
            button {
                background: var(--ui-raised);
                &:first-child {
                    background: var(--ui-accent);
                    color: var(--ui-on-accent);
                }
                &:disabled {
                    opacity: 0.48;
                }
            }
            input {
                flex: 1;
                min-width: 90px;
            }
            output {
                font: 13px var(--arcade-mono);
                color: var(--ui-muted);
            }
        }
        .screens {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
            position: relative;
            .screen {
                position: relative;
                overflow: hidden;
                aspect-ratio: 12/5;
                border-radius: 10px;
                background: #030303;
                video,
                canvas {
                    display: block;
                    width: 100%;
                    height: 100%;
                }
                .caption {
                    position: absolute;
                    left: 12px;
                    bottom: 10px;
                    color: #fff;
                    background: #101421aa;
                    padding: 5px 9px;
                    border-radius: 5px;
                    font-size: 12px;
                }
                p {
                    position: absolute;
                    inset: 36% 12px auto;
                    text-align: center;
                }
            }
            &.overlay {
                display: block;
                .replica {
                    position: absolute;
                    inset: 0;
                    clip-path: inset(0 0 0 var(--split));
                }
                .replica .caption {
                    left: auto;
                    right: 12px;
                }
                .divider {
                    position: absolute;
                    inset: 0 auto 0 var(--split);
                    width: 1px;
                    background: var(--ui-accent);
                    b {
                        position: absolute;
                        top: 50%;
                        transform: translate(-50%, -50%);
                        border-radius: 16px;
                        padding: 3px 7px;
                        white-space: nowrap;
                        background: var(--ui-accent);
                        color: #102322;
                    }
                }
                .wipe {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    opacity: 0;
                    cursor: ew-resize;
                }
                &:focus-within {
                    outline: 2px solid var(--ui-accent);
                }
            }
        }
    }
</style>
