# 启蒙绘本插画

课程插画由内置 imagegen 生成，以 WebP 格式随应用本地加载。标题、注音、诗文和操作控件由页面单独渲染。

## 学习馆的黏土玩具

[`src/assets/learning/gardenToys.webp`](../src/assets/learning/gardenToys.webp) 是四列三行的透明图集。前三排按课程目录顺序取图，最后两格用于读书小兔和校舍。由 `LessonToy.vue` 限制每个图案的可见范围，标题和说明用网页文字排版。大厅的蓝鸟单独由 Three.js 建模，[`public/exhibits/bird.webp`](../public/exhibits/bird.webp) 是拼好翅膀后的模型渲染。

生成提示词

```text
A single production-ready transparent game sprite atlas, landscape 4:3, arranged as exactly 4 columns by 3 rows, twelve equally sized circular-footprint empty-background cells in a strict invisible grid. The center of every isolated object is exactly at its cell center. Each sprite occupies about 78% of the square cell, entirely visible with clear gutters. NO drawn grid, no shared scenery, no backplates, no stickers, no text, no lettering, no watermarks. Gorgeous, joyful children's learning world. All twelve are high-end soft 3D stop-motion clay and painted wood toys, warm bounce lighting from upper left, slight top-down three-quarter view, pillowy rounded edges, rich colors, tiny tactile details, soft ambient occlusion, adorable faces, extremely readable silhouettes when small. No pixel art. Each toy is a separate little sculptural scene. Row 1 left to right: (1) an open golden treasure chest with shining gold star and jewel on tiny grassy tuft, (2) a charming cream rabbit in teal overalls behind two chunky colorful programming blocks marked with white direction arrows, (3) three chunky interlocking playful orange blue and yellow jigsaw puzzle pieces, (4) tiny blue and cream rocket on puffy exhaust beside a peach ringed planet. Row 2 left to right: (1) a little orange kitten peeking out of a red open storybook, (2) Chinese poetry scene with traditional red Chinese pavilion, pale green mountains and pink blossom tree, (3) a colorful wooden abacus with red teal and yellow beads, (4) a honey-colored artist palette with bright blobs of paint and two paintbrushes. Row 3 left to right: (1) a bright red rounded mailbox with a white envelope and tiny mint computer keyboard in front, (2) a smiling sunflower sprouting on a grassy patch and a bright blue butterfly, (3) large happy white bunny with long ears and peach cheeks reading a teal picture book, (4) a small adorable golden yellow schoolhouse with red roof and a bell. Preserve the exact order. Genuine transparent RGBA background.
```

## 成长实验室学科入口

[`src/assets/learning/subjectToys.webp`](../src/assets/learning/subjectToys.webp) 是内置 imagegen 生成的透明图集，压缩后为 896 × 448 像素。上排依次是英语、语文、数学、科学，下排依次是实践、音乐、绘画、兴趣社。[`YearShelf.vue`](../src/components/learning/curriculum/YearShelf.vue) 根据学科 ID 定位插画，切换年级时单独更新目标文字。

生成提示词

```text
Use case: illustration-story. Asset for an actual children's learning app. Create ONE professional transparent SPRITE ATLAS, very wide landscape aspect ratio 2:1, with EXACTLY EIGHT separate easy-to-read toy miniatures in 4 columns and 2 rows, all on transparent alpha. Imagine a perfectly regular, invisible grid of 8 square cells. Center every object within its own cell. The centers are at 12.5%,37.5%,62.5%,87.5% of the canvas width and at 25% and 75% canvas height. Each object fills about 79% of its cell. Plenty of empty clear gaps. All eight should be equally prominent, cohesive, tactile 3D stop-motion animation props of matte colored clay with sweet rounded edges, very soft ambient occlusion, tiny crafted details, plump silhouettes. A premium, sunny child's picture book, warm side light from upper left, soft highlights, slight top-down three-quarter view. Each prop group has one strong distinct silhouette, designed to remain readable at 70px.
TOP ROW, exactly in reading order:
1. English: three chunky rounded alphabet play cubes stacked in a little pyramid, a yellow A block sits on a sky-blue B block and an orange-red C block, bold raised white letters A B C on their fronts.
2. Reading: a cheerful orange kitten face with little paws peeking over an open cherry red storybook, smiling with eyes closed.
3. Math: a front-facing honey-colored wooden counting abacus with three rows of rounded red, turquoise and yellow beads, stable angled feet.
4. Science: a bulb-shaped glass flask with a short neck and bright bubbling turquoise potion, a couple of large cyan bubbles above, a small purple test tube leaning against its side.
BOTTOM ROW, exactly in reading order:
5. Projects: a tiny model house built out of colorful chunky wooden building blocks, red triangular roof and golden arch doorway, a teal cube alongside it.
6. Music: a round red toy drum with gold rims, blue triangular trim and two wooden mallets with red ball ends lying across the top.
7. Art: a golden artist palette dotted with chunky blobs of red, purple, teal, yellow and blue paint with two colorful handled paintbrushes sticking out.
8. Hobbies: a cute handmade turquoise toy biplane with a yellow nose and coral toy propeller, facing viewer left and climbing a little, a clear bold silhouette.
Only these 8 separate toy sculptures. Transparent background throughout. No drawn grid, no borders, no panels, no plaques or labels, no floor or shadows beyond the footprint. Nothing cropped, no extra decorations, no letters apart from the exact A B C on the blocks, no watermarks.
```

