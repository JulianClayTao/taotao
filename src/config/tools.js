import { Cpu, Grid, List } from '@element-plus/icons-vue';

import { arcadeGames } from '@/config/arcadeGames';
import gearArt from '@/assets/arcade/gear.webp';
import meshArt from '@/assets/arcade/mesh.webp';
import vaseArt from '@/assets/arcade/vase.webp';
import layersArt from '@/assets/arcade/layers.webp';
import mahjongArt from '@/assets/arcade/mahjong.webp';
import paletteArt from '@/assets/arcade/palette.webp';

export const TOOL_INSERT_MS = 200;
export const TOOL_TRAVEL_MS = 700;

export const toolLayouts = [
    { value: 'poster', label: '卡带', icon: Cpu },
    { value: 'grid', label: '卡片', icon: Grid },
    { value: 'list', label: '列表', icon: List }
];

export const tools = [
    {
        name: '3D 模型颜色量化',
        description: '将 GLB 贴图量化为 4、6、8 或 12 色。',
        path: '/color-quantization',
        routeName: 'ColorQuantization',
        component: () => import('@/views/ColorQuantization.vue'),
        category: '模型处理',
        format: 'GLB',
        cartridgeArt: paletteArt,
        posterColor: '#c5bef7'
    },
    {
        name: '生成 FCOL 文件',
        description: '量化 GLB 模型并导出 FCOL，可选网格修复。',
        path: '/fcol-generate',
        routeName: 'FcolGenerate',
        component: () => import('@/views/FcolGenerate.vue'),
        category: '模型处理',
        format: 'GLB → FCOL',
        cartridgeArt: layersArt,
        posterColor: '#d4eca8'
    },
    {
        name: 'FCOL 模型查看器',
        description: '按颜色分组查看模型，切换配色方案并检查面分布。',
        path: '/fcol-viewer',
        routeName: 'FcolViewer',
        component: () => import('@/views/FcolViewer.vue'),
        category: '模型查看',
        format: 'GLB + FCOL',
        cartridgeArt: meshArt,
        posterColor: '#193e78',
        posterInk: '#f0f6ff'
    },
    {
        name: '3MF 模型查看器',
        description: '预览多色 3MF 模型，导出模型或保存完整切片工程。',
        path: '/3mf-viewer',
        routeName: 'ThreeMfViewer',
        component: () => import('@/views/ThreeMfViewer.vue'),
        category: '模型查看',
        format: '3MF',
        cartridgeArt: vaseArt,
        posterColor: '#efb7a2'
    },
    {
        name: 'OpenSCAD 查看器',
        description: '编写或上传脚本，实时编译并预览 3D 模型。',
        path: '/scad-viewer',
        routeName: 'ScadViewer',
        component: () => import('@/views/ScadViewer.vue'),
        category: '参数化建模',
        format: 'SCAD',
        cartridgeArt: gearArt,
        posterColor: '#c9dcdf'
    },
    {
        name: '3D 模型编辑器 · WebGL',
        description: '在 WebGL 视口中导入、移动、旋转和缩放模型。',
        path: '/model-editor/webgl',
        routeName: 'WebglEditor',
        component: () => import('@/views/WebglEditor.vue'),
        category: '模型处理',
        format: 'STL · GLB · GLTF · OBJ · 3MF · FBX',
        posterColor: '#80c5bd'
    },
    {
        name: '3D 模型编辑器 · WebGPU',
        description: '使用支持 WebGPU 的设备导入和编辑模型。',
        path: '/model-editor/webgpu',
        routeName: 'WebgpuEditor',
        component: () => import('@/views/WebgpuEditor.vue'),
        category: '模型处理',
        format: 'STL · GLB · GLTF · OBJ · 3MF · FBX',
        posterColor: '#b0b8ed'
    },
    {
        name: '单机麻将',
        description: '在三维牌桌上与三家电脑打遵义捉鸡麻将。',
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
        posterColor: game.accent
    }))
];

const categoryCounts = new Map();
for (const tool of tools) {
    categoryCounts.set(tool.category, (categoryCounts.get(tool.category) ?? 0) + 1);
}

export const toolCategories = [
    { value: '', label: '全部工具', count: tools.length },
    ...Array.from(categoryCounts, ([value, count]) => ({ value, label: value, count }))
];
