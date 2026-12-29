import { gameRegistry } from '@/config/gameRegistry';
import mahjongCover from '@/assets/boardgames/mahjong.webp';

export const TOOL_INSERT_MS = 200;
export const TOOL_TRAVEL_MS = 700;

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
        description: '检查 3MF 或 STL，生成针织模型或保存切片工程。',
        path: '/3mf-viewer',
        routeName: 'ThreeMfViewer',
        specimen: 'vase',
        component: () => import('@/views/ThreeMfViewer.vue'),
        category: '模型查看',
        format: '3MF · STL'
    },
    {
        name: 'OpenSCAD 查看器',
        description: '从示例、脚本或本地文件编译几何模型。',
        path: '/scad-viewer',
        routeName: 'ScadViewer',
        specimen: 'gear',
        component: () => import('@/views/ScadViewer.vue'),
        category: '参数化建模',
        format: 'SCAD'
    },
    {
        name: '模型编辑器 · WebGL',
        description: '移动、旋转或缩放场景对象，导出 GLB。',
        path: '/model-editor/webgl',
        routeName: 'WebglEditor',
        specimen: 'mesh',
        component: () => import('@/views/WebglEditor.vue'),
        category: '模型处理',
        format: 'GLB · STL · OBJ · 3MF · FBX · GLTF'
    },
    {
        name: '模型编辑器 · WebGPU',
        description: '在支持 WebGPU 的浏览器中编辑三维场景。',
        path: '/model-editor/webgpu',
        routeName: 'WebgpuEditor',
        specimen: 'twist',
        component: () => import('@/views/WebgpuEditor.vue'),
        category: '模型处理',
        format: 'GLB · STL · OBJ · 3MF · FBX · GLTF'
    },
    {
        name: '柔光渲染对照',
        description: '体验交互光带，逐帧对照原视频与实时光晕。',
        path: '/glow-preview',
        routeName: 'GlowPreview',
        specimen: 'glow',
        format: 'Three.js',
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
        group: '麻将',
        highlights: '捉鸡 · 血战 · 推倒胡',
        cover: mahjongCover
    },
    ...Object.values(gameRegistry).map((game) => ({
        name: game.name,
        description: game.description,
        path: game.path,
        routeName: game.routeName,
        component: () => import('@/views/ArcadeGame.vue'),
        category: '游戏',
        group: game.social ? '策略推理' : '经典棋类',
        highlights: game.edition.replaceAll(' / ', ' · '),
        keywords: game.modes.map((mode) => mode.name + ' ' + mode.text).join(' '),
        cover: new URL(`../assets/boardgames/${game.id}.webp`, import.meta.url).href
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
