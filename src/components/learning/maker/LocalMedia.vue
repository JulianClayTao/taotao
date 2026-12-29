<template>
    <!-- 媒体留在本地，只有用户点击录音后才申请麦克风权限 -->
    <div class="media">
        <template v-if="audio">
            <audio v-if="url" :src="url" controls />
            <p>讲一讲你是怎样做的，有什么新发现？</p>
            <button v-if="active" @click="mediaAction.stop">停止并保存 · {{ seconds }} 秒</button>
            <button v-else-if="!url" :disabled="busy" @click="mediaAction.record"
                >开始录音 · 最多 30 秒</button
            >
            <small v-if="active">切换页面或关闭笔记将放弃本次录音。</small>
        </template>
        <template v-else>
            <img v-if="url" :src="url" alt="本轮的作品照片" />
            <p v-else>请只拍作品，不要拍到人脸或姓名。</p>
            <input
                ref="picker"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                @change="mediaAction.choose"
            />
            <button v-if="!url" :disabled="busy" @click="picker.click()">选择作品照片</button>
        </template>
        <button v-if="url" :disabled="busy" @click="mediaAction.remove">{{
            confirming ? '确认删除？' : '移除' + (audio ? '录音' : '照片')
        }}</button>
        <small role="status">{{ message }}</small>
    </div>
</template>

<script setup>
    import { ref, onMounted, onBeforeUnmount } from 'vue';

    import { attachment } from '@/services/learning/makerLog';

    const props = defineProps({ storageKey: String, audio: Boolean });
    const key = props.storageKey + (props.audio ? '.voice' : '.photo');
    const picker = ref(null);
    const url = ref('');
    const active = ref(false);
    const seconds = ref(0);
    const message = ref('');
    const confirming = ref(false);
    const busy = ref(true);
    let recorder;
    let stream;
    let timer;
    let closed = false;

    onMounted(() => mediaAction.load());

    onBeforeUnmount(() => {
        closed = true;
        if (recorder?.state === 'recording') recorder.stop();
        mediaAction.release();
        URL.revokeObjectURL(url.value);
    });

    const mediaAction = {
        async load(blob) {
            busy.value = true;
            message.value = '';
            try {
                const stored = await attachment(key, blob);
                if (closed) return;
                const file = blob === undefined ? stored : blob;
                URL.revokeObjectURL(url.value);
                url.value = file instanceof Blob ? URL.createObjectURL(file) : '';
                confirming.value = false;
            } catch {
                message.value = '本机附件读写失败，请检查浏览器存储权限和剩余空间。';
            } finally {
                busy.value = false;
            }
        },

        async choose(event) {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            if (
                !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
                file.size > 10 * 1024 * 1024
            ) {
                message.value = '请选择 10 MB 以内的 JPG、PNG 或 WebP。';
                return;
            }
            busy.value = true;
            const preview = new Image();
            const src = URL.createObjectURL(file);
            try {
                preview.src = src;
                await preview.decode();
                if (!closed) await mediaAction.load(file);
            } catch {
                message.value = '无法打开这张照片，请换一张。';
            } finally {
                URL.revokeObjectURL(src);
                busy.value = false;
            }
        },

        remove() {
            if (confirming.value) mediaAction.load(null);
            else confirming.value = true;
        },

        async record() {
            if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
                message.value = '当前环境不支持录音，可以在画板写下发现。';
                return;
            }
            busy.value = true;
            message.value = '';
            try {
                stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                if (closed) return mediaAction.release();
                recorder = new MediaRecorder(stream);
                const parts = [];
                recorder.ondataavailable = (event) => {
                    if (event.data.size) parts.push(event.data);
                };
                recorder.onstop = () => {
                    mediaAction.release();
                    if (closed) return;
                    if (!parts.length) {
                        busy.value = false;
                        message.value = '没有录到声音，请再试一次。';
                        return;
                    }
                    mediaAction.load(new Blob(parts, { type: recorder.mimeType }));
                };
                recorder.start();
                seconds.value = 0;
                active.value = true;
                timer = setInterval(() => {
                    seconds.value++;
                    if (seconds.value >= 30) mediaAction.stop();
                }, 1000);
            } catch {
                mediaAction.release();
                busy.value = false;
                message.value = '无法使用麦克风，请确认权限或改用写字。';
            }
        },

        release() {
            clearInterval(timer);
            stream?.getTracks().forEach((track) => track.stop());
            active.value = false;
        },

        stop() {
            if (recorder?.state === 'recording') recorder.stop();
            mediaAction.release();
        }
    };
</script>

<style scoped lang="scss">
    .media {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 9px;
        align-items: center;
        background: #e4f1f2;
        border-radius: 12px;
        img {
            min-height: 0;
            max-height: 65%;
            max-width: 94%;
            object-fit: contain;
            border-radius: 10px;
        }
        p,
        small {
            margin: 0 10px;
            text-align: center;
        }
        audio {
            max-width: 92%;
        }
        button {
            background: #16665a;
            color: #fff;
            padding: 8px 15px;
            border-radius: 9px;
            border: 0;
            min-height: 38px;
            cursor: pointer;
            font: inherit;
        }
    }
</style>
