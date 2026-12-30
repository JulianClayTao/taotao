import { paths } from './curriculum/paths.js';
import whyBook from '../assets/learning/whyBook.svg';
import bodyBook from '../assets/learning/bodyBook.svg';
import atlasBook from '../assets/learning/atlasBook.svg';
import buildBook from '../assets/learning/buildBook.svg';
import makerBook from '../assets/learning/makerBook.svg';
import oceanBook from '../assets/learning/oceanBook.svg';
import spaceBook from '../assets/learning/spaceBook.svg';
import fossilBook from '../assets/learning/fossilBook.svg';

const studioKeywords =
    ' 机械剧场 凸轮 皮带 推杆 滚珠 搬运 图形工坊 旋转花窗 拼花 积木 剪影 套色 印刷 格子传真 游程' +
    ' 动物观察站 保护色 蝴蝶 足迹 鸟喙 青蛙 候鸟 迁徙 科学侦探社 天平 色谱 色带 透光 宝箱 推理' +
    ' 水力工坊 喷泉小站 连通器 连通水杯 筒车送水 水珠迷宫 雨水花园 灌溉 建筑工地 砌墙 错缝砖墙 斜撑工场 阳光雨棚 遮阳棚 折盒工坊 纸盒 正方体 展开图 街角看楼 街景' +
    ' 光影片场 小孔相机 成像 水下寻光 折射 彩灯舞台 混光 车窗风景 视差 小兔动画社 分镜 交通小镇 滚轮画家 圆周 摆线 道岔列车 路口指挥家 排队 森林巴士 地铁探路';

