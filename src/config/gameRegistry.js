// 对局页、游戏目录、规则页与 Worker 共用可序列化注册信息。图片与 Vue 组件只在展示层加载。
const games = [
    {
        id: 'kingdoms',
        legend: 'stratagem',
        family: 'cards',
        scene: '赤壁烽火',
        report: '军帐 · 武将与阵营',
        feature: 'siege',
        modes: [
            { id: 'identity', name: '五人身份', text: '主忠反内 · 经典博弈' },
            { id: 'duel', name: '1V1 单挑', text: '双将对垒 · 生死一战' },
            { id: 'pairs', name: '2V2 协力', text: '对席为盟 · 互援破阵' },
            { id: 'court', name: '八人身份', text: '一主二忠四反一内' },
            { id: 'siege', name: '赤壁破阵', text: '两将协力 · 指挥军阵迎战守将' },
            { id: 'stratagem', name: '双将斗策', text: '暗选军策 · 料敌破阵' }
        ],
        name: '三国杀',
        edition: '赤壁 / 协力 / 身份局',
        en: 'WAR COUNCIL',
        accent: '#edb261',
        command: '行动',
        log: '战报',
        guide: [
            [
                '出牌顺序',
                '准备和判定后通常摸两张牌。选手牌或技能，再选合法目标。结束出牌后，通常要将手牌弃至不超过当前体力。'
            ],
            [
                '攻防与救援',
                '杀受攻击范围和次数限制。被杀时可以出闪，濒死时依次求桃，体力回到 1 点才算脱险。技能和装备可能改变这些限制。'
            ],
            ['隐藏身份', '主公公开，其他角色阵亡或终局后揭晓。你阵亡后仍能观战，最终按阵营结算。']
        ],
        description: '三十三将，双将斗策、身份局、双人协力与赤壁攻坚。',
        rules: '五人身份局，主公先手。主忠消灭反贼和内奸，反贼击败主公，内奸须独自存活。点将开局可选经典版（标准牌和 EX 牌共 108 张）或军争版（额外加入 52 张）。两版共用三十三将，主公技仅主公生效。轮到你响应时，在手牌栏选择牌和目标，或主动放弃。'
    },
    {
        id: 'werewolf',
        legend: 'patrol',
        family: 'speech',
        scene: '雾隐月城',
        report: '月城 · 我的身份',
        feature: 'eclipse',
        modes: [
            { id: 'village', name: '九人村庄', text: '预言家、女巫、猎人' },
            { id: 'dusk', name: '六人暮色', text: '双狼对决 · 预言家与女巫' },
            { id: 'moon', name: '十二人月城', text: '四狼四民四神 · 自选四神' },
            { id: 'eclipse', name: '蚀月迷局', text: '狼王、守墓人 · 连锁追凶' },
            { id: 'patrol', name: '双影夜巡', text: '巡夜人比对阵营 · 狼队伪证' }
        ],
        name: '狼人杀',
        edition: '6 / 9 / 12 人局',
        en: 'MOON TRIBUNAL',
        accent: '#c1a4ff',
        command: '发言与表决',
        log: '议事记录',
        guide: [
            [
                '夜间身份',
                '狼人共同选择一名非狼玩家袭击。预言家每夜可查验一名未查过的玩家。女巫各有一瓶解药和毒药，解药只能救当夜遇袭者。'
            ],
            [
                '白天发言',
                '点选议席可筛选行动。预言家能公开查验，狼人也能假报查杀。公开证词需要结合票型判断。'
            ],
            [
                '平票与出局',
                '首次平票时只有未入围者参与复投，猎人被毒以外的出局可选择开枪。出局后继续旁观，按所属阵营结算。'
            ]
        ],
        description: '巡夜人比对阵营，狼队伪造证词，另有守墓人与狼王局。',
        rules: '三狼、三民与预言家、女巫、猎人各一。夜间依次袭击、查验、用药，女巫不可自救，同夜只用一瓶药。白天选择发言立场，再投票放逐；平票复投，仍平则无人出局。猎人被毒不可开枪。好人逐尽狼人，狼人淘汰全部平民或神职即胜。'
    },
    {
        id: 'xiangqi',
        legend: 'crossing',
        family: 'pieces',
        scene: '楚河雄关',
        report: '楚河汉界 · 双方兵力',
        feature: 'covered',
        modes: [
            { id: 'standard', name: '标准对局', text: '红先黑后 · 全子对弈' },
            { id: 'odds', name: '让子对局', text: '移除指定子力 · 双向让子' },
            { id: 'challenge', name: '残局挑战', text: '从一步绝杀到二步连杀' },
            { id: 'covered', name: '暗子揭棋', text: '借位开局 · 明暗攻防' },
            { id: 'crossing', name: '双兵破阵', text: '双兵冲破第二道防线' }
        ],
        name: '象棋',
        edition: '揭棋 / 让子 / 残局',
        en: 'RIVER DUEL',
        accent: '#e9a176',
        command: '行棋',
        log: '棋谱',
        guide: [
            [
                '九宫与河界',
                '将帅在九宫内横竖一步，士斜走一步。象不能过河，田字中心被挡时不能走。兵卒过河后可以横走，始终不能后退。'
            ],
            [
                '车马炮',
                '车沿直线移动。马先直后斜，第一步被挡即蹩腿。炮平移时中间不能有子，吃子时必须隔一子。'
            ],
            ['应将', '被将军后必须立即解围。可移动将帅、吃掉威胁子或拦截攻势，盘面只标出合法着法。']
        ],
        description: '双兵破阵、暗子揭棋、让子对局和限步残局。',
        rules: '红方先行。点击己方棋子，再点亮起的落点。马走日、象走田，炮隔子吃子，将帅不得照面。将死或困毙对方获胜。本桌按引擎的三次重复与自然限着判和。'
    },
    {
        id: 'junqi',
        legend: 'raid',
        family: 'pieces',
        scene: '雾岚铁道',
        report: '前线 · 已知兵力',
        feature: 'front',
        modes: [
            { id: 'flip', name: '翻棋', text: '随机布阵 · 翻子定阵营' },
            { id: 'open', name: '明棋', text: '全盘可见 · 对阵攻防' },
            { id: 'dark', name: '暗棋', text: '敌军隐藏 · 试探军衔' },
            { id: 'four', name: '四国军棋', text: '十字战场 · 对家联盟' },
            { id: 'front', name: '枢纽争夺', text: '四国同盟 · 控制中央铁路' },
            { id: 'raid', name: '深入敌后', text: '打通三座敌方行营' }
        ],
        name: '军棋',
        edition: '翻棋 / 布阵 / 四国',
        en: 'FIELD SIGNAL',
        accent: '#a9d789',
        command: '调度',
        log: '战地电报',
        guide: [
            [
                '军阶从高到低',
                '司令、军长、师长、旅长、团长、营长、连长、排长、工兵。军旗和地雷不能移动，暗棋必须先翻开。'
            ],
            [
                '军旗保护',
                '每方三枚地雷。工兵排雷后存活，炸弹与地雷同归于尽。对方的雷全部消失后才能夺旗。'
            ],
            [
                '行军路线',
                '公路走相邻兵站，斜线需连到行营。铁路可以连续走过空站，不能穿过其他棋子。行营内的棋子可以主动出击。'
            ]
        ],
        description: '潜入敌营送信，四国争夺铁路枢纽，也可明暗布阵与翻棋。',
        rules: '首翻决定你的阵营。每手翻一枚暗棋，或移动一枚己方明棋。大吃小，同级同归，炸弹兑子，工兵排雷。铁路直行，工兵可转弯，行营中的棋受保护。此翻棋局的大本营按普通兵站处理，排净敌雷后可夺旗。无棋可走判负，连续 80 手无翻棋或交锋判和。'
    },
    {
        id: 'chess',
        legend: 'summit',
        family: 'pieces',
        scene: '极光王城',
        report: '王城 · 在场棋子',
        feature: 'checks',
        modes: [
            { id: 'standard', name: '标准对局', text: '白先黑后 · 自由用时' },
            { id: 'timed', name: '限时对局', text: '双钟倒计时 · 可选加秒' },
            { id: 'challenge', name: '残局练习', text: '升变、闪击与两步将死' },
            { id: 'checks', name: '三次将军', text: '累计将军三次，或直接将死' },
            { id: 'summit', name: '王丘争夺', text: '王进中心四格即胜' }
        ],
        name: '国际象棋',
        edition: '三将 / 限时 / 残局',
        en: 'GRAND HALL',
        accent: '#e3c597',
        command: '行棋选择',
        log: '对局记谱',
        guide: [
            [
                '走子',
                '车走直线，象走斜线，后兼有两种走法。马走日字且可以越子。王走相邻一格，不能进入对方控制的格子。'
            ],
            [
                '兵与升变',
                '兵向前走，初始位置可走两格，斜前一格吃子。敌兵刚走两格经过己兵攻击格时，下一手可吃过路兵。兵到底线可升为后、车、象或马。'
            ],
            [
                '王车易位',
                '王与对应的车都未移动过，中间没有其他棋子。王所在格、经过格和目标格均不能受攻击。选择王并横走两格即可易位。'
            ]
        ],
        description: '抢占王丘，三次将军争胜，体验双钟限时与残局绝杀。',
        rules: '白方先行。选择棋子和目标格，升变时可选四种棋子。支持王车易位、吃过路兵、将死、逼和及子力不足。本桌自动按三次重复和五十回合规则判和。'
    },
    {
        id: 'gomoku',
        legend: 'six',
        family: 'stones',
        scene: '樱桥春色',
        report: '连珠 · 盘面子数',
        feature: 'pairsCapture',
        modes: [
            { id: 'free', name: '自由五子', text: '双方连五或长连即胜' },
            { id: 'renju', name: '黑方禁手', text: '长连、四四、三三' },
            { id: 'swap', name: '交换开局', text: '三手定式 · 交换黑白' },
            { id: 'challenge', name: '残局挑战', text: '寻找制胜点 · 限步破局' },
            { id: 'pairsCapture', name: '夹珠夺五', text: '夹吃对方两子 · 连五或吃满五对' },
            { id: 'six', name: '双落连六', text: '黑先一子 · 此后每手两子' }
        ],
        name: '五子棋',
        edition: '夹珠 / 禁手 / 交换',
        en: 'BLOSSOM FIVE',
        accent: '#d08083',
        command: '落点',
        log: '落子轨迹',
        guide: [
            [
                '认读棋谱',
                '列从 A 到 O，行从下往上数。中心为 H8。点击交点即可落子，已落棋子不能移动。'
            ],
            [
                '活三与活四',
                '连续三子且两端为空，可尝试扩为活四。若四子两端都能落子，对手一手通常只能封住一端。'
            ],
            [
                '先攻与防守',
                '先找能直接成五的位置，再检查对方的成五点。冲四只留一端可成五，必须及时应对。'
            ]
        ],
        description: '双落连六、夹珠夺五，也可选黑方禁手或三手交换。',
        rules: '十五路自由规则。黑先白后，点击空交点落子，横、竖或斜向率先连成至少五子即胜。无禁手，满盘仍无连五为和。'
    },
    {
        id: 'go',
        legend: 'liberty',
        family: 'stones',
        scene: '松风听瀑',
        report: '黑白 · 盘面子数',
        feature: 'race',
        modes: [
            { id: 'standard', name: '分先对局', text: '九路、十三路、十九路' },
            { id: 'odds', name: '让子棋', text: '星位布子 · 白先行' },
            { id: 'challenge', name: '死活题', text: '局部攻防 · 做眼与提子' },
            { id: 'race', name: '吃子竞速', text: '抢先提到目标子数' },
            { id: 'liberty', name: '禁提争气', text: '不可提子 · 无路可走即负' }
        ],
        name: '围棋',
        edition: '9 / 13 / 19 路',
        en: 'STONE GARDEN',
        accent: '#c0d8ac',
        command: '棋笥',
        log: '手顺',
        guide: [
            [
                '气与提子',
                '横竖相连的同色棋子算一块，旁边的空交点是气。填完对方棋块的最后一口气即可提子，斜角不算相连。'
            ],
            ['劫争', '落子后不能重现本局出现过的棋盘。遇到打劫时，先在别处行棋，等待盘面变化。'],
            [
                '终局判定',
                '双方连续停着后点击棋块标记死子，再点一次撤销。数子时每颗活子和每个己方围住的空点各计一点，白方加 7.5 点，点差除以二为胜负子数。'
            ]
        ],
        description: '禁提争气、星位让子、围地数子、吃子竞速与局部死活。',
        rules: '中国数子，白贴 3¾ 子。无气提子，禁止自杀与全局同形。双方停着后，由你确认整块死棋再数子，或恢复行棋解决争议。活子与围空计面积，共有空不归双方。'
    }
];

export const gameRegistry = Object.fromEntries(
    games.map((game) => [
        game.id,
        {
            ...game,
            social: ['cards', 'speech'].includes(game.family),
            path: '/games/' + game.id,
            routeName: 'arcade-' + game.id
        }
    ])
);

export const matchModes = Object.fromEntries(games.map(({ id, modes }) => [id, modes]));
