import { Cpu, Grid, List, FolderOpened } from '@element-plus/icons-vue';

import { arcadeGames } from '@/config/arcadeGames';
import mahjongArt from '@/assets/arcade/mahjong.webp';

export const TOOL_INSERT_MS = 200;
export const TOOL_TRAVEL_MS = 700;

export const toolLayouts = [
    { value: 'poster', label: '卡带', icon: Cpu },
    { value: 'grid', label: '卡片', icon: Grid },
    { value: 'list', label: '列表', icon: List }
];

// 保留已有布局的存储值，旧的海报偏好在模型目录中对应按用途分组。
export const modelLayouts = [
    { value: 'grid', label: '网格', icon: Grid },
    { value: 'poster', label: '分组', icon: FolderOpened },
    { value: 'list', label: '列表', icon: List }
];

export const tools = [
    {
        name: '3D 模型颜色量化',
        description: '将 GLB 贴图量化为 4、6、8 或 12 色。',
        path: '/color-quantization',
        routeName: 'ColorQuantization',
        specimen: 'palette',
        component: () => import('@/views/ColorQuantization.vue'),
        category: '模型处理',
        format: 'GLB'
    },
    {
        name: '生成 FCOL 文件',
        description: '量化 GLB 模型并导出 FCOL，可选网格修复。',
        path: '/fcol-generate',
        routeName: 'FcolGenerate',
        specimen: 'layers',
        component: () => import('@/views/FcolGenerate.vue'),
        category: '模型处理',
        format: 'GLB → FCOL'
    },
    {
        name: 'FCOL 模型查看器',
        description: '按颜色分组查看模型，切换配色方案并检查面分布。',
        path: '/fcol-viewer',
        routeName: 'FcolViewer',
        specimen: 'facets',
        component: () => import('@/views/FcolViewer.vue'),
        category: '模型查看',
        format: 'GLB + FCOL'
    },
    {
        name: '3MF 模型查看器',
        description: '预览多色 3MF 模型，导出模型或保存完整切片工程。',
        path: '/3mf-viewer',
        routeName: 'ThreeMfViewer',
        specimen: 'vase',
        component: () => import('@/views/ThreeMfViewer.vue'),
        category: '模型查看',
        format: '3MF'
    },
    {
        name: 'OpenSCAD 查看器',
        description: '编写或上传脚本，实时编译并预览 3D 模型。',
        path: '/scad-viewer',
        routeName: 'ScadViewer',
        specimen: 'gear',
        component: () => import('@/views/ScadViewer.vue'),
        category: '参数化建模',
        format: 'SCAD'
    },
    {
        name: '3D 模型编辑器 · WebGL',
        description: '在 WebGL 视口中导入、移动、旋转和缩放模型。',
        path: '/model-editor/webgl',
        routeName: 'WebglEditor',
        specimen: 'mesh',
        component: () => import('@/views/WebglEditor.vue'),
        category: '模型处理',
        format: 'STL · GLB · GLTF · OBJ · 3MF · FBX'
    },
    {
        name: '3D 模型编辑器 · WebGPU',
        description: '使用支持 WebGPU 的设备导入和编辑模型。',
        path: '/model-editor/webgpu',
        routeName: 'WebgpuEditor',
        specimen: 'twist',
        component: () => import('@/views/WebgpuEditor.vue'),
        category: '模型处理',
        format: 'STL · GLB · GLTF · OBJ · 3MF · FBX'
    },
    {
        name: '柔光渲染对照',
        description: '同步查看原视频与 Three.js 实时光晕，拖动分界线比较细节。',
        path: '/glow-preview',
        routeName: 'GlowPreview',
        specimen: 'palette',
        component: () => import('@/views/GlowPreview.vue'),
        category: '渲染实验'
    },
    {
        name: '单机麻将',
        description:
            '与三家电脑打遵义捉鸡、贵阳捉鸡、四川血战到底或广东推倒胡，支持出牌提示和托管。',
        path: '/mahjong',
        routeName: 'MahjongGame',
        component: () => import('@/views/MahjongGame.vue'),
        category: '游戏',
        cartridgeArt: mahjongArt,
        posterColor: '#7caf92'
    },
    ...arcadeGames.map((game) => ({
        name: game.name,
        description: game.description,
        path: '/games/' + game.id,
        routeName: 'arcade-' + game.id,
        component: () => import('@/views/ArcadeGame.vue'),
        category: '游戏',
        cartridgeArt: game.art,
        screenArt: game.backdrop,
        posterColor: game.accent
    }))
];

export function toolSection(tool) {
    return tool.category === '游戏' ? 'games' : 'tools';
}

export function categoryOptions(entries, label) {
    const counts = new Map();
    for (const item of entries) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    return [
        { value: '', label, count: entries.length },
        ...Array.from(counts, ([value, count]) => ({ value, label: value, count }))
    ];
}