## 山谷场景

[`src/assets/learning/hills.webp`](../src/assets/learning/hills.webp)

生成提示词

```text
Use case: illustration-story. A pristine 2:1 aspect ratio wide panoramic environment illustration for a children's interactive pop-up storybook about a toy train and a garden. Panoramic landscape. Hand sculpted 3D clay and velvety paper diorama, sunny warm morning, round shapes, delightful, premium whimsical stop motion children's art direction, saturated but soft playful colors, matte smooth materials with tiny fabric texture, indirect shadows. Mint to pastel sky blue sky taking up upper 52%, sculpted puffy white clouds at the upper left and upper right, layers of soft distant periwinkle blue mountains and rolling grassy yellow-green hills, winding light cream path meandering through center towards horizon, a very small storybook cottage with warm terracotta roof on right third and a cluster of charming bulbous trees to the left, little white daisies and sculpted hedges on both lower corners. Framing is important, soft details and clear open central grass area and sky for placing interactive subjects later. No humans, no animals, no foreground objects in middle, no train, no tracks, no sun or faces, no writing, no letters or numbers, no UI, no text, no border. Fill whole image.
```

## 拼音词图

[`src/assets/learning/words.webp`](../src/assets/learning/words.webp)

生成提示词

```text
Use case: illustration-story. Landscape 3:2 aspect ratio sprite atlas containing EXACTLY 24 individual isolated colorful 3D clay sticker miniatures centered in 6 columns by 4 rows of SQUARE cells. Seamless PURE white background. No visible gridlines, border, words, writing, shadows outside objects, watermarks or labels. Each object is isolated, takes about 72% of its own square to leave generous white padding all around it. Bright sunny preschool storybook style, hand sculpted matte toys with detailed soft volume and realistic soft studio lighting, charming large expressive eyes for animals. Do NOT mix order. From left to right in ROW ONE: cute sitting orange kitten; white bunny; chunky toy number 8; blue bowl full of white rice; red and yellow bouncy ball; little blue airplane. ROW TWO: traditional red Chinese paper lantern; green leaf; black and white dairy cow; tan floppy-eared puppy; smiling red lips with teeth; bright red flower. ROW THREE: little yellow chick; little bright green frog; golden five-point star; cluster of bamboo stems; little red toy car; green mountain with snow peak. ROW FOUR: steaming cup of water; rising sun; small tuft of grass; little evergreen pine tree; fluffy white cloud with pale blue shading; pink peach fruit with green leaf. Maintain precise geometry of six equal-sized columns and four rows and identical solid white background throughout. Bright premium toy design.
```

## 古诗画卷

[`src/assets/learning/poems.webp`](../src/assets/learning/poems.webp)

生成提示词

