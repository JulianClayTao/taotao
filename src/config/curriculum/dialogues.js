// 每个场景都从一个自由选择开始，之后根据角色的回应判断怎样接话。
export const dialogues = [
    [
        {
            title: '水果小摊',
            icon: '🍎',
            prompt: 'Which fruit do you like?',
            meaning: '你喜欢哪种水果？',
            paths: [
                {
                    icon: '🍎',
                    line: 'An apple, please.',
                    meaning: '请给我一个苹果。',
                    reply: 'One apple for you!',
                    translation: '给你一个苹果！',
                    answer: 'Thank you!',
                    answerMeaning: '谢谢你！',
                    other: 'Good night!',
                    hint: '收下水果后，先向摊主道谢。',
                    ending: '你向摊主道了谢，苹果装进了小篮子。'
                },
                {
                    icon: '🍌',
                    line: 'A banana, please.',
                    meaning: '请给我一根香蕉。',
                    reply: 'Is this yellow banana for you?',
                    translation: '这根黄香蕉是给你的吗？',
                    answer: 'Yes, it is.',
                    answerMeaning: '是的。',
                    other: 'I am six.',
                    hint: '对方在确认香蕉是谁的，没有问年龄。',
                    ending: '你认领了香蕉，把它带去野餐。'
                }
            ]
        },
        {
            title: '小动物来了',
            icon: '🌳',
            prompt: 'Who is in the garden?',
            meaning: '花园里有谁？',
            paths: [
                {
                    icon: '🐈',
                    line: 'A cat!',
                    meaning: '一只猫！',
                    reply: 'What does a cat say?',
                    translation: '小猫怎么叫？',
                    answer: 'Meow!',
                    answerMeaning: '喵！',
                    other: 'Woof!',
                    hint: '竖起小耳朵，想想小猫的叫声。',
                    ending: '小猫听见熟悉的声音，跑来蹭蹭你。'
                },
                {
                    icon: '🐇',
                    line: 'A rabbit!',
                    meaning: '一只兔子！',
                    reply: 'Can you hop like a rabbit?',
                    translation: '你能像兔子一样跳吗？',
                    answer: 'Yes, I can!',
                    answerMeaning: '我会！',
                    other: 'It is red.',
                    hint: '试着跳两下，回答自己会不会。',
                    ending: '小兔和你一块蹦到花园门口。'
                }
            ]
        },
        {
            title: '彩色气球',
            icon: '🎈',
            prompt: 'Which balloon do you want?',
            meaning: '你想要哪个气球？',
            paths: [
                {
                    icon: '🔴',
                    line: 'Red, please.',
                    meaning: '请给我红色的。',
                    reply: 'One or two?',
                    translation: '要一个还是两个？',
                    answer: 'Two, please.',
                    answerMeaning: '请给我两个。',
                    other: "It's a duck.",
                    hint: '竖起两根手指，用数字回答。',
                    ending: '你拿到了两个红气球！'
                },
                {
                    icon: '🔵',
                    line: 'Blue, please.',
                    meaning: '请给我蓝色的。',
                    reply: 'Is this blue?',
                    translation: '这是蓝色的吗？',
                    answer: 'Yes, blue!',
                    answerMeaning: '是的，蓝色！',
                    other: "I'm happy.",
                    hint: '先确认颜色。',
                    ending: '你们一起找到了蓝气球。'
                }
            ]
        }
    ],
    [
        {
            title: '文具袋',
            icon: '🎒',
            prompt: 'What do you need?',
            meaning: '你需要什么？',
            paths: [
                {
                    icon: '✏️',
                    line: 'A pencil, please.',
                    meaning: '请给我一支铅笔。',
                    reply: 'What will you draw?',
                    translation: '你要画什么？',
                    answer: 'A little star.',
                    answerMeaning: '一颗小星星。',
                    other: 'In my bag.',
                    hint: '想想要画的东西。what 问画什么。',
                    ending: '纸上多了一颗小星星。'
                },
                {
                    icon: '📕',
                    line: 'A book, please.',
                    meaning: '请给我一本书。',
                    reply: 'Where will you put it?',
                    translation: '你要把书放在哪里？',
                    answer: 'In my bag.',
                    answerMeaning: '放在书包里。',
                    other: 'It is new.',
                    hint: 'where 在问地点。',
                    ending: '新书找到了自己的位置。'
                }
            ]
        },
        {
            title: '早餐桌',
            icon: '🥣',
            prompt: 'What would you like for breakfast?',
            meaning: '早饭想吃什么？',
            paths: [
                {
                    icon: '🥛',
                    line: 'Milk, please.',
                    meaning: '请给我牛奶。',
                    reply: 'How many cups?',
                    translation: '要几杯？',
                    answer: 'One cup, please.',
                    answerMeaning: '一杯，谢谢。',
                    other: 'It is white.',
                    hint: 'how many 问数量。',
                    ending: '你接到了一杯牛奶。'
                },
                {
                    icon: '🍞',
                    line: 'Some bread, please.',
                    meaning: '请给我一些面包。',
                    reply: 'Would you like an egg, too?',
                    translation: '还要鸡蛋吗？',
                    answer: 'Yes, please.',
                    answerMeaning: '好的，谢谢。',
                    other: 'It is big.',
                    hint: '先回应对方的邀请。',
                    ending: '面包旁多了一个鸡蛋。'
                }
            ]
        },
        {
            title: '我会做什么',
            icon: '⚽',
            prompt: 'What can you do?',
            meaning: '你会做什么？',
            paths: [
                {
                    icon: '🐸',
                    line: 'I can jump.',
                    meaning: '我会跳。',
                    reply: 'Can you jump twice?',
                    translation: '能跳两次吗？',
                    answer: 'Yes. One, two!',
                    answerMeaning: '能。一、二！',
                    other: "It's a book.",
                    hint: '听到 twice，数两下。',
                    ending: '你用两根手指在桌面跳了两下。'
                },
                {
                    icon: '🎤',
                    line: 'I can sing.',
                    meaning: '我会唱歌。',
                    reply: 'Can we sing together?',
                    translation: '我们能一起唱吗？',
                    answer: "Yes, let's sing!",
                    answerMeaning: '好，我们唱吧！',
                    other: 'It is green.',
                    hint: '对方在邀请你一起唱歌。',
                    ending: '你们一起唱起喜欢的歌。'
                }
            ]
        }
    ],
    [
        {
            title: '天气播报员',
            icon: '🌦️',
            prompt: 'What is the weather like today?',
            meaning: '今天的天气怎么样？',
            paths: [
                {
                    icon: '🌧️',
                    line: 'It is rainy.',
                    meaning: '下雨了。',
                    reply: 'What can keep us dry?',
                    translation: '什么能帮我们挡雨？',
                    answer: 'An umbrella.',
                    answerMeaning: '一把伞。',
                    other: 'A pencil.',
                    hint: '下雨时想想要撑开什么。',
                    ending: '伞面上响起了滴滴答答的雨声。'
                },
                {
                    icon: '☀️',
                    line: 'It is sunny.',
                    meaning: '天晴了。',
                    reply: 'What can shade your face?',
                    translation: '什么能为脸遮阳？',
                    answer: 'A big hat.',
                    answerMeaning: '一顶大帽子。',
                    other: 'My socks.',
                    hint: '看看哪一件可以戴在头上。',
                    ending: '你戴上宽檐帽，在树荫下散步。'
                }
            ]
        },
        {
            title: '玩具藏在哪',
            icon: '🧸',
            prompt: 'Where shall we look first?',
            meaning: '先去哪儿找呢？',
            paths: [
                {
                    icon: '📦',
                    line: 'In the box.',
                    meaning: '在盒子里。',
                    reply: 'Is the bear inside?',
                    translation: '小熊在里面吗？',
                    answer: 'Yes, it is!',
                    answerMeaning: '在里面！',
                    other: 'Two bears.',
                    hint: 'is 开头在问是不是。',
                    ending: '一打开盒盖，小熊就露出了脑袋。'
                },
                {
                    icon: '🛏️',
                    line: 'Under the bed.',
                    meaning: '在床底下。',
                    reply: 'What is under the bed?',
                    translation: '床下有什么？',
                    answer: 'A red ball.',
                    answerMeaning: '一个红球。',
                    other: 'It is sunny.',
                    hint: '在找玩具，想想床底下可能藏了什么。',
                    ending: '你把红球滚给了朋友。'
                }
            ]
        },
        {
            title: '公园寻宝',
            icon: '🗺️',
            prompt: 'What can you see in the park?',
            meaning: '在公园里你看见了什么？',
            paths: [
                {
                    icon: '🪁',
                    line: 'I see a kite.',
                    meaning: '我看见一只风筝。',
                    reply: 'Where is the kite?',
                    translation: '风筝在哪儿？',
                    answer: "It's in the sky.",
                    answerMeaning: '它在天上。',
                    other: 'I like milk.',
                    hint: '听到 where，要说出位置。',
                    ending: '你指着天空，让朋友也看到了风筝。'
                },
                {
                    icon: '🌼',
                    line: 'I see flowers.',
                    meaning: '我看见一些花。',
                    reply: 'How many flowers can you see?',
                    translation: '你能看见几朵花？',
                    answer: 'I can see five.',
                    answerMeaning: '我能看见五朵。',
                    other: 'They are pretty.',
                    hint: '听到 how many，数一数。',
                    ending: '你们数出了五朵小花。'
                }
            ]
        }
    ],
    [
        {
            title: '午餐点单',
            icon: '🍽️',
            prompt: 'What would you like for lunch?',
            meaning: '午饭你想吃什么？',
            paths: [
                {
                    icon: '🍜',
                    line: 'May I have some noodles?',
                    meaning: '可以给我一些面条吗？',
                    reply: 'Would you like a fork or chopsticks?',
                    translation: '想要叉子还是筷子？',
                    answer: 'Chopsticks, please.',
                    answerMeaning: '请给我筷子。',
                    other: 'It is lunchtime.',
                    hint: 'or 连接了两种餐具，请选一种。',
                    ending: '你拿到筷子，准备开动。'
                },
                {
                    icon: '🥪',
                    line: 'A sandwich, please.',
                    meaning: '请给我一份三明治。',
                    reply: 'What would you like to drink?',
                    translation: '你想喝什么？',
                    answer: 'Water, please.',
                    answerMeaning: '请给我水。',
                    other: 'A blue plate.',
                    hint: '找一种可以喝的东西。',
                    ending: '你拿到了三明治和一杯水。'
                }
            ]
        },
        {
            title: '借物对话',
            icon: '📝',
            prompt: 'What did you forget today?',
            meaning: '今天你忘带什么了？',
            paths: [
                {
                    icon: '📏',
                    line: 'I forgot my ruler.',
                    meaning: '我忘带尺子了。',
                    reply: 'You can use mine.',
                    translation: '你可以用我的。',
                    answer: 'Thanks. I will give it back.',
                    answerMeaning: '谢谢，我会还给你。',
                    other: 'It is Tuesday.',
                    hint: '回应帮助，可以道谢并说明会归还。',
                    ending: '你画好直线，把尺子还给同桌。'
                },
                {
                    icon: '🖍️',
                    line: 'I forgot my crayons.',
                    meaning: '我忘带蜡笔了。',
                    reply: 'Which color do you need?',
                    translation: '你需要哪种颜色？',
                    answer: 'Blue, please.',
                    answerMeaning: '蓝色，谢谢。',
                    other: 'I am nine.',
                    hint: 'which color 请你从颜色中选一个。',
                    ending: '你借到了蓝色蜡笔，给天空涂了色。'
                }
            ]
        },
        {
            title: '认识新朋友',
            icon: '👋',
            prompt: "Hello! I'm Sam. What's your name?",
            meaning: '你好！我是萨姆。你叫什么名字？',
            paths: [
                {
                    icon: '🎨',
                    line: "I'm May.",
                    meaning: '我是梅。',
                    reply: 'Nice to meet you, May!',
                    translation: '很高兴认识你，梅！',
                    answer: 'Nice to meet you, too!',
                    answerMeaning: '我也很高兴认识你！',
                    other: "It's Friday.",
                    hint: '回应对方的问候，句尾可以加 too。',
                    ending: '你们微笑着打了招呼。'
                },
                {
                    icon: '🏀',
                    line: 'My name is Leo.',
                    meaning: '我叫利奥。',
                    reply: 'Do you want to play basketball?',
                    translation: '你想打篮球吗？',
                    answer: "Sure! Let's play.",
                    answerMeaning: '好啊！一起玩吧。',
                    other: "I'm nine years old.",
                    hint: '他在邀请你玩球，没有问年龄。',
                    ending: '你们约好一起去球场。'
                }
            ]
        }
    ],
    [
        {
            title: '小镇问路',
            icon: '🗺️',
            prompt: 'Where are you going?',
            meaning: '你要去哪儿？',
            paths: [
                {
                    icon: '📚',
                    line: 'To the library.',
                    meaning: '去图书馆。',
                    reply: 'Turn left at the bank.',
                    translation: '到银行左转。',
                    answer: 'Left at the bank. Got it!',
                    answerMeaning: '银行左转，记住了！',
                    other: 'Right at the bank. Got it!',
                    hint: 'left 和 right 的方向相反，听清楚再复述。',
                    ending: '你在银行左转，看见了图书馆。'
                },
                {
                    icon: '🌳',
                    line: 'To the park.',
                    meaning: '去公园。',
                    reply: 'Go straight past the bakery.',
                    translation: '一直向前走，经过面包店。',
                    answer: 'I will walk past the bakery.',
                    answerMeaning: '我会走过面包店。',
                    other: 'I will stop at the bakery.',
                    hint: 'past 表示经过，还要向前走。',
                    ending: '经过面包店后，你找到了公园入口。'
                }
            ]
        },
        {
            title: '周末购物',
            icon: '🛍️',
            prompt: 'How can I help you?',
            meaning: '你想买点什么？',
            paths: [
                {
                    icon: '🧢',
                    line: 'I need a new cap.',
                    meaning: '我需要一顶新帽子。',
                    reply: 'This cap is too big.',
                    translation: '这顶帽子太大了。',
                    answer: 'May I try a smaller one?',
                    answerMeaning: '可以试试小一点的吗？',
                    other: 'May I try a bigger one?',
                    hint: '这顶太大了，应该换什么尺寸？',
                    ending: '小一号的帽子戴起来正合适。'
                },
                {
                    icon: '📒',
                    line: 'I need two notebooks.',
                    meaning: '我需要两个笔记本。',
                    reply: 'Each notebook is three yuan.',
                    translation: '每个笔记本三元。',
                    answer: 'Here is six yuan.',
                    answerMeaning: '给你六元。',
                    other: 'Here is three yuan.',
                    hint: 'each 指每一个，别忘了你要买两个。',
                    ending: '你正好付了两个笔记本的钱。'
                }
            ]
        },
        {
            title: '失物招领',
            icon: '🎒',
            prompt: 'What did you lose?',
            meaning: '你丢了什么？',
            paths: [
                {
                    icon: '🧢',
                    line: 'I lost my cap.',
                    meaning: '我丢了帽子。',
                    reply: 'What color is it?',
                    translation: '它是什么颜色的？',
                    answer: "It's dark blue.",
                    answerMeaning: '它是深蓝色的。',
                    other: "It's on Monday.",
                    hint: '从颜色入手描述你的帽子。',
                    ending: '你认出了那顶深蓝色的帽子。'
                },
                {
                    icon: '✏️',
                    line: 'I lost my pencil case.',
                    meaning: '我丢了笔袋。',
                    reply: "What's inside it?",
                    translation: '里面有什么？',
                    answer: 'Two pencils and a ruler.',
                    answerMeaning: '两支铅笔和一把尺子。',
                    other: "It's my favorite.",
                    hint: 'inside 问的是里面装了什么。',
                    ending: '物品和描述相符，你找回了笔袋。'
                }
            ]
        }
    ],
    [
        {
            title: '校园俱乐部',
            icon: '🏫',
            prompt: 'Which club would you like to join?',
            meaning: '你想加入哪个社团？',
            paths: [
                {
                    icon: '🎵',
                    line: 'I would like to join the music club.',
                    meaning: '我想加入音乐社。',
                    reply: 'Why do you like music?',
                    translation: '你为什么喜欢音乐？',
                    answer: 'Because singing makes me happy.',
                    answerMeaning: '因为唱歌让我开心。',
                    other: 'We meet on Tuesday.',
                    hint: 'why 在问原因，试试用 because 回答。',
                    ending: '你分享了理由，大家邀请你领唱。'
                },
                {
                    icon: '🎨',
                    line: 'I want to join the art club.',
                    meaning: '我想加入美术社。',
                    reply: 'We meet on Friday. Are you free then?',
                    translation: '我们周五见面，那时你有空吗？',
                    answer: 'Yes, Friday works for me.',
                    answerMeaning: '有空，周五我可以。',
                    other: 'I like green and blue.',
                    hint: 'then 指周五，先核对日程。',
                    ending: '你和朋友约好周五一起画画。'
                }
            ]
        },
        {
            title: '图书馆公约',
            icon: '📖',
            prompt: 'What would you like to do here?',
            meaning: '在图书馆想做什么？',
            paths: [
                {
                    icon: '📘',
                    line: 'I want to borrow this book.',
                    meaning: '我想借这本书。',
                    reply: 'Please return it by Friday.',
                    translation: '请最迟在周五归还。',
                    answer: 'I can bring it back on Thursday.',
                    answerMeaning: '我可以周四归还。',
                    other: 'I will return it next month.',
                    hint: 'by Friday 表示不能晚于周五。',
                    ending: '你在日历上记下了周四还书。'
                },
                {
                    icon: '💬',
                    line: 'Can we talk about this story?',
                    meaning: '我们能讨论这个故事吗？',
                    reply: 'Please keep the reading room quiet.',
                    translation: '阅览室请保持安静。',
                    answer: 'Let us use the discussion room.',
                    answerMeaning: '我们去讨论室吧。',
                    other: 'Let us shout our ideas here.',
                    hint: '想一想怎样兼顾讨论和安静阅读。',
                    ending: '你们找到了讨论室，读者也能安静看书。'
                }
            ]
        },
        {
            title: '节日邀请',
            icon: '🎉',
            prompt: 'What are you planning for the festival?',
            meaning: '节日里你打算做什么？',
            paths: [
                {
                    icon: '🎭',
                    line: "We're putting on a play.",
                    meaning: '我们打算演一出戏。',
                    reply: 'When does it start?',
                    translation: '什么时候开始？',
                    answer: 'At three on Sunday.',
                    answerMeaning: '周日下午三点。',
                    other: 'In the school hall.',
                    hint: '听清 when，给出时间。',
                    ending: '朋友把演出时间写进了日历。'
                },
                {
                    icon: '🏮',
                    line: "We're making lanterns.",
                    meaning: '我们打算做灯笼。',
                    reply: 'What should I bring?',
                    translation: '我应该带什么？',
                    answer: 'Please bring some paper.',
                    answerMeaning: '请带一些纸。',
                    other: "It's next week.",
                    hint: 'bring 在问要带的材料。',
                    ending: '朋友带来了彩纸，和你一起做灯笼。'
                }
            ]
        }
    ],
    [
        {
            title: '地球小卫士',
            icon: '🌍',
            prompt: 'What can we improve at school?',
            meaning: '我们能改善校园里的什么问题？',
            paths: [
                {
                    icon: '🚰',
                    line: 'We could save water.',
                    meaning: '我们可以节约用水。',
                    reply: 'How will we know if our plan works?',
                    translation: '怎样判断计划是否有效？',
                    answer: 'Compare water use before and after.',
                    answerMeaning: '比较行动前后的用水量。',
                    other: 'Count the posters on the wall.',
                    hint: '海报数量能直接反映用水变化吗？',
                    ending: '小组决定记录相同时段、相近人数下的用水量。'
                },
                {
                    icon: '🌱',
                    line: 'We could grow more plants.',
                    meaning: '我们可以种更多植物。',
                    reply: 'Who will care for them during the holidays?',
                    translation: '假期里谁来照顾它们？',
                    answer: 'Our team can take turns.',
                    answerMeaning: '我们小组可以轮流照顾。',
                    other: 'The garden is near the gate.',
                    hint: 'who 在问由谁负责。',
                    ending: '你们安排了轮班表，让植物在假期也有人照料。'
                }
            ]
        },
        {
            title: '好奇实验室',
            icon: '🔍',
            prompt: 'What would you like to investigate?',
            meaning: '你想探究什么？',
            paths: [
                {
                    icon: '🫘',
                    line: 'Does water affect seed germination?',
                    meaning: '水会影响种子萌发吗？',
                    reply: 'What should be different between the groups?',
                    translation: '两组之间应该改变什么？',
                    answer: 'Only the amount of water.',
                    answerMeaning: '只改变水量。',
                    other: 'Both light and water.',
                    hint: '一次只改变一个条件，方便判断原因。',
                    ending: '你设计了只改变水量的对照实验。'
                },
                {
                    icon: '🌉',
                    line: 'Which paper bridge holds more weight?',
                    meaning: '哪种纸桥承重更大？',
                    reply: 'Our results were different. What should we do?',
                    translation: '两次结果不同，接下来怎么办？',
                    answer: 'Repeat the test and record every result.',
                    answerMeaning: '重复测试，记录所有结果。',
                    other: 'Keep only the best result.',
                    hint: '只保留最好的一次会丢失什么信息？',
                    ending: '你们保留了每次记录，准备比较结果的差异。'
                }
            ]
        },
        {
            title: '天气与决策',
            icon: '⛅',
            prompt: 'What if it rains during our picnic?',
            meaning: '野餐时下雨怎么办？',
            paths: [
                {
                    icon: '🏠',
                    line: 'We could move indoors.',
                    meaning: '我们可以转到室内。',
                    reply: 'Why would that help?',
                    translation: '这样做有什么好处？',
                    answer: 'We could stay dry and still eat together.',
                    answerMeaning: '我们能避雨，还能一起吃东西。',
                    other: "It's a large building.",
                    hint: '解释方案为什么能解决问题。',
                    ending: '大家同意先准备一处室内场地。'
                },
                {
                    icon: '📅',
                    line: 'We could choose another day.',
                    meaning: '我们可以改天去。',
                    reply: 'How will everyone know about the change?',
                    translation: '怎样让大家知道时间改了？',
                    answer: "I'll tell the group before we leave.",
                    answerMeaning: '我会在出发前通知大家。',
                    other: 'I like sunny weather.',
                    hint: '对方想知道你怎么通知其他人。',
                    ending: '大家都收到了改期的消息。'
                }
            ]
        }
    ]
];
