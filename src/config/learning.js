import pinyin from '@/assets/learning/pinyin.webp';
import poetry from '@/assets/learning/poetry.webp';
import numbers from '@/assets/learning/numbers.webp';
import painting from '@/assets/learning/painting.webp';
import pinyinIcon from '@/assets/learning/pinyinIcon.png';
import poetryIcon from '@/assets/learning/poetryIcon.png';
import numbersIcon from '@/assets/learning/numbersIcon.png';
import paintingIcon from '@/assets/learning/paintingIcon.png';

export const lessons = [
    {
        id: 'pinyin',
        artwork: { cover: pinyin, icon: pinyinIcon, paper: '#fae4bc', spine: '#ae6650' },
        name: '拼音启蒙',
        path: '/learn/pinyin',
        description: '认读声母、韵母和整体认读音节，用例词练声调。',
        component: () => import('@/components/learning/PinyinLesson.vue')
    },
    {
        id: 'poetry',
        artwork: { cover: poetry, icon: poetryIcon, paper: '#d4e5da', spine: '#548a85' },
        name: '古诗启蒙',
        path: '/learn/poetry',
        description: '读一首小诗，补上下一句。',
        component: () => import('@/components/learning/PoetryLesson.vue')
    },
    {
        id: 'numbers',
        artwork: { cover: numbers, icon: numbersIcon, paper: '#f7e2b6', spine: '#b77a46' },
        name: '数学启蒙',
        path: '/learn/numbers',
        description: '到小鸭池塘看一看、数一数，学会十以内的加减法。',
        component: () => import('@/components/learning/NumberLesson.vue')
    },
    {
        id: 'painting',
        artwork: { cover: painting, icon: paintingIcon, paper: '#f5d5c7', spine: '#ae726e' },
        name: '自由绘画',
        path: '/learn/painting',
        description: '给线稿涂色，把自己的图片变成填色底图，也能自由画像素画。',
        component: () => import('@/components/learning/PaintLesson.vue')
    }
];

export const poems = [
    {
        title: '咏鹅',
        author: '骆宾王',
        lines: ['鹅，鹅，鹅，', '曲项向天歌。', '白毛浮绿水，', '红掌拨清波。']
    },
    {
        title: '静夜思',
        author: '李白',
        lines: ['床前明月光，', '疑是地上霜。', '举头望明月，', '低头思故乡。']
    },
    {
        title: '春晓',
        author: '孟浩然',
        lines: ['春眠不觉晓，', '处处闻啼鸟。', '夜来风雨声，', '花落知多少。']
    },
    {
        title: '悯农（其二）',
        author: '李绅',
        lines: ['锄禾日当午，', '汗滴禾下土。', '谁知盘中餐，', '粒粒皆辛苦。']
    }
];