```text
Use case: illustration-story. Generate a square 2048x2048 game texture atlas, EXACTLY FOUR rows of FOUR equal square illustrations each (16 tiles), straight edge-to-edge contact sheet with zero gutters, zero borders. Each square is its own magnificent children's storybook illustration for a different classical Chinese poem. Traditional Chinese watercolor and ink brush on warm fine xuan paper, luminous, poetic, delicate washes, jade green mountains, beautiful negative space, exquisitely painted subjects centered in the MIDDLE of each cell for cropping. NO words, text, characters, signatures, seals, frames or margins anywhere. NO repetition. Each cell filled with its own landscape. ROW ONE from left: A beautiful large white goose raising its curved neck, orange beak and red webbed feet swimming in a jade lotus pond under willow branches; spring birds singing amidst pink flowering peach branches; a small red dragonfly on the tip of a young lotus leaf, pink lotus and sparkling pond; a little child in a skiff picking white lotus among green lily pads. ROW TWO: a red pagoda on a hill by the wide Yellow River at orange sunset; a soaring white vertical waterfall from towering purple Lushan mountains; a lonely tiny fisherman on a boat in snow, white icy river and snowy mountains; a mossy green forest with brilliant rays of slanting sunlight. ROW THREE: a round bright moon at night through an open ancient Chinese lattice bedroom window, homesick mood; little boat floating on a river in violet dusk mist with moon reflected in the river; a high mountain temple tower above clouds among twinkling stars at deep blue midnight; tiny little apprentice under an ancient pine in cloud-filled green mountains. ROW FOUR: a farmer hoeing rice seedlings at noon in a green field; ripe golden ears of rice at autumn harvest; autumn leaves whipping in the wind over bent bamboo by a river; a red swallow-shaped kite flying high over a spring meadow with children by the willow trees. Exact 4x4 seamless grid, all 16 beautiful squares align on equal rows and columns.
```

## 小兔闯关岛地图

[`src/assets/learning/treasure.webp`](../src/assets/learning/treasure.webp)

生成提示词

```text
Use case: illustration-story. Original bright full bleed children's storybook panorama, 2:1 landscape, an idyllic adventure island in turquoise sea viewed from high above at a slanted 3/4 angle. This is the background plate for an interactive illustrated treasure map for preschoolers, NO user interface, NO writing or overlays anywhere. Soft handcrafted clay diorama with painterly gouache texture, high-end whimsical children's picture book, warm sunlight from upper left and volumetric shadows. Strong, clear silhouettes, joyful, luminous. Big oval irregular island fills the frame with golden sandy edges. In the upper far distance are pastel misty blue rounded mountains, a sparkling waterfall, small fluffy clouds. On leftmost shore near bottom left, tiny blue and white sailboat and wooden pier. A cherry red vintage lighthouse on far right edge at top. One charming windmill and little red-roofed houses nestle near top left and around upper outer edge. Round broccoli-like trees, little mushrooms, sunflowers, pebbles along the outer perimeter. At the bottom right foreground corner a beautiful half-open wooden treasure chest with gleaming gold coins rests on the beach. In the MIDDLE 75% of the frame leave a wide continuous open slightly hilly vivid yellow-green grass meadow with a few tiny daisies and scattered patches of low greenery, to later add interactive island paths over it. No buildings in the center. The view is idyllic yet inviting to explore. No people, no characters, no paths, no numbers, no signs, no lettering, no text, no logos, no frames.
```

## 动物图鉴

[`src/assets/learning/wildlife.webp`](../src/assets/learning/wildlife.webp)

生成提示词

```text
Use case: illustration-story. Create one 3:2 landscape sprite atlas on pure solid WHITE of EXACTLY 12 different miniature clay toy animals in an invisible perfect grid of 4 evenly spaced columns by 3 rows, equal square cells. Each animal is an individual carefully modeled cute but recognizable scientifically appropriate stylized educational animal figurine for preschool children, full body from head to tail including feet, crafted from colorful matte polymer clay with subtle tactile details, large sparkling dark little eyes. Soft high key studio lighting, faint contact shadows. Every toy is sized to fit entirely inside central 78% of its own grid cell with white space all sides and evenly aligned center points. No shared environment, NO text, NO lettering, NO frames or lines. Exactly four subjects per row centered at 12.5%, 37.5%, 62.5%, 87.5% width. Top row: a gray African elephant with long curved trunk and big ears; a bright green frog in crouched position; a tall yellow spotted giraffe with long neck standing; a black and white giant panda bear eating bamboo. Middle row: a playful blue bottlenose dolphin leaping; a black and white penguin with orange feet; a sea turtle with four flippers and green patterned shell; a bright tropical orange clown fish with white stripes. Bottom row: a brown round owl with wings folded; a yellow and black striped honeybee with translucent wings; a scarlet red ladybug beetle with black dots; an orange and black monarch butterfly with two pairs of spread wings. All are individual single subjects, no scenery, no water or splash, no people, no hats or clothes and absolutely no extras. Crisp focus.
```

