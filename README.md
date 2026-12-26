# CFSM-SAO · Anderlille 版

面向 [CF-Server-Monitor](https://github.com/huilang-me/CF-Server-Monitor) 的探针主题。首页可以按时间查看延迟和丢包，点击节点默认进入 Ping 详情。支持单线、三网、方格与曲线，以及随日期变化的四季装饰。

由 [Anderlille](https://github.com/Anderlille) 基于 **[WAOR/CFSM-SAO](https://github.com/WAOR/CFSM-SAO) v2.6.1** 二次开发并独立维护。原主题的布局、配色体系与监控功能归功于 WAOR 及上游贡献者。本仓库仅发布 CFSM 版本。

[安装地址](https://github.com/Anderlille/CFSM-SAO/tree/dist) · [更新记录](CHANGELOG.md) · [上游文档](https://github.com/WAOR/CFSM-SAO#readme) · [许可与致谢](#许可与致谢)

![秋季深色首页，三台节点使用三网曲线，分别展示绿色、橙黄色和红色的剩余天数](docs/images/anderlille/overview.png)

> 本页截图使用模拟的服务器、网络采样和访客数据。图中的阈值与颜色可在主题设置里修改。

## 安装与更新

在 CFSM 后台打开「主题商店」，选择自定义仓库安装，粘贴以下地址并启用主题。

```text
https://github.com/Anderlille/CFSM-SAO/tree/dist
```

- `dist` 提供已构建的主题，`main` 保存源码。已经安装上游版的用户，需要将安装来源切换为上面的地址才能跟随本版更新。
- 如需固定版本，请在 [dist 提交历史](https://github.com/Anderlille/CFSM-SAO/commits/dist/) 选择构建记录，将安装地址末尾的 `dist` 换成该次构建的完整 40 位提交 SHA。
- 页脚 GitHub、主题帮助与版本检查指向本仓库。请通过自定义地址安装，尊重原作者对相似衍生版提交主题市场的说明。

## 这一版改了什么

### 01 · 在方格和曲线之间切换

打开「主题设置 → 服务器 → 三网曲线显示」。单线模式沿用节点绑定或默认线路，多线模式分别展示各条线路。关闭开关即可恢复方格。

| 方格 · 春季浅色 | 曲线 · 夏季深色 |
| :---: | :---: |
| <img src="docs/images/anderlille/spring.png" width="330" alt="春季方格模式"> | <img src="docs/images/anderlille/summer.png" width="330" alt="夏季曲线模式"> |

- **逐段分色**。上方曲线表示延迟，下方表示丢包率。每个时段按照各自的阈值着色，可滑动或点按查看读数。
- **区分零值和缺样**。整段丢包为 0% 时保留正常档水平线。离线或缺少采样时断开，避免误读为零丢包。
- **读数与历史窗口**。修正单线回退到方格的问题，统一两种模式的显示精度与多线时间窗口。保留方格的丢包数量估算、分档规则和透明度。不同屏宽可能显示不同数量的历史分段。

### 02 · 分别设置延迟、丢包的斜纹和颜色

在「主题设置 → 服务器」中分别设置两个开关。实时预览会展示当前的阈值和配色。修复不同主题配色、紧凑卡和迷你卡的斜纹失效问题，开启斜纹仍保留每一档自己的颜色。

**延迟**分为五档。极佳档保持纯色，超过极佳门槛才显示斜纹。

![延迟五档阈值及斜纹预览](docs/images/anderlille/latency.png)

**丢包**分为无丢包、轻度、中度和重度。0% 保持纯色，非零丢包按档位叠加斜纹。无样本时不画斜纹。

![丢包分档及斜纹预览](docs/images/anderlille/loss.png)

### 03 · 打开节点先看 Ping，按剩余天数提醒到期

节点详情页将 Ping 放在负载之前。关闭 Ping 图表后仍可查看负载。

![进入节点详情后默认选中 Ping](docs/images/anderlille/ping.png)

| 首页剩余时间 | 提醒颜色 |
| --- | --- |
| 未设置到期时间 | 灰色 |
| 15 天及以上，包括长期有效 | 绿色 |
| 8–14 天 | 橙黄色 |
| 1–7 天、今日到期或已过期 | 红色 |

### 04 · 顶栏访客信息

在「主题设置 → 其他 → 访客信息卡片」中开启或关闭。电脑与手机均可点击顶栏，在下方浮层查看 IP、位置、运营商、设备、浏览器和访问时间，展开时不增加顶栏高度。

![访客信息默认遮蔽部分 IP，点击后在顶栏下方展开](docs/images/anderlille/visitor.png)

**隐私提示**　此选项默认开启。访客浏览器会直接请求第三方 IP 定位服务，服务方可见请求来源 IP。收起时 IP 部分隐藏，展开会显示完整地址。服务列表与回退顺序见 [visitorInfo.ts](src/components/shell/visitorInfo.ts)。

### 05 · 四季装饰与节日预览

在「主题设置 → 季节特效」中启用。可自动跟随浏览器当地日期，也可指定季节，调节粒子数量、速度和不透明度，并单独控制移动端特效。页面隐藏时暂停，系统启用减少动态效果时保留静态装饰。

![季节设置、自动切换与实时预览](docs/images/anderlille/settings.png)

| 季节 | 自动日期 | 装饰与互动 | 临时预览 |
| --- | --- | --- | --- |
| 新柳春雨 | 3–5 月 | 柳枝、细雨、燕子和卡顶水花 | `?season=spring` |
| 海岛晴夏 | 6–8 月 | 棕榈、潮汐与局部荧光，沿海面划动留下光点 | `?season=summer` |
| 枫林晚照 | 9–11 月 | 轻划扬起落叶，偶尔一片停在卡顶再随风离开 | `?season=autumn` |
| 冬日初雪 | 12–2 月 | 积雪约 45 秒成形，最厚 6px，可拂去并重新积起 | `?season=winter` |
| 圣诞彩灯 | 12 月 20–26 日 | 开启顶部及节日装饰后，松枝亮起彩灯 | `?season=christmas` |

| 枫林晚照 | 冬日初雪 · 圣诞彩灯 |
| :---: | :---: |
| <img src="docs/images/anderlille/autumn.png" width="330" alt="秋季浅色首页"> | <img src="docs/images/anderlille/christmas.png" width="330" alt="圣诞夜深色首页"> |

例如将站点首页的 `/#/` 改为 `/?season=winter#/`。参数不写入主题设置，移除后恢复原有选择。卡顶水花、落叶和雪脊随文档滚动。更多测试记录见[四季验收](docs/四季验收.md)。

## 本地开发

```sh
git clone https://github.com/Anderlille/CFSM-SAO.git
cd CFSM-SAO
npm ci
npm run dev
```

发布前运行 `npm run typecheck`、`npm run lint`、`npm test` 和 `npm run build`。构建产物位于 `dist/`。推送至 `main` 后，[GitHub Actions](.github/workflows/build-theme.yml) 检查并发布到 `dist` 分支。

## 许可与致谢

- **上游原作**　[WAOR/CFSM-SAO](https://github.com/WAOR/CFSM-SAO) · Copyright © 2026 WAOR。保留 [MIT 许可全文](LICENSE)。再分发时请保留版权与许可声明。
- **访客信息**　参考 [Tokinx/Emerald](https://github.com/Tokinx/cf-server-monitor-theme-emerald) 的访客卡片并适配本主题。涉及该项目的内容遵循其 [MITNC-1.0 许可及第 2 节限制](licenses/Tokinx.txt)。
- **曲线交互**　设计参考 [VoyagerProbe/Glassmorphism-Plus](https://github.com/VoyagerProbe/Glassmorphism-Plus)，按 CFSM 的采样和分档规则实现。[参考项目许可](licenses/VoyagerProbe.txt)。
- 感谢 [CF-Server-Monitor](https://github.com/huilang-me/CF-Server-Monitor) 及[上游列出的社区项目与贡献者](https://github.com/WAOR/CFSM-SAO#readme)。安装包在 `assets/licenses/` 中附带上述许可文件。