export const lessons = [
    {
        id: 'maker',
        name: '小小创造家',
        path: '/learn/maker',
        artwork: { cover: makerBook, tint: '#c6f0dd', ink: '#166650' },
        focus: '510 项 · 探索岛 420 关',
        description: '拍动画、开列车、配彩灯，挑战 420 关。带上实验单动手验证。',
        keywords:
            '动手 家庭实验室 创意手工坊 工程实践 实验笔记 科普 折纸 彩绘 小车 吸水 探索岛 自然观察 生活发明 蜜蜂 月相 传粉 齿轮 收纳 风向 量杯 水管 奇妙物理 地球实验 滑行 摆钟 反射 彩光 积木 岩层 筛子 蒸发 海绵 反照率 星际基地 蓝湾港口 火星车 日食 太阳能 空投 降落伞 星图 船闸 声呐 回声 灯塔 货轮 洋流' +
            studioKeywords,
        component: () => import('@/components/learning/maker/MakerHall.vue')
    },
    {
        id: 'why',
        name: '十万个为什么',
        path: '/learn/why',
        artwork: { cover: whyBook, tint: '#ffebb7', ink: '#834a17' },
        focus: '1700 问 · 原理探索',
        description: '动动模型，翻开答案，带着生活里的问题动手验证。',
        keywords:
            '问答 百科 科普 好奇 生活 发现 原理 光影 力学 为什么 探索岛 自然观察 生活发明 月亮 蜜蜂 叶片 齿轮 奇妙物理 地球实验 镜子 反射 滤片 摩擦 连锁 摆钟 径流 蒸发 筛子 岩层 屋顶 星际基地 蓝湾港口 火星车 日食 太阳能 空投 降落伞 星图 船闸 声呐 回声 灯塔 货轮 洋流' +
            studioKeywords,
        component: () => import('@/components/learning/maker/MakerHall.vue')
    },
    {
        id: 'fossil',
        name: '恐龙考古馆',
        path: '/learn/fossil',
        artwork: { cover: fossilBook, tint: '#e2f4bf', ink: '#406820' },
        focus: '90 关 · 挖掘与复原',
        description: '刷开土层、拼出骨架，在史前时间轴上辨认 30 种恐龙。',
        keywords: '恐龙 三角龙 霸王龙 骨架 化石 挖掘 考古 侏罗纪 三叠纪 白垩纪 复原 博物馆',
        component: () => import('@/components/learning/explore/FossilHall.vue')
    },
    {
        id: 'body',
        name: '人体探秘馆',
        path: '/learn/body',
        artwork: { cover: bodyBook, tint: '#ffe3dd', ink: '#ad3e54' },
        focus: '90 关 · 身体探秘',
        description: '旋转分层人体模型，探索器官分工，跟着氧气和食物旅行。',
        keywords: '人体 身体 器官 大脑 眼睛 心脏 肺 消化 骨骼 肌肉 免疫 呼吸 血液 循环 健康',
        component: () => import('@/components/learning/explore/BodyHall.vue')
    },
    {
        id: 'ocean',
        name: '深海探险馆',
        path: '/learn/ocean',
        artwork: { cover: oceanBook, tint: '#cdf1ff', ink: '#086487' },
        focus: '90 关 · 潜艇探险',
        description: '驾驶潜水艇，打开探照灯观察海底生物，守护珊瑚家园。',
        keywords: '海洋 海底 海沟 珊瑚 海龟 潜水 鲸鱼 水母 生态 深度 潜水艇 环保',
        component: () => import('@/components/learning/explore/OceanHall.vue')
    },
    {
        id: 'world',
        name: '世界探索馆',
        path: '/learn/world',
        artwork: { cover: atlasBook, tint: '#d1f5e7', ink: '#146854' },
        focus: '54 关 · 环球旅行',
        description: '转动地球仪，找出地标、动物家园和环球航线。',
        keywords:
            '地理 大洲 国家 亚洲 非洲 欧洲 大洋洲 南极洲 北美洲 南美洲 海洋 动物 地图 旅行 熊猫 企鹅 长城 金字塔 航线 赤道 经纬度',
        component: () => import('@/components/learning/explore/WorldHall.vue')
    },
    {
        id: 'space',
        name: '宇宙探索馆',
        path: '/learn/space',
        artwork: { cover: spaceBook, tint: '#e3e0ff', ink: '#6141a2' },
        focus: '60 关 · 行星与月相',
        description: '探访八颗行星，拨动月相，比较公转。',
        keywords:
            '天文 宇宙 太阳系 月亮 月球 地球 公转 轨道 水星 金星 火星 木星 土星 天王星 海王星',
        component: () => import('@/components/learning/explore/SpaceHall.vue')
    },
    {
        id: 'engineer',
        name: '小小工程师',
        path: '/learn/engineer',
        artwork: { cover: buildBook, tint: '#ffebc6', ink: '#9a4d10' },
        focus: '54 关 · 搭桥与搬运',
        description: '搭桥让卡车过河，操作滑轮吊车，搭斜坡搬运货物。',
        keywords: '物理 工程 建造 承重 预算 机械 滑轮 斜面 省力 桥梁',
        component: () => import('@/components/learning/explore/EngineerHall.vue')
    },
    {
        id: 'adventure',
        artwork: { toy: 0, tint: '#fff0bf', ink: '#a95a15' },
        focus: '120 关 · 综合挑战',
        name: '小兔闯关岛',
        path: '/learn/adventure',
        description: '在十座小岛挑战 120 关，收集探险勋章。再玩图片记忆接力。',
        keywords:
            '游戏 闯关模式 成长绘本 记忆接力 词图农场 拼音 古诗 数学 动物 记忆 星空 时钟 光影 科普 太空 星球 行星 科学实验 混色 认时间 动物森林 挑战 启蒙 进阶',
        component: () => import('@/components/learning/AdventureLesson.vue')
    },
    {
        id: 'coding',
        artwork: { toy: 1, tint: '#c9f3e5', ink: '#157363' },
        focus: '72 关 · 积木编程',
        name: '小兔编程',
        path: '/learn/coding',
        description: '看示范、猜落点、修程序，搭积木挑战 72 关。再带小兔滑过冰桥，设计机关花园。',
        keywords:
            '编程 冰桥 路线 积木 逻辑 迷宫 方向 小兔 顺序 规划 拆解 重复 循环 判断 条件 调试 作品 创作',
        component: () => import('@/components/learning/CodingLesson.vue')
    },
    {
        id: 'playground',
        artwork: { toy: 2, tint: '#ffdec7', ink: '#a64727' },
        focus: '72 关 · 逻辑游戏',
        name: '思维游乐园',
        path: '/learn/playground',
        description: '玩天平、画对称图、编小曲，挑战图形数独和找规律接龙。',
        keywords:
            '逻辑 规律 接龙 图形数独 水果 天平 平衡 重量 数学 对称 镜子 像素画 音乐 乐队 节拍 旋律 编曲 闯关',
        component: () => import('@/components/learning/PlaygroundLesson.vue')
    },
    {
        id: 'science',
        artwork: { toy: 3, tint: '#e2e4ff', ink: '#5854a5' },
        focus: '太空 · 动物 · 实验',
        name: '小小科普馆',
        path: '/learn/science',
        description:
            '认动物、探太空，预测 32 个材料实验的结果。点亮小灯，移动木棒，看看影子怎么变。',
        keywords:
            '科普 太空 星球 星星 沉浮 磁铁 溶解 导电 科学实验 混光 彩灯 影子 时钟 时间 材料 磁力 导体 水 浮力 电路 串联 并联 开关 物理 海豚 企鹅 青蛙 大熊猫 蜜蜂 月球 行星 地球 认知',
        component: () => import('@/components/learning/ScienceLesson.vue')
    },
    {
        id: 'pinyin',
        artwork: { toy: 4, tint: '#ffe1e8', ink: '#a63e65' },
        focus: '声调飞行 · 双字连拼',
        name: '拼音启蒙',
        path: '/learn/pinyin',
        description: '跟小鸟飞出四声，坐拼读列车认 48 个字，再挑战双字连拼。',
        keywords: '声调 认读 拼词 声母 韵母 整体认读音节 自己拼 生活 郊游 农场 发现',
        component: () => import('@/components/learning/PinyinLesson.vue')
    },
    {
        id: 'poetry',
        artwork: { toy: 5, tint: '#e2efcd', ink: '#426934' },
        focus: '40 首 · 看图拼诗',
        name: '古诗启蒙',
        path: '/learn/poetry',
        description: '走进 40 首古诗的画卷，听句找画、猜诗意，从补一个字到拼出整句。',
        keywords:
            '找诗画 排诗句 花鸟鱼虫 山水天地 寻访诗人 田园童趣 春色秋光 江河湖畔 童年趣事 节日时光 花木精灵 故乡送别',
        component: () => import('@/components/learning/PoetryLesson.vue')
    },
    {
        id: 'numbers',
        artwork: { toy: 6, tint: '#d3ebff', ink: '#2368a2' },
        focus: '四则运算 · 九九表',
        name: '数学启蒙',
        path: '/learn/numbers',
        description: '启蒙到六年级，动手拨钟、分糖、搭积木，随机练习和闯关。',
        keywords:
            '年级课 小学 随机练习 题库 分数 小数 百分数 方程 比例 统计 图形 几何 小鸭池塘 有余数除法 混合运算 闯关 错题 乘法 除法 乘除法 九九表 九九乘法表 口诀表 乘法口诀 整除 四则运算 平均分 公平分配 余数 分一分 分点心 水果比多少 串珠找规律 凑十挑战 猜变化 加减法 进位 退位 借位 竖式 100以内 1000以内 千以内 口算 心算课 接着数 倒着数 凑十法 双倍加一 平十法 破十法 连加 想加算减',
        component: () => import('@/components/learning/NumberLesson.vue')
    },
    {
        id: 'painting',
        artwork: { toy: 7, tint: '#f3defd', ink: '#8340a1' },
        focus: '16 张 · 涂色调色',
        name: '自由绘画',
        keywords:
            '调色 混色 深浅 对称像素画 草稿 量化 上传 雪地企鹅 小熊 风车 冰淇淋 海龟 花园 热气球 荷叶青蛙',
        path: '/learn/painting',
        description: '拿红黄蓝调出新颜色，再给 16 张画纸涂色、上传底图或玩对称画。',
        component: () => import('@/components/learning/PaintLesson.vue')
    },
    {
        id: 'typing',
        artwork: { toy: 8, tint: '#ffe2cc', ink: '#a14b24' },
        focus: '122 封 · 指法练习',
        name: '键盘小邮局',
        platform: '仅电脑 Web',
        path: '/learn/typing',
        description: '用实体键盘找字母、跟打拼音、投递 122 封信，再试试词语默打。',
        keywords: '输入法 默打 双字 打字 指法 找键位 拼音跟打',
        component: () => import('@/components/learning/TypingLesson.vue')
    },
    {
        id: 'nature',
        artwork: { toy: 9, tint: '#dbf2cc', ink: '#386c37' },
        focus: '10 个故事 · 观察推理',
        name: '自然探秘',
        path: '/learn/nature',
        description: '看小蝌蚪变青蛙，跟蒲公英去旅行。在闯关里给 10 个故事找线索。',
        keywords:
            '冰块 潮汐 海边 蒲公英 雨后 影子 种向日葵 蝴蝶变身 毛毛虫 水滴旅行 水循环 排一排 猜一猜',
        component: () => import('@/components/learning/NatureLesson.vue')
    },
    ...paths.map(({ id, title, toy, tint, ink, focus, description, keywords }) => ({
        id,
        name: title,
        artwork: { toy, tint, ink },
        focus,
        description,
        keywords: keywords + ' 成长实验室 试验区 年级课',
        path: '/learn/' + id,
        component: () => import('@/components/learning/curriculum/YearLesson.vue')
    }))
];

export const lessonArtwork = Object.fromEntries(lessons.map((item) => [item.id, item.artwork]));