## 科普内容参考

- 天体顺序和大小参考 NASA 的[太阳系行星](https://science.nasa.gov/solar-system/planets/)和[天体大小](https://science.nasa.gov/resource/solar-system-sizes/)。课堂里的插图用来认特征，大小、色彩和间距都经过简化。
- 日月与时间参考 NASA 的[地球自转和公转](https://science.nasa.gov/earth/facts/)与[月光](https://science.nasa.gov/moon/moonlight/)。行星和小天体的线索参考[水星](https://science.nasa.gov/mercury/facts/)、[金星](https://science.nasa.gov/venus/facts/)、[火星](https://science.nasa.gov/mars/facts/)、[木星](https://science.nasa.gov/jupiter/jupiter-facts/)、[土星](https://science.nasa.gov/saturn/facts/)、[天王星](https://science.nasa.gov/uranus/facts/)、[海王星](https://science.nasa.gov/neptune/neptune-facts/)、[小行星](https://science.nasa.gov/solar-system/asteroids/)和[彗星](https://science.nasa.gov/solar-system/comets/)的介绍。
- 动物卡片参考 NOAA 的[海豚介绍](https://oceanservice.noaa.gov/facts/dolphin.html)、亚利桑那州立大学的[蜜蜂交流](https://askabiologist.asu.edu/honey-bee-communication)和圣迭戈动物园的[大象](https://animals.sandiegozoo.org/animals/elephant)与[大熊猫](https://animals.sandiegozoo.org/animals/giant-panda)资料。
- 混光舞台参考 Science World 的[彩色影子实验](https://www.scienceworld.ca/resource/coloured-shadows/)，模拟红绿蓝色光叠加。影子实验用点光源、固定屏幕和正对光源的圆片演示相似三角形。

## 追加的词图与诗画

[第二组词图](../src/assets/learning/moreWords.webp) 与原来的 24 张图按顺序衔接，每册 12 张，列车、邮局与闯关共用。生成提示词

```text
Create one landscape 3:2 ratio transparent educational toy sprite sheet. It must be a precise invisible grid of 6 columns by 4 rows (24 separate objects). Each cell is square. Center each item in its own square with generous transparent padding of 15% on every side so no shapes touch the cell boundaries. All items are separate, the same visual weight, no scene or setting. Charming tactile sculpted clay for preschool picture cards, soft diffused studio lighting, sunny colors, rounded volume, very legible silhouettes. No floor, no tables, NO text, NO characters or letters or numbers, no borders or grid. Exact order from left to right:
Row 1: (1) a single red apple with green leaf, (2) a yellow banana, (3) a bunch of purple grapes, (4) one red strawberry, (5) a whole green striped watermelon with a red slice, (6) one orange carrot with green top.
Row 2: (1) smiling lion head with mane, (2) an adorable yellow duckling, (3) one smiling pink pig, (4) a seated brown teddy bear, (5) a black and white spotted dairy cow, (6) a happy little blue bird with yellow beak.
Row 3: (1) a round colorful drum with two sticks, (2) a red windmill with white sails, (3) a small red-roofed house, (4) a blue school backpack, (5) a single red rain boot, (6) a vivid multicolored kite with tail.
Row 4: (1) a smiling golden sun, (2) a white snowman with red scarf, (3) a bright rainbow arc and clouds, (4) a green leafy deciduous tree, (5) one pink lotus flower on lily pad, (6) one spiral conch seashell.
Check that there are SIX items per row, FOUR rows, all columns aligned, regular clear spacing from every other object.
```

[春色秋光与江河湖畔](../src/assets/learning/morePoems.webp) 按四列两行排列，用于逐句阅读和听句找画。生成提示词

```text
A single landscape 2:1 picture book contact sheet. EXACTLY 8 different square illustrations in a STRICTLY ALIGNED grid of FOUR columns, TWO rows. Full bleed square cells, no gutters, no gaps, NO borders and NO text anywhere. The top four illustrations occupy the upper half, bottom four fill the lower half. Each square is a separate delightful hand-painted gouache watercolor landscape for children illustrating a Chinese classical poem, different compositions, soft texture, vibrant warm hues, clear readable silhouettes. Traditional Tang dynasty China. Focal subjects near the center inside each square so sides can be cropped. Absolutely no calligraphy, no seals, no symbols. The precise eight scenes, reading left to right:
TOP LEFT: fresh spring green, one beautiful weeping willow by a turquoise pond, long graceful tender green leaves, clear bright sky.
TOP SECOND: sunny spring meadows, pair of colorful mandarin ducks sleeping side by side on a sandbank, two swallows above them collecting mud, flowers and stream.
TOP THIRD: misty rainy landscape of southern China, golden oriole perched in green leafy branches with pink blossoms in foreground, whitewashed houses, a pagoda lost in rain across water.
TOP RIGHT: brilliant autumn vermilion maple grove, a winding pale stone path up the distant mountain into clouds, a tiny traditional wooden carriage tucked on the path.
BOTTOM LEFT: at pink-orange dawn a tiny swift wooden boat passes through two towering green cliffs, a white town on a mountain above in colorful clouds. Blue river.
BOTTOM SECOND: a robed Chinese poet on a small wooden boat very close to shore waves goodbye to one friend in blue with clasped hands standing under blooming peach trees on shore, petals on deep water.
BOTTOM THIRD: SILVERY NIGHT, a peaceful immense still blue green lake with a single very small lush green island in its middle and one big white full moon illuminating a reflection.
BOTTOM RIGHT: sunny day, one prominent white sailboat sails down the brilliant turquoise river between twin distant rounded green mountains towards us, red setting sun behind the boat.
Arrange exactly four square pictures on top and four on bottom.
```

## 池塘与果园

[蛙和苹果的观察图](../src/assets/learning/pondOrchard.webp) 分左右两列，每列四个阶段。观察、排序、猜图与闯关读取相同的画面。生成提示词

```text
SQUARE canvas divided precisely into TWO columns, FOUR rows. Each illustration is in its own 2:1 cell. No text, letters, numbers, captions, diagrams or arrows. Colorful, warm, detailed 3D stop motion clay storybook worlds, natural light, cute child-friendly characters and simple uncluttered backgrounds. Main subject completely inside CENTER 45% of each cell, as side edges will sometimes be cropped. Soft depth of field and sparkle. LEFT COLUMN shows a frog life cycle in a sunlit clear shallow pond, cattails and green water lilies at edges. RIGHT COLUMN shows SAME apple tree branch growing fruit in sunny orchard with soft focus background. Each row is one step from top to bottom.
ROW ONE LEFT: close up a small grape-sized mass of clear round jelly frog eggs with tiny black dot centers under water. RIGHT: a branch with closed pink apple flower buds and spring leaves.
ROW TWO LEFT: single cute big headed black tadpole swimming underwater, long wavy tail, NO legs. RIGHT: open white five-petal apple blossoms with pollen, one cute bee visiting a blossom.
ROW THREE LEFT: a young little green froglet with four tiny legs and very visible remaining long tadpole tail, swimming in the pond. RIGHT: small unripe GREEN apples on the branch, green leaves, no flowers.
ROW FOUR LEFT: bright green happy adult frog sitting on top of a lily pad above water, no tail. RIGHT: one large ripe shiny RED apple on a tree branch surrounded by leaves, orchard background.
Strict layout 2 columns, 4 rows, all eight pictures equal sizes. No text.
```

## 材料实验室

[实验样品](../src/assets/learning/labObjects.webp) 按四行四列排列。水槽、磁铁和电路由页面绘制，图里的位移、大小和溶解速度仅作示意。沉浮比较常温淡水里的指定样品，磁性指普通磁铁能否明显吸起，导电指低压电池电路中样品能否使灯泡发亮。溶解观察少量样品和足量常温水充分搅拌后的结果。

教学参考包括美国化学会的[沉浮与密度](https://www.acs.org/middleschoolchemistry/lessonplans/chapter3/lesson4.html)和[观察溶解](https://www.acs.org/education/resources/k-8/inquiryinaction/fifth-grade/substances-have-characteristic-properties/lesson-2-1--using-dissolving-to-identify-substances.html)、肯塔基大学的[磁铁与金属](https://www.pa.uky.edu/sciworks/travelzoo/Magnets.htm)与缅因大学的[电路课堂](https://extension.umaine.edu/4h/stem-toolkits/skys-the-limit-solar-energy-project/activity-1-what-is-a-circuit/)。

内置图像生成工具提示词

```text
Production sprite sheet for a children's science app. Square transparent PNG. Strictly a FOUR by FOUR grid of 16 isolated separate high quality colorful tactile 3D clay miniatures, orthographic slightly elevated view, believable materials, soft studio highlights, warm playful forms, no outlines, no ground, no cast shadows, no containers, no text, no marks, no emoji. Transparent background. Every object is alone exactly in the middle of its own square, takes up 70% of cell, generous clear margin, no objects crossing edges, no overlaps. All sixteen equal-size square cells. No grid lines.
Row one, left to right: a small honey-colored cube of pine wood with wood grain, a round transparent shiny blue glass marble with a single curved turquoise swirl, a single gray iron carpenter nail lying diagonally with a flat head, a cute bright yellow hollow rubber bathtub duck toy with orange beak.
Row two: a small smooth oval dark gray river pebble, a light tan cylindrical cork stopper tilted diagonally with flecks, a single translucent pale cyan ice cube glistening with frosty edges, a polished metallic gray iron teaspoon diagonally with bowl at top.
Row three: one classic silver wire paper clip, a little shiny orange copper wire coil with three loops, a slim bright red aluminum soda can without writing or logo, a small mound of crystalline white table salt grains.
Row four: TWO touching white sugar cubes, a small mound of fine golden beach sand, a small heap of uncooked white long-grain rice, a tiny mound of fine white baking soda powder.
Make food granules a single little heap in their own cell without a plate. No plates, no bags, no spoons except at end of row two. No letters. Perfect uniform 4x4 layout.
```

## 童年、节日、花木和故乡

[四册古诗新画](../src/assets/learning/verseGarden.webp) 依次对应童年趣事、节日时光、花木精灵和故乡送别。每一排四幅画从左到右与各册诗目同序。内置图像生成工具提示词

```text
A perfectly square single sprite atlas for Chinese children's poetry education, exactly FOUR rows by FOUR columns, 16 equally sized SQUARE illustrations touching edge-to-edge with no gaps, no borders, no words, no Chinese characters, no lettering or symbols anywhere. High resolution. Vibrant luminous traditional watercolor picture book paintings of ancient China in all squares, richly pigmented clear color, emotional, simple and charming, unmistakable details. Center the whole key subject within each square. Independent scenes in strict order from left to right.
ROW 1: 1. A little shepherd boy wearing a straw hat rides a gray water buffalo, playing a bamboo flute, sunset meadow. 2. A small messy-haired boy fishing with bamboo fishing pole from a grassy river bank, finger to lips. 3. A little child in red chasing a BIG bright yellow butterfly among yellow rapeseed flowers in a field by a fence. 4. Two small children planting green melon seedlings beneath a leafy mulberry tree next to a garden, no animals.
ROW 2: 1. Chinese New Year, red lanterns, a traditional courtyard gate with a golden sunrise, blank red paper strips on doors, no writing. 2. Rainy day, a Chinese traveler with oil-paper umbrella on country path, shepherd points toward pink apricot blossom village. 3. Three ancient Chinese brothers hiking in line up a high mountain trail with autumn trees and red berries. 4. A deep indigo sparkling night sky, a bridge of magpies over the Milky Way and two bright stars, little girl looking up from courtyard.
ROW 3: 1. Close-up white plum blossoms on a dark branch in a snowy walled courtyard. 2. Large golden chrysanthemum blooms clustered around a rustic farmhouse and fence in autumn. 3. Vivid tall green bamboo stalks with leaves growing from cracks in sheer gray rocks on a mountain. 4. Close-up of a single fuzzy honeybee with black stripes and translucent wings collecting nectar from a big pink flower, sunny field.
ROW 4: 1. A smiling white-haired old Chinese traveler in a brown robe returning to village, two curious village children greeting him. 2. An imposing golden-roofed multi-story ancient Chinese Yellow Crane Tower overlooking a wide blue river with a solitary white sail receding into horizon. 3. Two male Tang dynasty friends in a roadside inn at a table raising tiny porcelain cups in farewell, bright green willow trees outside after rain. 4. Midnight, crescent moon setting, Chinese arched stone bridge, red maple trees, little fishing boat with warm yellow lantern on dark blue river near a distant Buddhist temple.
All scenes full bleed. Strict 4 by 4 regular grid. Avoid blending scenes, signatures, text, patterns, margins and frames.
```
