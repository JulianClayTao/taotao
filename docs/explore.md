# 探索课程的教学与维护

从学习馆的「探索课程」书架进入，也可搜索馆名、恐龙、人体、海洋、地标、月相或滑轮。新学员第一次进入时，启蒙和一年级从启蒙开始，二至四年级从进阶开始，五至六年级从挑战开始。难度可随时切换，已有记录优先恢复上次的玩法和关卡。

| 场馆 | 玩法和关数 | 可以和孩子一起试的事 |
| --- | --- | --- |
| 恐龙考古馆 `/learn/fossil` | 化石挖掘、骨架拼装、时光侦探各 30 关 | 刷走岩块，看头骨和尾巴猜名字。用三角龙和剑龙比较头角与背板，拼好后切换骨架与复原图。 |
| 人体探秘馆 `/learn/body` | 器官寻踪、体内旅行、身体实验各 30 关 | 在模型上找到心脏，排出一颗红细胞的路线。点模型让心脏泵送，调整次数，观察总量怎样变化。 |
| 深海探险馆 `/learn/ocean` | 潜艇下潜、探照寻踪、守护海湾各 30 关 | 从阳光带下潜，观察海水颜色和光照变化。拖动光束寻找标本，清理海湾后点动物继续观察。 |
| 世界探索馆 `/learn/world` | 地标寻宝 18、动物回家 18、环球航线 18 | 找到长城后转动地球，猜一猜和悉尼之间隔着哪条虚线。再试试给四个地方按纬度排序。 |
| 宇宙探索馆 `/learn/space` | 行星探访 24、月相观测 18、公转赛跑 18 | 先猜一个地球年里水星能跑几圈，再把时间拨到 365 天读数。观察满月前后哪一边先变暗。 |
| 小小工程师 `/learn/engineer` | 搭桥试车 18、滑轮吊车 18、斜坡搬运 18 | 给同一座桥换梁试车。尝试把 8 牛的箱子升高 1 米，比较一段和两段承重绳需要的拉力和拉绳距离。 |

每关有提示、重置、验收反馈和星章。支持系统语音的设备可以读题。随机挑战优先选择当前玩法和难度中没做过的题。「下一关」会接着找未完成的关卡。记录随浏览器保存在本机，清除网站数据会清空记录。

## 探险家护照与收藏图鉴

在书架的「探索课程」旁或任一馆的指南针按钮打开护照。每馆首次得星、星章达到一半和全部集齐，分别点亮「初访」「深入」「全通」。六馆共 438 关，合计 138 张收藏卡。通关后点「看收藏」可直达本关卡片。图鉴支持按场馆与发现状态筛选，从未发现的卡片可以直接进入对应任务。

星章沿用已有课程记录。卡片根据已完成任务推导，同一馆同名卡片只收集一次。个人展柜在本机保存最多六张卡的顺序，可以移到首位或移出，不会扣除星章。存储受限时，护照能显示当前课堂的临时进度。

## 科学模型的范围

- 恐龙展品参考 [伦敦自然历史博物馆恐龙名录](https://www.nhm.ac.uk/discover/dino-directory.html) 和 [美国自然历史博物馆的恐龙资料](https://www.amnh.org/dinosaurs/dinosaur-facts)。时代和地点选取典型化石记录。拼图简化了骨骼与比例，复原体色为想象。
- 人体课程参考 [心脏与血流](https://www.nhlbi.nih.gov/health/heart/blood-flow)、[呼吸系统](https://www.nhlbi.nih.gov/health/lungs/respiratory-system) 与 [消化系统](https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works)。模型正对观察者，路线只选关键站点。实验数值用于观察数量变化和练习计算，不能用于判断健康状况。
- 海洋环境参考 [NOAA 海洋光照](https://oceanservice.noaa.gov/facts/light_travel.html)、[蒙特雷湾水族馆深海生物](https://www.montereybayaquarium.org/animals/habitats/deep-sea) 和 [MBARI 吸血乌贼资料](https://www.mbari.org/animal/vampire-squid/)。水层边界为近似值，深度是模拟观察点，不能据此推断物种分布范围。探照场景并列展示不同海区的标本。

- 世界馆使用 [Natural Earth 1:110m 陆地轮廓](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) 制作本地贴图，数据按其[公共领域说明](https://www.naturalearthdata.com/about/terms-of-use/)使用。地图省略国界和部分小岛。地标取近似观察点，每种动物只示例一处家园，航线用球面弧线示意。
- 行星数据参考 [NASA 行星参数表](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)。大小与间距为示意。公转按平均周期匀速计算，假设四颗内行星从同一方向出发，以整天作答，允许相差一天。月相参考 [NASA 月相图解](https://science.nasa.gov/moon/moon-phases/)，按约 29.5 天分成八个观察位置，以北半球常见朝向显示，不能据此预测某日天象。
- 滑轮和斜面采用理想模型，忽略摩擦及绳、轮的重量。可参考 [TeachEngineering 简单机械](https://www.teachengineering.org/popular-topics/simple-machines)。桥梁的承重分和星币是课堂游戏规则，仅用于比较跨度、载荷和成本。

## 维护和验证

场馆按路由加载。地球仪和分层人体复用 SceneManager，静止时不持续绘制。缺少 WebGL 2 时可用平面示意图和名称按钮完成任务。图鉴单独按需加载，一页六张卡，使用静态图形。切换任务会停止当前演示。

题库位于 `src/config/explore/`。存档键包含玩法、难度和关卡标题，新增关卡时注意保留旧键。改动后运行 `node --test tests/explore.test.js tests/expeditions.test.js` 检查题库、进度恢复和可解性，再运行 `npm run check:rules` 与 `npm run build`。
