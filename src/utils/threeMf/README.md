# 3MF 加载与导出

`ThreeMfLoader.load(file, { signal })` 接收本地 `File` 或 `Blob`，成功后返回独立会话。解压、XML 解析、涂色细分、法线计算和模型打包都在该会话的 Worker 中执行。

```js
import { ThreeMfLoader } from '@/utils/threeMf/ThreeMfLoader';

const session = await ThreeMfLoader.load(file);
scene.add(session.model);

const modelFile = await session.exportModel();
const projectFile = session.exportProject();

// 关闭预览或替换文件时调用，同时释放 Worker 和 GPU 资源。
session.dispose();
```

- `model` 是 Y 轴向上的 Three.js Group，坐标长度单位为毫米。同一网格的多个实例共用几何体和材质。
- `stats` 包含实例数、实际使用的颜色数、原始三角面数及展开涂色后的面数。面数按场景实例统计。
- `exportModel()` 从当前会话的几何、颜色和实例矩阵生成标准 3MF，针织会话会导出带立体针纹的三角面。导出坐标为 Z 轴向上。
- `exportProject()` 返回原始文件。完整工程另存可保留原始组件结构、涂色树、盘位、耗材、切片参数以及所有厂商附件。旋转视角只影响预览。

MakeNow 工程可用 `mixed_filament_definitions` 定义虚拟耗材槽。预览和标准模型导出使用按配方比例加权的 RGBA 近似色。需要在切片器里继续使用原始混色配方时，选择「保存完整工程」。

## 目录结构

- `ThreeMfLoader.js` 是页面使用的公共入口，负责创建会话和释放资源。
- `config/` 保存读写共用的协议命名空间、部件路径和单位换算表。
- `io/` 负责 3MF 包读写、模型 XML 与涂色解析，以及 STL 读取。
- `knit/` 负责截面轮廓采样、针纹计算和可打印网格生成。
- `workers/` 接收会话请求，在后台调用读写和几何处理模块。

## 可打印针织转换

使用 `ThreeMfLoader.load(file, { signal, knit: { pitch: 4, relief: 0.9 } })` 创建针织会话；两个参数分别为毫米针距与最大凸起高度。支持当前查看器可读取的 3MF 和本地 STL 文件，STL 坐标按毫米解释。调整参数重新生成时总是从原文件开始。

算法在实际打印尺寸下细分闭合网格，沿水平截面轮廓排布 V 形针目，在水平表面切换到平面针纹。线股沿顶点法线抬升，触底位置保留。网格颜色随细分插值；相同网格在相同朝向、缩放下的多个实例共享转换结果。

输入应为闭合、绕序一致的实体。开口曲面需要先封闭；细槽、部件间隙与配合面会受指定凸起高度影响。分支汇合处可能出现换针或接缝。转换在独立 Worker 中进行，最多生成四百万个唯一网格三角面；过密时可加大针距或分件处理。

预览支持 Core 网格与基础材质、Materials 颜色组、Production 跨文件组件，以及配有耗材色表的逐面涂色。引用纹理或其他未实现的材质资源时会返回错误。模型与解析所需配置的解压总量上限为 512 MiB。
