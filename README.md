# RuleForge 规则维护与订阅

中文 | [English](README.en.md)

RuleForge 从一份规则源生成 Quantumult X、Loon、Clash、Mihomo 和 sing-box 的规则集与配置片段。

## 先选入口

| 要做什么 | 去哪里 |
| --- | --- |
| 导入或更新客户端规则 | [订阅发布页](https://anfeng-crystal.github.io/proxy-rules-dist/) · [公开发布仓 `proxy-rules-dist`](https://github.com/anfeng-crystal/proxy-rules-dist) |
| 增删域名、调整归类或直连例外 | `proxy-rules` 源仓（维护权限），修改 `sources/` 或 `overrides/*.json`，通过构建发布 |
| 更新客户端覆写脚本 | [发布仓的覆写入口](https://github.com/anfeng-crystal/proxy-rules-dist/tree/main/overrides)，按客户端选择对应脚本 |

`proxy-rules-dist` 的规则文件是构建产物，不包含源仓的 `sources/` 或构建工具。规则内容更新后，只刷新对应的规则集；只有脚本有改动时才刷新覆写，不需要为一条域名规则重建订阅。

## 支持客户端

- QuanX
- Loon
- Clash
- Mihomo
- 官方 SFA / sing-box（原生 source JSON 规则与完整配置生成器）

## 规则结构

此节仅适用于 `proxy-rules` 源仓。

- `sources/catalog/categories.json`：叶子分类、策略名和维护顺序。
- `sources/groups/composites.json`：内部聚合和公开大规则桶。
- `sources/upstream/sources.json`：远程上游来源，负责引入外部规则。
- `overrides/*.json`：手工规则、保护域名和固定例外。
- `src/ruleforge/`：构建、归一化、输出和校验逻辑。
- `dist/`：客户端规则、图标和构建报告。
- `snippets/`：客户端订阅片段和策略组模板。
- `site/`：Astro 公开发布页源码。

## 公开规则与策略组

- 远程规则 ID、文件名、目录名和 provider 名统一使用英文：`Domestic`、`NetworkTest`、`SpeedTest`、`Gemini`、`AI`、`Apple`、`Microsoft`、`Google`、`GitHub`、`Dev`、`Payment`、`Game`、`Telegram`、`YouTube`、`Netflix`、`DisneyPlus`、`Spotify`、`TikTok`、`Twitter`、`Facebook`、`Instagram`、`GlobalSites`、`Ads`。
- 配置里的策略组展示名继续使用中文或品牌名：`国内应用`、`网络检测`、`SpeedTest`、`Gemini`、`AI`、`Apple`、`Microsoft`、`Google`、`GitHub`、`Dev`、`Payment`、`Game`、`Telegram`、`YouTube`、`Netflix`、`DisneyPlus`、`Spotify`、`TikTok`、`Twitter`、`Facebook`、`Instagram`、`境外网站`、`Ads`、`漏网之鱼`。
- 远程规则到策略组的映射示例：`RULE-SET,Domestic,国内应用`、`RULE-SET,NetworkTest,网络检测`、`RULE-SET,SpeedTest,SpeedTest`、`RULE-SET,GlobalSites,境外网站`。
- `国内应用` 聚合所有国内应用、国内 AI、国内支付金融和国内直连兜底，默认走 `国内应用` 策略。
- `Gemini` 单独发布 Google Gemini、AI Studio 和 NotebookLM 规则；同一批规则仍保留在完整的 `AI` 聚合中。`Payment` 只聚合海外支付金融；`Ads` 聚合广告、隐私和劫持拦截类。
- `境外网站` 聚合未单独成桶的长尾境外服务，不吞并独立品牌桶。
- `LocalNetwork` 只放入 QuanX/Loon 本地规则段和 Mihomo 前置本地 rules，不进入远程规则入口和策略组。

JetBrains 的 `jetbrains.com`（含更新、插件市场和下载子域名）及 `jetbrains.cloud` 纳入 `Domestic`，不再由 `Dev` 匹配。将 `Domestic` 对应的策略设为直连，刷新规则订阅即可应用到各台设备；无需关闭系统 HTTP/HTTPS 代理或修改 IDEA 代理设置。

## 发布地址

- 公开主页：[按客户端查找订阅](https://anfeng-crystal.github.io/proxy-rules-dist/)
- 中文说明：`README.md`
- 英文副本：`README.en.md`
- 规则清单：`manifest.json`
- 构建报告：`report.md`
- 图标清单：`icons/manifest.json`
- QuanX 远程规则：`snippets/quanx-filter-remote.conf`
- Loon 远程规则：`snippets/loon-remote-rule.conf`
- QuanX 主流远程规则：`snippets/quanx-mainstream-filter-remote.conf`
- Loon 主流远程规则：`snippets/loon-mainstream-remote-rule.conf`
- Gemini Loon：`loon/Gemini/Gemini.list` 或 `loon/Gemini/Gemini.lsr`
- Gemini Mihomo：`mihomo/Gemini/Gemini.yaml`
- Gemini Mihomo MRS：`mihomo-mrs/Gemini/Gemini.mrs`
- Clash Providers：`snippets/clash-rule-providers.yaml`
- Clash Rules：`snippets/clash-rules.yaml`
- Bettbox JS 覆写：[bettbox.override.js](https://anfeng-crystal.github.io/proxy-rules-dist/overrides/bettbox.override.js)
- Clash Party JS 覆写：`https://anfeng-crystal.github.io/proxy-rules-dist/overrides/clash-party.override.js`
- Clash Verge Rev JS 覆写：`https://anfeng-crystal.github.io/proxy-rules-dist/overrides/clash-verge-rev.override.js`
- 旧版共用覆写地址 `clash-party-verge-rev.override.js` 暂作兼容入口，新安装使用上面的客户端专用地址。
- Mihomo MRS Providers：`snippets/mihomo-mrs-rule-providers.yaml`
- Mihomo MRS Rules：`snippets/mihomo-mrs-rules.yaml`
- QuanX 完整模板：`snippets/quanx-policy-groups.full.conf`
- Loon 完整模板：`snippets/loon-policy-groups.full.conf`
- Clash Party / Clash Verge Rev 模板：`snippets/mihomo-clash-party-verge-rev.template.yaml`
- Clash Party / Clash Verge Rev MRS 模板：`snippets/mihomo-mrs-clash-party-verge-rev.template.yaml`
- GitHub Releases：`https://github.com/anfeng-crystal/proxy-rules/releases`

## 如何使用

1. 先从公开主页打开对应客户端入口。
2. 按客户端导入远程规则片段。
3. 默认订阅已经是大规则聚合，不需要逐个订阅叶子分类。
4. 只想导入主流规则时，QuanX 使用 `snippets/quanx-mainstream-filter-remote.conf`，Loon 使用 `snippets/loon-mainstream-remote-rule.conf`。
5. QuanX 的完整模板使用 `snippets/quanx-policy-groups.full.conf`。
6. Loon 的完整模板使用 `snippets/loon-policy-groups.full.conf`。
7. Clash Party 在「覆写」页粘贴对应 JS 地址并导入，再到目标订阅的「编辑信息 → 覆写」选中脚本，保存并刷新订阅。`.js` 地址不是机场订阅；在浏览器打开会显示源码。Clash Verge Rev 使用上面的专用 JS 地址；需要 YAML 模板时使用 `snippets/mihomo-clash-party-verge-rev.template.yaml`。
8. 需要 Mihomo MRS 二进制规则时，使用 `snippets/mihomo-mrs-rule-providers.yaml`、`snippets/mihomo-mrs-rules.yaml` 或完整模板 `snippets/mihomo-mrs-clash-party-verge-rev.template.yaml`。
9. 图标订阅分别使用 `snippets/quanx-policy-icons.conf`、`snippets/loon-policy-icons.conf` 和 `snippets/clash-icon-urls.yaml`。

## 本地构建

此节仅适用于 `proxy-rules` 源仓。

```bash
PYTHONPATH=src python3 -m unittest discover -s tests
python3 -m compileall -q src tests
PYTHONPATH=src python3 -m ruleforge.cli build --offline --json
```

联网构建会按公开 Pages 地址刷新输出：

```bash
PYTHONPATH=src python3 -m ruleforge.cli build \
  --base-url https://anfeng-crystal.github.io/proxy-rules-dist \
  --json
```

## 目录结构

此节仅适用于 `proxy-rules` 源仓。

```text
sources/
  catalog/              叶子分类、策略名和维护顺序。
  groups/               内部聚合和公开大规则桶。
  upstream/             远程上游来源。
overrides/
  *.json                手工规则、保护域名和固定例外。
src/ruleforge/
  build.py              构建编排。
  normalize.py          输入解析和归一化。
  emitters.py           QuanX、Loon、Clash 和 Mihomo 输出。
dist/
  quanx/                Quantumult X 规则。
  loon/                 Loon 规则。
  clash/                Clash classical rule-provider。
  mihomo/               Mihomo classical rule-provider。
  mihomo-mrs/           Mihomo domain MRS 二进制 rule-provider。
  icons/                图标清单、SVG 资源和来源索引。
snippets/
  *.conf, *.yaml        客户端订阅片段和策略组模板。
site/
  src/pages/index.astro Astro 发布页入口。
  public/               静态资源。
```

## 注意事项

- `dist/` 是构建产物，不建议手工编辑。
- 保护域名和误杀修正优先放到 `overrides/exceptions.json`。
- 新服务先建叶子分类，再放入对应公开大规则桶；默认发布层不暴露维护层分类。
- 日常订阅使用 Pages 固定地址；需要复核或回滚时再查对应发布快照。
- `dist/quanx`、`dist/loon`、`dist/clash`、`dist/mihomo` 和 `dist/mihomo-mrs` 只发布公开 allowlist 文件。
- Mihomo MRS 文件只承载 `domain` 行为可表达的域名规则；`DOMAIN-KEYWORD`、`USER-AGENT`、`IP-CIDR`、`GEOIP` 等 classical 规则会在 MRS rules 片段和完整模板中补到对应 `RULE-SET` 前面。


## 官方 SFA 与 sing-box

- 公开 source JSON 规则目录：`https://anfeng-crystal.github.io/proxy-rules-dist/sing-box/`
- 无凭据占位模板：`sing-box/sfa-template.json`；本地生成器：`sing-box/generate_sfa.py`；操作说明：`sing-box/README.txt`
- SFA 专用导出保留 39 类，移除 NetworkTest；SpeedTest 默认启用。其他客户端分类不受影响。
- 每类 `sing-box/<ID>/<ID>.json` 是路由规则，`<ID>.dns.json` 是纯域名 DNS 规则；格式为 sing-box source JSON，不是 SRS。无法等价表达的条目写入 `sing-box/conversion-report.json`。
- 使用原生 `selector` 和 `urltest`，不模拟有序故障转移。官方 SFA 导入的是完整配置，单个规则集 URL 不是完整配置 URL。
- 使用你的原生 sing-box 节点 JSON 在本地生成完整配置：

```bash
python3 generate_sfa.py subscription.json sfa.json --rule-base https://anfeng-crystal.github.io/proxy-rules-dist/sing-box
sing-box check -c sfa.json
```

模板只含 `.invalid` 假节点，不能直接连接。真实订阅与生成的完整配置必须私有保存，不可提交到公开规则仓库。规则集可以独立自动更新；本地节点列表不会自动更新。目标内核为 1.14.2，Android 实际连通仍需在设备上验证。
