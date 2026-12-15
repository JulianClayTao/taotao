import sky from '@/assets/learning/sky.svg';
import post from '@/assets/learning/post.svg';
import buddy from '@/assets/learning/buddy.svg';
import logic from '@/assets/learning/logic.svg';
import nature from '@/assets/learning/nature.svg';
import natureIcon from '@/assets/learning/sprout.svg';
import pinyin from '@/assets/learning/pinyin.webp';
import poetry from '@/assets/learning/poetry.webp';
import numbers from '@/assets/learning/numbers.webp';
import painting from '@/assets/learning/painting.webp';
import treasure from '@/assets/learning/treasure.webp';
import pinyinIcon from '@/assets/learning/pinyinIcon.png';
import playground from '@/assets/learning/playground.svg';
import poetryIcon from '@/assets/learning/poetryIcon.png';
import numbersIcon from '@/assets/learning/numbersIcon.png';
import paintingIcon from '@/assets/learning/paintingIcon.png';

export const lessons = [
    {
        id: 'adventure',
        artwork: { cover: treasure, icon: buddy, paper: '#fff1b7', spine: '#d48642' },
        name: '小兔闯关岛',
        path: '/learn/adventure',
        description: '挑战 96 关，收集探险勋章。还有随机挑战和错题加练。',
        keywords:
            '游戏 闯关模式 拼音 古诗 数学 动物 记忆 星空 时钟 光影 科普 太空 星球 行星 科学实验 混色 认时间 动物森林 挑战 启蒙 进阶',
        component: () => import('@/components/learning/AdventureLesson.vue')
    },
    {
        id: 'coding',
        artwork: { cover: playground, icon: buddy, paper: '#d9f0cd', spine: '#4b9787' },
        name: '小兔编程',
        path: '/learn/coding',
        description: '看示范、猜落点，写积木程序挑战 72 关。还能自己设计机关花园。',
        keywords: '编程 积木 逻辑 迷宫 方向 小兔 顺序 规划 拆解 重复 循环 判断 条件 调试 作品 创作',
        component: () => import('@/components/learning/CodingLesson.vue')
    },
    {
        id: 'playground',
        artwork: { cover: logic, icon: logic, paper: '#fae3cc', spine: '#bc7750' },
        name: '思维游乐园',
        path: '/learn/playground',
        description: '配天平、补对称画、编小曲，动手玩 54 关。',
        keywords: '逻辑 水果 天平 平衡 重量 数学 对称 镜子 像素画 音乐 乐队 节拍 旋律 编曲 闯关',
        component: () => import('@/components/learning/PlaygroundLesson.vue')
    },
    {
        id: 'science',
        artwork: { cover: sky, icon: sky, paper: '#e6e1ff', spine: '#8066ab' },
        name: '小小科普馆',
        path: '/learn/science',
        description: '看图听线索，猜动物和天体。调彩灯，放大影子，学看时钟。',
        keywords:
            '科普 太空 星球 星星 科学实验 混光 物理 时间 海豚 企鹅 青蛙 大熊猫 蜜蜂 月球 行星 地球 认知',
        component: () => import('@/components/learning/ScienceLesson.vue')
    },
    {
        id: 'pinyin',
        artwork: { cover: pinyin, icon: pinyinIcon, paper: '#fae4bc', spine: '#ae6650' },
        name: '拼音启蒙',
        path: '/learn/pinyin',
        description: '选韵母、找声母、自己拼，开动拼读列车，听词练声调。',
        component: () => import('@/components/learning/PinyinLesson.vue')
    },
    {
        id: 'poetry',
        artwork: { cover: poetry, icon: poetryIcon, paper: '#d4e5da', spine: '#548a85' },
        name: '古诗启蒙',
        path: '/learn/poetry',
        description: '走进 16 首古诗的画卷，补诗句、排顺序、听诗意找原句。',
        component: () => import('@/components/learning/PoetryLesson.vue')
    },
    {
        id: 'numbers',
        artwork: { cover: numbers, icon: numbersIcon, paper: '#f7e2b6', spine: '#b77a46' },
        name: '数学启蒙',
        path: '/learn/numbers',
        description: '小鸭池塘学加减、猜变化，水果摊比多少、凑十，串珠找规律。',
        component: () => import('@/components/learning/NumberLesson.vue')
    },
    {
        id: 'painting',
        artwork: { cover: painting, icon: paintingIcon, paper: '#f5d5c7', spine: '#ae726e' },
        name: '自由绘画',
        path: '/learn/painting',
        description: '选画纸、涂颜色，体验对称像素画。打开草稿继续画，或上传自己的底图。',
        component: () => import('@/components/learning/PaintLesson.vue')
    },
    {
        id: 'typing',
        artwork: { cover: post, icon: post, paper: '#ffecd2', spine: '#d37b4d' },
        name: '键盘小邮局',
        platform: '仅电脑 Web',
        path: '/learn/typing',
        description: '用实体键盘找字母、跟打拼音、看图拼写，帮小兔投递 74 封信。',
        keywords: '输入法 打字 指法',
        component: () => import('@/components/learning/TypingLesson.vue')
    },
    {
        id: 'nature',
        artwork: { cover: nature, icon: natureIcon, paper: '#e4edbb', spine: '#649963' },
        name: '自然探秘',
        path: '/learn/nature',
        description: '种向日葵、看蝴蝶变身、跟小水滴去旅行。排一排故事，听 12 条线索找图。',
        component: () => import('@/components/learning/NatureLesson.vue')
    }
];
