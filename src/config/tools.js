import { View, Brush, Monitor, Document } from '@element-plus/icons-vue';

export const tools = [
    {
        name: '3D模型颜色量化',
        description: '上传GLB模型，将贴图颜色量化为指定数量的色彩，支持4/6/8/12色',
        path: '/color-quantization',
        icon: Brush
    },
    {
        name: '生成 FCOL 文件',
        description: '上传GLB模型，自动量化并生成FCOL格式文件，支持可选网格修复',
        path: '/fcol-generate',
        icon: Document
    },
    {
        name: 'FCOL 模型查看器',
        description: '上传GLB模型和FCOL文件，按颜色分组渲染3D模型，支持多方案切换与面分布查看',
        path: '/fcol-viewer',
        icon: View
    },
    {
        name: '3MF 模型查看器',
        description: '预览多色 3MF 模型，导出模型或保存完整切片工程',
        path: '/3mf-viewer',
        icon: View
    },
    {
        name: 'OpenSCAD 查看器',
        description: '编写或上传OpenSCAD脚本，实时编译并渲染3D模型',
        path: '/scad-viewer',
        icon: Monitor
    }
];
