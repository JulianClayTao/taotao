<template>
    <CodeDialog title="我的作品" @close="emit('close')">
        <!-- 作品只保存在当前浏览器，下载的文件包含地图和程序 -->
        <p>{{
            saved
                ? '自动保存在这台设备上。导出文件，就能在其他设备接着玩。'
                : '本机存储不可用，请导出作品，以免刷新后丢失。'
        }}</p>
        <div class="shelf">
            <p v-if="!projects.length" class="intro">还没有作品。先来设计一座自己的花园吧！</p>
            <div v-for="(project, i) in projects" :key="i" class="item">
                <template v-if="deleting === i">
                    <strong>删除「{{ project.name }}」？</strong>
                    <button @click="deleting = -1">取消</button>
                    <button class="remove" @click="libraryAction.remove(i)">确认删除</button>
                </template>
                <template v-else>
                    <button class="open" @click="emit('open', i)">
                        <span
                            class="thumb"
                            :style="{
                                gridTemplateColumns: 'repeat(' + project.rows[0].length + ',1fr)'
                            }"
                        >
                            <i
                                v-for="(cell, n) in project.rows.join('')"
                                :key="n"
                                :data-tile="cell"
                            ></i>
                        </span>
                        <span
                            >{{ project.name || '未命名'
                            }}<small>{{ project.blocks.length }} 块积木</small></span
                        >
                    </button>
                    <button @click="libraryAction.download(project)">导出</button>
                    <button class="remove" @click="deleting = i">删除</button>
                </template>
            </div>
        </div>
        <div class="buttons">
            <button class="sunny" :disabled="full" @click="emit('create')">新建花园</button>
            <button :disabled="full" @click="file.click()">导入作品</button>
            <input
                type="file"
                ref="file"
                hidden
                accept=".json,application/json"
                @change="libraryAction.upload"
            />
        </div>
        <p v-if="error || full" role="status">{{
            error || '作品架已满。导出备份、删除旧作品后再试。'
        }}</p>
    </CodeDialog>
</template>
<script setup>
    import { ref, computed, onBeforeUnmount } from 'vue';

    import CodeDialog from './CodeDialog.vue';

    import { readProject, projectLimit } from '@/services/learning/codeBook';

    const props = defineProps({ projects: { type: Array, required: true }, saved: Boolean });
    const deleting = ref(-1);
    const file = ref(null);
    const error = ref('');
    let alive = true;
    const emit = defineEmits(['close', 'open', 'create', 'remove', 'import']);
    const full = computed(() => props.projects.length >= projectLimit);

    onBeforeUnmount(() => {
        alive = false;
    });

    const libraryAction = {
        remove(i) {
            deleting.value = -1;
            emit('remove', i);
        },

        download(project) {
            const text = JSON.stringify({ format: 'taotao-coding-1', project });
            const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = (project.name || '我的花园') + '.json';
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        },

        async upload(event) {
            const entry = event.target.files[0];
            event.target.value = '';
            if (!entry) return;
            if (entry.size > 32768) {
                error.value = '文件太大，请选择从小兔编程导出的作品。';
                return;
            }
            try {
                const data = JSON.parse(await entry.text());
                if (!alive) return;
                const project = readProject(data?.project);
                if (data?.format !== 'taotao-coding-1' || !project) {
                    error.value = '没有读懂这个文件，请选择小兔编程的作品。';
                    return;
                }
                emit('import', project);
            } catch {
                error.value = '读取失败，请选择完整的作品文件。';
            }
        }
    };
</script>
<style scoped lang="scss">
    .shelf {
        max-height: 52dvh;
        overflow: auto;
        padding: 2px 4px 6px;
        .intro {
            text-align: center;
            background: var(--tint);
            padding: 30px 12px;
            border-radius: 18px;
        }
        .item {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 6px 0;
            strong {
                flex: 1;
                overflow-wrap: anywhere;
            }
            button {
                padding-inline: 8px;
            }
            .remove {
                color: #a33236;
            }
            .open {
                flex: 1;
                min-width: 0;
                text-align: left;
                display: flex;
                align-items: center;
                gap: 10px;
                overflow-wrap: anywhere;
                small {
                    display: block;
                    font-weight: 500;
                    font-size: 13px;
                    margin-top: 4px;
                }
                .thumb {
                    display: grid;
                    gap: 1px;
                    width: 54px;
                    height: 42px;
                    flex-shrink: 0;
                    i {
                        background: #b8da80;
                        border-radius: 2px;
                        &[data-tile='S'] {
                            background: #5c4a39;
                        }
                        &[data-tile='C'] {
                            background: #ffa12f;
                        }
                        &[data-tile='F'] {
                            background: #d85594;
                        }
                        &[data-tile='~'] {
                            background: #53b4e2;
                        }
                        &[data-tile='I'] {
                            background: #ace5f8;
                        }
                        &[data-tile='P'] {
                            background: #8b56d6;
                        }
                        &[data-tile='*'],
                        &[data-tile='K'] {
                            background: #fcc236;
                        }
                        &[data-tile='B'],
                        &[data-tile='D'] {
                            background: #a75f31;
                        }
                        &[data-tile='T'] {
                            background: #dc4d3f;
                        }
                        &[data-tile='H'] {
                            background: #eb634c;
                        }
                    }
                }
            }
        }
    }
    .buttons {
        display: flex;
        gap: 10px;
        button {
            flex: 1;
        }
    }
</style>
