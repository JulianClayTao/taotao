# taotao · Cloudflare Pages 免费部署指南

目标是把 [JulianClayTao/taotao](https://github.com/JulianClayTao/taotao) 的 `master` 分支连接到 Cloudflare Pages。首次设置完成后，每次向 `master` 推送代码，Cloudflare 都会自动构建。构建成功后，大家用原来的网址就能打开新版本，你的电脑可以关机。

**当前进度**　写这份指南时，3 次学习更新已经推送到 [0186712](https://github.com/JulianClayTao/taotao/commit/0186712e7b9624b33848584e43914bd4a5643feb)，本地构建通过。还没有创建 Pages 项目或发布公网网址。以下操作全程可以在网页上完成，无需使用之前的设备码。

## 先准备好这张配置表

| 控制台字段                        | 本项目填写值                                            |
| --------------------------------- | ------------------------------------------------------- |
| 产品                              | Cloudflare Pages，选择导入现有 Git 仓库                 |
| Git 提供商                        | GitHub                                                  |
| Repository · 仓库                 | `JulianClayTao/taotao`                                  |
| Project name · 项目名             | 建议 `taotao-learn`。重名时可改为 `julianclaytao-learn` |
| Production branch · 生产分支      | `master`                                                |
| Framework preset · 框架预设       | 选 `Vue`。没有这个选项就选 `None`，手动填下面两项       |
| Build command · 构建命令          | `npm run build`                                         |
| Build output directory · 输出目录 | `dist`                                                  |
| Root directory · 根目录           | 留空，使用仓库根目录                                    |
| Environment variables · 环境变量  | 首次留空。遇到 Node 版本错误时按第六节处理              |
| 自动发布生产分支                  | 开启                                                    |
| 自动发布预览分支                  | 建议选 `None`，只让 `master` 自动发布                   |

## 一、确认发布范围和费用

- 这套配置发布的是整个前端。首页包含学习馆、工具库和游戏馆。想让孩子直接进入学习馆，分享以 `/learn` 结尾的网址即可。知道网址的人仍可以访问其他前端页面。
- 仓库可以保持私有。默认发布的站点可公开访问，前端代码和静态资源也能被访客下载。不要把密钥、孩子的个人资料或私人文件放进构建产物。只想让指定家庭访问时，先设置访问控制，再分享网址。
- 学习馆通常无需另配服务器。进度和作品保存在当前设备的浏览器里。更换设备、浏览器或域名后不会自动同步。用同一浏览器的同一用户配置访问同一站点时，多个孩子会共用本地记录。
- 工具库里的「生成 FCOL 文件」依赖独立接口。Pages 不会启动 [Vite 开发代理](../vite.config.js) 或部署该后端。该工具需要另外提供可访问的 HTTPS 服务，学习馆试用可以先跳过它。
- 使用免费计划和系统分配的 `pages.dev` 域名即可，无需购买域名、服务器或付费套餐。当前 [Pages 免费额度](https://developers.cloudflare.com/pages/platform/limits/) 包含每月 500 次构建、同时 1 次构建、每站最多 20,000 个文件、单文件最大 25 MiB。本次本地构建有 164 个文件，最大的约 13.3 MiB。以后以平台最新额度和实际构建结果为准。

## 二、在 Cloudflare 里连接 GitHub

1. 打开 [Cloudflare 控制台](https://dash.cloudflare.com/)，登录或注册并按提示验证邮箱。如果有多个 Cloudflare 账号，选你要用来管理这个网站的账号。
2. 进入 [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages)，点 **Create application**（创建应用）。如果直接进入创建页面，跳过这一步。
3. 在页面底部找到 **Pages** 入口，点击 **Get started** 或 **Continue to Pages**。选择 **Import an existing Git repository**（导入现有 Git 仓库）。如果看到 **Connect to Git**，也从这个入口进入。
4. 选择 **GitHub**。第一次连接时，在 GitHub 上确认使用有权管理 `JulianClayTao/taotao` 的账号。按页面提示授权 **Cloudflare Workers & Pages** 应用。
5. 若出现安装页面，在仓库权限选择 **Only select repositories**，勾选 `JulianClayTao/taotao`，核对后点 **Install** 或 **Install & Authorize**。如果已经安装且能看到仓库，可以跳过安装。
6. 返回 Cloudflare，选中 `JulianClayTao/taotao`，点击 **Begin setup**（开始设置）。

> **确认选对了入口**　看到生产分支、构建命令和输出目录就可以继续。若要求填写 `npx wrangler deploy` 或 **Deploy command**，返回找 Pages 入口。若只看到拖拽上传，返回选 Git 导入。这里无需上传 `dist`、填写 API Token、安装命令行工具或配置 GitHub Actions。

界面文字有变化时，可对照官方的 [Git 集成图文步骤](https://developers.cloudflare.com/pages/get-started/git-integration/) 和 [GitHub 应用授权说明](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)。

## 三、第一次发布

1. 按文首表格填写。先选框架预设，再检查生产分支为 `master`，构建命令为 `npm run build`，输出目录为 `dist`。根目录保持默认，因为 [package.json](../package.json) 就在仓库根目录。
2. 点击 **Save and Deploy**（保存并部署）。Cloudflare 会拉取仓库、安装依赖、执行项目规则检查和 Vite 构建，最后发布 `dist` 中的文件。可以在构建日志里查看具体进度。
3. 看到成功状态后点击 **Continue to project**，打开 **Deployments**（部署记录）。检查 **Production**（生产环境）的分支和提交号。若此时没有后续提交，提交号应以 `0186712` 开头。
4. 从项目概览复制 **Production URL**（生产网址）。例如控制台可能分配 `https://taotao-learn.pages.dev`，以你的实际地址为准。日常分享请用这个固定地址，带有部署编号的地址只对应某个版本。
5. 把正式网址记在自己的收藏夹里。如果首次访问时提示域名暂时无法解析，稍等片刻，换手机网络再试。

## 四、确认孩子能正常打开

把下表中的路径接到正式网址后面。假设网址是 `https://taotao-learn.pages.dev`，发给家长的学习馆链接就是 `https://taotao-learn.pages.dev/learn`。这两个地址仅为示例。

| 想分享的页面   | 要追加的路径                        | 检查内容                             |
| -------------- | ----------------------------------- | ------------------------------------ |
| 展馆首页       | `/`                                 | 能进入学习馆、工具库和游戏馆         |
| 学习馆         | `/learn`                            | 能选择年级，打开「我的路线」         |
| 二年级英语听辨 | `/learn/english?year=2&mode=listen` | 能打开「小兔听音台」，播放或查看原句 |
| 三年级阅读     | `/learn/reading?year=3`             | 打开「作品本 → 小作家」，可以选句子  |
| 数学启蒙       | `/learn/numbers?year=0`             | 能看到启蒙年级课                     |
| 小兔编程       | `/learn/coding`                     | 能打开编程课堂                       |

- 用手机关闭 Wi-Fi，切换到移动网络，直接打开学习馆链接，确认不依赖家里的电脑和网络。
- 把任意课程的完整链接粘贴到新窗口，打开后刷新一次。两次都应正常进入课程。
- 在普通浏览器窗口完成一课，关掉页面再用同一个网址打开，检查进度。无痕窗口适合检查别人能否访问，关闭无痕窗口后不适合验证存档。
- 再用家长常用的浏览器或微信打开一次。英语朗读效果取决于设备的语音支持，听不到时试试系统浏览器。

## 五、确认以后推送就能更新

1. 打开 **Workers & Pages → 你的 Pages 项目 → Settings → Build → Branch control**。
2. 确认 **Production branch** 是 `master`，打开 **Enable automatic production branch deployments** 并保存。
3. 建议在预览分支设置里选择 **None**，这样开发分支不会额外生成预览网站。团队以后需要预览时，再改成 **Custom branches** 或 **All non-Production branches**。详见 [分支发布设置](https://developers.cloudflare.com/pages/configuration/branch-build-controls/)。

### 下次有改动时怎么验证

在仓库根目录打开 PowerShell。先运行下面的命令，确认当前分支是 `master`，检查待推送的提交，等本地构建成功再推送。已经在 Git 客户端提交过的代码无需重新提交。

```powershell
git status -sb
git log --oneline origin/master..HEAD
npm run build
```

如果要发布的改动还没提交，先用平时的 Git 客户端选中相关文件并提交。确认本次要发布的提交都在本地 `master` 后执行以下命令。如果在其他分支开发，先通过正常的合并流程把改动合入 `master`。通过 GitHub 网页合并时，直接在部署记录中核对合并后的提交号即可。

```powershell
git push origin master
git rev-parse --short HEAD
```

回到 **Deployments**，应该自动出现一条新的 **Production** 记录。核对提交号前几位与上一步一致，等到 **Success** 后用原来的正式网址刷新，检查你改过的内容。

**如何判断自动更新生效**　第一次手动发布成功只能证明网站可以上线。后续一次新提交推到 `master`，无需再点发布就出现相同提交号的生产部署，才验证了自动发布。若 Git 显示 `Everything up-to-date`，本次没有新提交，不会触发新构建。

## 六、常见问题排查

| 遇到的现象 | 优先检查 |
| --- | --- |
| 找不到 Pages 入口 | 回到创建应用页的底部，找 **Get started** 或 **Continue to Pages**。进入 Pages 后再选 GitHub。 |
| GitHub 仓库列表里没有 taotao | 确认登录的是正确账号。进入 [GitHub 已安装应用](https://github.com/settings/installations)，找到 Cloudflare 集成，点 **Configure**，检查所选仓库里包含 `taotao`。回 Cloudflare 刷新列表。组织仓库可能需要管理员批准安装。 |
| 构建提示 Node 版本过低 | 在项目 **Settings → Variables and Secrets** 给生产环境添加普通变量 `NODE_VERSION`，值填 `22.23.4`（官方当前列出的 v3 构建镜像版本）。保存后重试失败的部署。如启用预览环境，也检查对应配置。参见 [官方构建镜像说明](https://developers.cloudflare.com/pages/configuration/build-image/)。 |
| 构建提示找不到 package.json 或 dist | 根目录留空，构建命令填 `npm run build`，输出目录填 `dist`。检查远程仓库里确实有 `package.json` 和 `package-lock.json`。参见 [Vue 构建设置](https://developers.cloudflare.com/pages/configuration/build-configuration/)。 |
| 日志里出现大于 500 kB 的提示 | 这是 Vite 的分包提醒。如果日志后面有 `built in` 并且部署成功，就可以继续验收。若上传失败，单独确认有没有超过 25 MiB 的文件。 |
| 首页能打开，刷新课程却出现 404 | 检查是否发布到了 Pages、输出目录是否正确，确认构建结果根目录有 `index.html` 且没有顶层 `404.html`。本项目使用 [Vue History 路由](../src/router/index.js)，这种目录结构可使用 [Pages 的单页应用回退](https://developers.cloudflare.com/pages/configuration/serving-pages/)。 |
| 推送后没更新 | 核对远程分支、提交号、生产分支自动部署开关和构建监听路径。检查提交说明是否以 `[CI Skip]` 或 `[CF-Pages-Skip]` 开头。确认访问的是正式网址，尝试强制刷新。 |
| 构建失败 | 在 **Deployments** 里打开失败的那条记录，找到日志中第一处错误。配置问题修正后重试，代码问题修好后再推送。分享日志前请遮住令牌和个人信息。 |
| 换手机看不到之前的进度 | 当前学习记录按浏览器和网站地址保存在本机。换手机后需要重新开始，重新部署同一个站点也不会把本机记录上传到云端。 |

## 七、新版本有问题时怎么回滚

1. 在 **Workers & Pages → 你的项目 → Deployments → All deployments** 找到上一个运行正常且成功发布过的 **Production** 版本，核对日期和提交号。
2. 打开这条记录右边的 **…** 菜单，点 **Rollback to this deployment**，再次核对后确认。预览版不能直接用作生产回滚目标。
3. 用原来的正式网址重测学习馆和出问题的课程。Pages 回滚只切换线上版本，GitHub 的代码仍保持原样。
4. 在本地修复问题或通过新的提交撤销问题改动，再正常推送到 `master`。否则后续推送可能把问题带回来。详见 [Cloudflare 回滚说明](https://developers.cloudflare.com/pages/configuration/rollbacks/)。
