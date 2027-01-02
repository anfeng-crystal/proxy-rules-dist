const Compatible_With_Bettbox = {
  ruleOptionsEnable: true,
  // Bettbox >= v1.19.4: keep business switches on the main page.
  // Names must match ruleOptionsEnable keys; other switches use Other Settings.
  policyGroupOptions: [
    "Gemini", "AI", "YouTube", "Netflix", "DisneyPlus", "Google", "GitHub",
    "Microsoft", "Apple", "Telegram", "PayPal", "GlobalMedia", "GlobalSites", "Domestic",
  ],
};

// RuleForge Bettbox JavaScript override.
// Bettbox >= v1.18.8 visual options compatible.
// Keep actual subscription proxies and DNS in the client; rebuild groups, providers and rules.
// Chain proxy support is opt-in and disabled by default.
// Existing subscription chain dependencies are preserved automatically, even when chain mode is off.

// Revision 2026.10.01: Group Bettbox options and preserve NTP proxy dependencies.
// V7: Domestic is visible with DIRECT only; GEOIP,CN remains literal DIRECT.
// Bettbox visual switches. Bettbox will merge UI selections into this object before main() runs.
const ruleOptionsEnable = {
  Gemini: true,
  AI: true,
  YouTube: true,
  Netflix: true,
  DisneyPlus: true,
  Google: true,
  GitHub: true,
  Microsoft: true,
  Apple: true,
  Telegram: true,
  PayPal: true,
  GlobalMedia: true,
  GlobalSites: true,
  Domestic: true,

  // Infrastructure options
  规则集走代理: true,
  链式代理: false,
};

function main(config, profileName) {
  const RULE_BASE = "https://anfeng-crystal.github.io/proxy-rules-dist/clash";
  const RULE_INTERVAL = 86400;
  const DEFAULT_TEST_URL = "http://www.gstatic.com/generate_204";
  const TEST_INTERVAL = 600;
  const TEST_TOLERANCE = 50;

  const ORIGINAL_PROXY_GROUPS = Array.isArray(config["proxy-groups"])
    ? config["proxy-groups"].filter(group => group && typeof group === "object")
    : [];

  const TEST_URL = resolveTestUrl(ORIGINAL_PROXY_GROUPS);

  // Bettbox bundle merge adds "[ prefix ] - " after running the member script.
  // Consume exactly one prefix; don't retry matching against it on backtracking.
  const BUNDLE_PREFIX = "\\[ (?:(?! \\] - )[^\\r\\n])+ \\] - ";
  const BUNDLE_PREFIX_RE = new RegExp("^" + BUNDLE_PREFIX);
  const NODE_LABEL_START = "^(?:" + BUNDLE_PREFIX + "|(?!" + BUNDLE_PREFIX + "))";
  const COMMON_EXCLUDE = "(?i)" + NODE_LABEL_START +
    "(?:[\\s\\S]*(?:到期|剩余|流量|套餐|官网|网址|订阅|群组|客服|工单|更新|刷新|traffic|expire|expired|reset|remain|used|total|test|测试|试用|trial|direct|reject|广告|ads)|\\s*\\d+(\\.\\d+)?\\s*[kmgtpe](i?b)?\\s*(\\||/)\\s*\\d+(\\.\\d+)?\\s*[kmgtpe](i?b)?\\s*$)";

  // Naming convention for future inline landing/self-hosted nodes.
  // When the visual "链式代理" switch is enabled, inline nodes whose names match this
  // expression get dialer-proxy=🔗 链式中转 unless they already define dialer-proxy.
  const CHAIN_LANDING_NAME_RE = /(落地|landing|exit|自建)/i;
  const CHAIN_LANDING_MIHOMO_FILTER = NODE_LABEL_START + "[\\s\\S]*" + CHAIN_LANDING_NAME_RE.source;
  const isLandingNode = name => CHAIN_LANDING_NAME_RE.test(name.replace(BUNDLE_PREFIX_RE, ""));
  const CHAIN_GROUP = "🔗 链式中转";
  const CHAIN_UPSTREAM_AUTO = "🔗 上游自动";
  // Mark only dialers added by this script. Subscription-origin dialers
  // must still be collected and remapped if an original group name collides.
  const AUTO_CHAIN_NODES = new Set();

  const MICROSOFT_LOGIN_PROXY_RULES = [
    "DOMAIN,login.live.com,🚀 节点选择",
    "DOMAIN,logincdn.msauth.net,🚀 节点选择",
  ];

  function regionFilter(words, codes) {
    // The merge delimiter is also a boundary for a region code at label start.
    return "(?i)" + NODE_LABEL_START + "(?!.*" + CHAIN_LANDING_NAME_RE.source +
      ").*(?:" + words + "|(?:^|(?<= \\] - )|[^a-z])(?:" + codes + ")(?:$|[^a-z]))";
  }

  const REGION_CONFIGS = [
    ["🇭🇰 香港", "🇭🇰 香港节点", regionFilter("香港|港澳|港区|hong ?kong|hongkong|🇭🇰|港服|港线", "hkg|hk")],
    ["🇹🇼 台湾", "🇹🇼 台湾节点", regionFilter("台湾|臺灣|台灣|taiwan|taipei|台北|🇹🇼|formosa", "tw|tpe")],
    ["🇯🇵 日本", "🇯🇵 日本节点", regionFilter("日本|japan|tokyo|東京|osaka|大阪|🇯🇵", "jp|tyo|nrt|hnd")],
    ["🇸🇬 新加坡", "🇸🇬 新加坡节点", regionFilter("新加坡|singapore|狮城|獅城|星洲|🇸🇬", "sg|sin|sgp")],
    ["🇺🇸 美国", "🇺🇸 美国节点", regionFilter("美国|美國|united ?states|seattle|san ?jose|los ?angeles|new ?york|🇺🇸", "usa|us|lax|sfo|sea|nyc|jfk|ord|dfw|atl|sjc")],
  ];

  const RULE_BINDINGS = [
    ["Gemini", "🧠 Gemini"],
    ["AI", "🤖 AI"],
    ["YouTube", "📺 YouTube"],
    ["Netflix", "🎬 Netflix"],
    ["DisneyPlus", "🏰 DisneyPlus"],
    ["Google", "🇬 Google"],
    ["GitHub", "🐙 GitHub"],
    ["Microsoft", "🪟 Microsoft"],
    ["Apple", "🍎 Apple"],
    ["Telegram", "✈️ Telegram"],
    ["PayPal", "💳 PayPal"],
    ["GlobalMedia", "🎞️ 境外流媒体"],
    ["GlobalSites", "🌐 境外网站"],
    ["Domestic", "🇨🇳 国内应用"],
  ];

  const POLICY_GROUPS = [
    [
      "Gemini",
      "🧠 Gemini",
      ["🇺🇸 美国节点", "🚀 节点选择", "🇭🇰 香港节点", "🇯🇵 日本节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点", "DIRECT"],
    ],
    [
      "AI",
      "🤖 AI",
      ["🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇯🇵 日本节点", "🇭🇰 香港节点", "🚀 节点选择", "🇹🇼 台湾节点", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "YouTube",
      "📺 YouTube",
      ["🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🚀 节点选择", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "Netflix",
      "🎬 Netflix",
      ["🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🚀 节点选择", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "DisneyPlus",
      "🏰 DisneyPlus",
      ["🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🚀 节点选择", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "Google",
      "🇬 Google",
      ["🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🚀 节点选择", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "GitHub",
      "🐙 GitHub",
      ["🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🚀 节点选择", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "Microsoft",
      "🪟 Microsoft",
      ["DIRECT", "🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🚀 节点选择", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "Apple",
      "🍎 Apple",
      ["DIRECT", "🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🚀 节点选择", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "Telegram",
      "✈️ Telegram",
      ["🇸🇬 新加坡节点", "🇭🇰 香港节点", "🇺🇸 美国节点", "🇯🇵 日本节点", "🚀 节点选择", "🇹🇼 台湾节点", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "PayPal",
      "💳 PayPal",
      ["🇭🇰 香港节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇯🇵 日本节点", "🚀 节点选择", "🇹🇼 台湾节点", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "GlobalMedia",
      "🎞️ 境外流媒体",
      ["🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🚀 节点选择", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "GlobalSites",
      "🌐 境外网站",
      ["🚀 节点选择", "🇭🇰 香港节点", "🇯🇵 日本节点", "🇺🇸 美国节点", "🇸🇬 新加坡节点", "🇹🇼 台湾节点", "🇭🇰 香港自动", "🇯🇵 日本自动", "🇸🇬 新加坡自动", "🇹🇼 台湾自动", "🇺🇸 美国自动", "🇭🇰 香港故障转移", "🇯🇵 日本故障转移", "🇸🇬 新加坡故障转移", "🇹🇼 台湾故障转移", "🇺🇸 美国故障转移", "🌍 全部节点"],
    ],
    [
      "Domestic",
      "🇨🇳 国内应用",
      ["DIRECT"],
    ],
  ];

  if (isOptionEnabled("链式代理")) {
    applyChainDialerToInlineLandingNodes();
  }

  const retainedRuleProviders = [];
  config["rule-providers"] = buildProviders();
  config["proxy-groups"] = buildGroups();
  config.rules = buildRules();

  // Bettbox deduplicates member proxies by content (excluding name) after main().
  // Do not let an earlier usage notice consume a real connection's fingerprint.
  if (typeof BettboxContext === "undefined" || BettboxContext.isAggregation === true) {
    removeUnreferencedUsageNotices();
  }

  return config;

  function removeUnreferencedUsageNotices() {
    if (!Array.isArray(config.proxies)) return;

    // Match complete status labels with values, not arbitrary keywords in node names.
    const traffic = /^(?:剩余流量|流量剩余)\s*[:：]\s*\d+(?:\.\d+)?\s*(?:[KMGTPE]i?B|B)(?:\s*[/／]\s*\d+(?:\.\d+)?\s*(?:[KMGTPE]i?B|B))?$/i;
    const reset = /^(?:距离下次重置剩余|距下次重置剩余|下次重置剩余)\s*[:：]\s*\d+\s*(?:天|小时|分钟)$/;
    const expiry = /^(?:套餐到期|套餐到期时间|到期时间)\s*[:：]\s*\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/;

    const required = new Set();
    mapExternalProxyReferences(name => {
      required.add(name);
      return name;
    });
    for (const group of config["proxy-groups"]) {
      if (Array.isArray(group.proxies)) {
        for (const name of group.proxies) required.add(name);
      }
      if (typeof group["dialer-proxy"] === "string") required.add(group["dialer-proxy"]);
    }

    config.proxies = config.proxies.filter(proxy => {
      if (!proxy || typeof proxy.name !== "string" || required.has(proxy.name)) return true;
      const name = proxy.name.replace(BUNDLE_PREFIX_RE, "").trim();
      return !traffic.test(name) && !reset.test(name) && !expiry.test(name);
    });
  }

  function isOptionEnabled(name) {
    return ruleOptionsEnable[name] !== false;
  }

  function resolveTestUrl(groups) {
    const urlTestGroup = groups.find(group => group && group.type === "url-test" && isHttpUrl(group.url));
    if (urlTestGroup) return groupUrl(urlTestGroup);

    const failoverGroup = groups.find(
      group => group && (group.type === "fallback" || group.type === "load-balance") && isHttpUrl(group.url),
    );
    if (failoverGroup) return groupUrl(failoverGroup);

    return DEFAULT_TEST_URL;
  }

  function groupUrl(group) {
    return typeof group.url === "string" ? group.url.trim() : DEFAULT_TEST_URL;
  }

  function isHttpUrl(value) {
    return (
      typeof value === "string" &&
      /^https?:\/\/(?:\[[0-9a-f:.]+\]|[^@:\/\s?#]+)(?::\d{1,5})?(?:[\/?#]\S*)?$/i.test(value.trim())
    );
  }

  function selectGroup(name, proxies) {
    return { name, type: "select", proxies: unique(proxies) };
  }

  function allNodesGroup() {
    return {
      name: "🌍 全部节点",
      type: "select",
      "include-all": true,
      "exclude-filter": COMMON_EXCLUDE,
    };
  }

  function regionSelectGroup(mainName, baseName, filter) {
    return {
      name: mainName,
      type: "select",
      proxies: [`${baseName}自动`, `${baseName}故障转移`],
      "include-all": true,
      filter,
      "exclude-filter": COMMON_EXCLUDE,
    };
  }

  function autoTestGroup(name, filter) {
    const group = {
      name,
      type: "url-test",
      url: TEST_URL,
      interval: TEST_INTERVAL,
      tolerance: TEST_TOLERANCE,
      lazy: true,
      "include-all": true,
      "exclude-filter": COMMON_EXCLUDE,
    };
    if (filter) group.filter = filter;
    return group;
  }

  function fallbackGroup(name, filter) {
    const group = {
      name,
      type: "fallback",
      url: TEST_URL,
      interval: TEST_INTERVAL,
      lazy: true,
      "include-all": true,
      "exclude-filter": COMMON_EXCLUDE,
    };
    if (filter) group.filter = filter;
    return group;
  }

  // Only explicitly safe chain candidates; resolve transitive dialer paths.
  function collectSafeChainSources() {
    const inline = Array.isArray(config.proxies) ? config.proxies.filter(
      p => p && typeof p.name === "string",
    ) : [];
    const providers = config["proxy-providers"] && typeof config["proxy-providers"] === "object"
      ? config["proxy-providers"] : {};
    const entries = Object.entries(providers).filter(([, p]) => p && typeof p === "object");
    const originals = new Map(ORIGINAL_PROXY_GROUPS.map(g => [g.name, g]));
    const nodes = new Map(inline.map(p => [p.name, p]));
    for (const [, provider] of entries) {
      for (const p of Array.isArray(provider.payload) ? provider.payload : []) {
        if (p && typeof p.name === "string" && !nodes.has(p.name)) nodes.set(p.name, p);
      }
    }
    const generated = new Set([
      "🚀 节点选择", "🌍 全部节点", "🐟 漏网之鱼",
      ...POLICY_GROUPS.map(([, name]) => name),
      ...REGION_CONFIGS.flatMap(([base, main]) => [main, base + "自动", base + "故障转移"]),
    ]);
    const memo = new Map();
    function reachesChain(name, stack = new Set()) {
      if (typeof name !== "string" || !name) return false;
      // Original same-name groups are aliased by the preservation pass.
      if (name === CHAIN_GROUP || name === CHAIN_UPSTREAM_AUTO ||
          name.startsWith("🧩 机场·" + CHAIN_GROUP) ||
          name.startsWith("🧩 机场·" + CHAIN_UPSTREAM_AUTO)) return true;
      if (name === "DIRECT" || name === "REJECT" || name === "REJECT-DROP") return false;
      if (memo.has(name)) return memo.get(name);
      if (stack.has(name)) return true;
      stack.add(name);
      let unsafe = generated.has(name);
      const node = nodes.get(name);
      if (node && reachesChain(node["dialer-proxy"], stack)) unsafe = true;
      const group = originals.get(name);
      if (group) {
        if (reachesChain(group["dialer-proxy"], stack)) unsafe = true;
        if (Array.isArray(group.proxies) && group.proxies.some(p => reachesChain(p, stack))) unsafe = true;
        if (Array.isArray(group.use) && group.use.some(p => reachesChain(p, stack))) unsafe = true;
        if (group["include-all"] && inline.some(p => p["dialer-proxy"] === CHAIN_GROUP)) unsafe = true;
      }
      const provider = providers[name];
      if (provider && typeof provider === "object") {
        for (const ref of [provider.proxy, provider["dialer-proxy"], provider.override?.["dialer-proxy"]]) {
          if (reachesChain(ref, stack)) unsafe = true;
        }
        if (Array.isArray(provider.payload) && provider.payload.some(
          p => p && reachesChain(p["dialer-proxy"], stack),
        )) unsafe = true;
      }
      stack.delete(name);
      memo.set(name, unsafe);
      return unsafe;
    }
    const excluded = new RegExp(COMMON_EXCLUDE.replace(/^\(\?i\)/, ""), "i");
    const safeNodes = unique(inline.filter(p =>
      p.name !== CHAIN_GROUP && p.name !== CHAIN_UPSTREAM_AUTO &&
      !excluded.test(p.name) && !isLandingNode(p.name) &&
      !reachesChain(p.name)
    ).map(p => p.name));
    const safeProviders = entries.filter(([name]) => !reachesChain(name)).map(([name]) => name);
    return { nodes: safeNodes, providers: safeProviders };
  }

  function chainUpstreamAutoGroup(sources) {
    return {
      name: CHAIN_UPSTREAM_AUTO,
      type: "url-test",
      proxies: sources.nodes.length ? sources.nodes : (sources.providers.length ? [] : ["DIRECT"]),
      ...(sources.providers.length ? { use: sources.providers } : {}),
      url: TEST_URL,
      interval: TEST_INTERVAL,
      tolerance: TEST_TOLERANCE,
      lazy: true,
      hidden: true,
      "exclude-filter": COMMON_EXCLUDE + "|" + CHAIN_LANDING_MIHOMO_FILTER,
    };
  }

  function chainRelayGroup(sources) {
    return {
      name: CHAIN_GROUP,
      type: "select",
      proxies: unique([CHAIN_UPSTREAM_AUTO, ...sources.nodes, "DIRECT"]),
      ...(sources.providers.length ? { use: sources.providers } : {}),
      "exclude-filter": COMMON_EXCLUDE + "|" + CHAIN_LANDING_MIHOMO_FILTER,
    };
  }

  function orderedPolicyChoices(proxies) {
    const regionalMain = REGION_CONFIGS.map(([, mainName]) => mainName);
    const regionalAuto = REGION_CONFIGS.map(([baseName]) => `${baseName}自动`);
    const regionalFallback = REGION_CONFIGS.map(([baseName]) => `${baseName}故障转移`);
    const regional = new Set([...regionalMain, ...regionalAuto, ...regionalFallback]);
    return unique([
      proxies[0], // Keep the configured default, including DIRECT or 节点选择.
      ...regionalMain.filter(proxy => proxies.includes(proxy)),
      ...regionalAuto.filter(proxy => proxies.includes(proxy)),
      ...regionalFallback.filter(proxy => proxies.includes(proxy)),
      ...proxies.filter(proxy => !regional.has(proxy)),
    ]);
  }

  function buildGroups() {
    const regionMainNames = REGION_CONFIGS.map(([, mainName]) => mainName);
    const regionAutoNames = REGION_CONFIGS.map(([baseName]) => `${baseName}自动`);
    const regionFallbackNames = REGION_CONFIGS.map(([baseName]) => `${baseName}故障转移`);
    const groups = [];

    // 1. Regional manual groups: regional auto + failover + actual nodes.
    for (const [baseName, mainName, filter] of REGION_CONFIGS) {
      groups.push(regionSelectGroup(mainName, baseName, filter));
    }

    // 2. Business routing groups.
    for (const [optionName, name, proxies] of POLICY_GROUPS) {
      if (isOptionEnabled(optionName)) groups.push(selectGroup(name, orderedPolicyChoices(proxies)));
    }

    // 3. Regional auto groups.
    for (const [baseName, , filter] of REGION_CONFIGS) {
      groups.push(autoTestGroup(`${baseName}自动`, filter));
    }

    // 4. Regional failover groups.
    for (const [baseName, , filter] of REGION_CONFIGS) {
      groups.push(fallbackGroup(`${baseName}故障转移`, filter));
    }

    // 5. Helpers. No redundant global 自动选择/故障转移 groups.
    groups.push(
      selectGroup("🚀 节点选择", [
        ...regionMainNames,
        ...regionAutoNames,
        ...regionFallbackNames,
        "🌍 全部节点",
        "DIRECT",
      ]),
      allNodesGroup(),
    );

    if (isOptionEnabled("链式代理")) {
      const safeSources = collectSafeChainSources();
      groups.push(chainUpstreamAutoGroup(safeSources), chainRelayGroup(safeSources));
    }

    // Reserve the catch-all before aliasing subscription dependencies, but keep it last.
    const catchAll = selectGroup("🐟 漏网之鱼", [
      "🚀 节点选择",
      ...regionMainNames,
      ...regionAutoNames,
      ...regionFallbackNames,
      "🌍 全部节点",
      "DIRECT",
    ]);
    preserveRequiredOriginalGroups(groups, catchAll);
    groups.push(catchAll);

    return dedupeGroups(groups);
  }

  function preserveRequiredOriginalGroups(groups, catchAll) {
    if (!ORIGINAL_PROXY_GROUPS.length) return;

    const originalByName = new Map();
    for (const group of ORIGINAL_PROXY_GROUPS) {
      if (!group || typeof group.name !== "string" || !group.name) continue;
      if (!originalByName.has(group.name)) originalByName.set(group.name, group);
    }
    if (!originalByName.size) return;

    const generatedByName = new Map([...groups, catchAll].map(group => [group.name, group]));
    const required = new Set();
    const reusable = new Map();

    function isGeneratedGroup(name, visiting = new Set()) {
      if (reusable.has(name)) return reusable.get(name);
      const original = originalByName.get(name);
      if (!sameValue(original, generatedByName.get(name))) return false;
      if (visiting.has(name)) return true;
      visiting.add(name);
      const references = Array.isArray(original.proxies) ? [...original.proxies] : [];
      references.push(original["dialer-proxy"]);
      const matches = references.every(
        member => !originalByName.has(member) || isGeneratedGroup(member, visiting),
      );
      visiting.delete(name);
      reusable.set(name, matches);
      return matches;
    }

    function collect(name) {
      if (typeof name !== "string" || !originalByName.has(name) || required.has(name)) return;
      const group = originalByName.get(name);
      // Reuse our generated graph on repeat runs, but preserve subscription groups
      // if their contents or any original group they depend on differ.
      if (isGeneratedGroup(name)) return;
      required.add(name);
      if (Array.isArray(group.proxies)) {
        for (const member of group.proxies) collect(member);
      }
      collect(group["dialer-proxy"]);
    }

    mapExternalProxyReferences(name => {
      collect(name);
      return name;
    });

    if (!required.size) return;

    const generatedNames = new Set(generatedByName.keys());
    const inlineNames = Array.isArray(config.proxies)
      ? config.proxies.filter(proxy => proxy && typeof proxy.name === "string").map(proxy => proxy.name)
      : [];
    const reservedNames = new Set([...generatedNames, ...originalByName.keys(), ...inlineNames]);
    const aliasByName = new Map();

    for (const name of required) {
      if (!generatedNames.has(name)) {
        aliasByName.set(name, name);
        continue;
      }

      const base = `🧩 机场·${name}`;
      let alias = base;
      let index = 2;
      while (reservedNames.has(alias)) alias = `${base} ${index++}`;
      aliasByName.set(name, alias);
      reservedNames.add(alias);
    }

    function remap(name) {
      return typeof name === "string" && aliasByName.has(name) ? aliasByName.get(name) : name;
    }

    // Rewrite retained node, provider and DNS transport references together.
    mapExternalProxyReferences(remap);

    // Keep original ordering where possible, but only append groups in the dependency closure.
    for (const original of ORIGINAL_PROXY_GROUPS) {
      if (!original || typeof original.name !== "string" || !required.has(original.name)) continue;

      const cloned = deepClone(original);
      cloned.name = remap(original.name);

      if (Array.isArray(cloned.proxies)) {
        cloned.proxies = cloned.proxies.map(remap);
      }
      if (typeof cloned["dialer-proxy"] === "string") {
        cloned["dialer-proxy"] = remap(cloned["dialer-proxy"]);
      }

      groups.push(cloned);
    }
  }

  function sameValue(left, right) {
    if (left === right) return true;
    if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
    if (Array.isArray(left) !== Array.isArray(right)) return false;
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every(
      key => Object.prototype.hasOwnProperty.call(right, key) && sameValue(left[key], right[key]),
    );
  }

  // Visit only schema-defined references that survive this override.
  // The same visitor collects dependencies first, then rewrites aliases in place.
  function mapExternalProxyReferences(transform) {
    function field(object, key) {
      if (object && typeof object[key] === "string") object[key] = transform(object[key]);
    }
    if (Array.isArray(config.proxies)) {
      for (const proxy of config.proxies) {
        if (!AUTO_CHAIN_NODES.has(proxy)) field(proxy, "dialer-proxy");
      }
    }
    for (const provider of Object.values(config["proxy-providers"] || {})) {
      if (!provider || typeof provider !== "object") continue;
      field(provider, "proxy");
      field(provider, "dialer-proxy");
      field(provider.override, "dialer-proxy");
      if (Array.isArray(provider.payload)) {
        for (const proxy of provider.payload) field(proxy, "dialer-proxy");
      }
    }
    for (const provider of retainedRuleProviders) field(provider, "proxy");

    field(config.ntp, "dialer-proxy");

    const dns = config.dns;
    if (!dns || typeof dns !== "object") return;
    function server(value) {
      if (typeof value !== "string") return value;
      const hash = value.indexOf("#");
      if (hash < 0) return value;
      const raw = value.slice(hash + 1);
      let decoded;
      try { decoded = decodeURIComponent(raw); } catch (_) { return value; }
      const parts = decoded.split("&");
      // Mihomo uses the last bare fragment as the proxy/interface selector.
      let target = -1;
      for (let index = 0; index < parts.length; index++) {
        if (!parts[index].includes("=")) target = index;
      }
      if (target < 0) return value;
      const mapped = transform(parts[target]);
      if (mapped === parts[target]) return value;
      const rawParts = raw.split("&");
      const encoded = rawParts.length === parts.length
        ? rawParts
        : parts.map(part => encodeURIComponent(part).replace(/%3D/gi, "="));
      encoded[target] = encodeURIComponent(mapped);
      return value.slice(0, hash + 1) + encoded.join("&");
    }
    for (const key of ["nameserver", "fallback", "default-nameserver", "proxy-server-nameserver", "direct-nameserver"]) {
      if (Array.isArray(dns[key])) dns[key] = dns[key].map(server);
    }
    for (const key of ["nameserver-policy", "proxy-server-nameserver-policy"]) {
      const policy = dns[key];
      if (!policy || typeof policy !== "object") continue;
      for (const domain of Object.keys(policy)) {
        policy[domain] = Array.isArray(policy[domain]) ? policy[domain].map(server) : server(policy[domain]);
      }
    }
  }

  function mapRetainedRuleSetReferences(transform) {
    function expression(value) {
      if (typeof value !== "string") return value;
      return value.replace(/^(rule-set:)([^:]*)(.*)$/i, (_, prefix, names, suffix) => (
        prefix + names.split(",").map(transform).join(",") + suffix
      ));
    }
    function list(object, key, mapper) {
      if (object && Array.isArray(object[key])) object[key] = object[key].map(mapper);
    }
    const dns = config.dns;
    if (dns && typeof dns === "object") {
      for (const key of ["nameserver-policy", "proxy-server-nameserver-policy"]) {
        const policy = dns[key];
        if (!policy || typeof policy !== "object" || Array.isArray(policy)) continue;
        const rewritten = Object.create(null);
        for (const domain of Object.keys(policy)) rewritten[expression(domain)] = policy[domain];
        dns[key] = rewritten;
      }
      list(dns, "fake-ip-filter", value => {
        if (dns["fake-ip-filter-mode"] !== "rule" || typeof value !== "string") return expression(value);
        return value.replace(/^(\s*RULE-SET\s*,\s*)([^,]+)(.*)$/i, (match, prefix, name, suffix) => {
          const mapped = transform(name.trim());
          return mapped === name.trim() ? match : prefix + mapped + suffix;
        });
      });
    }
    for (const key of ["route-address-set", "route-exclude-address-set"]) list(config.tun, key, transform);
    for (const key of ["force-domain", "skip-domain", "skip-src-address", "skip-dst-address"]) {
      list(config.sniffer, key, expression);
    }
  }

  function preserveRequiredRuleProviders(providers) {
    const originals = config["rule-providers"];
    if (!originals || typeof originals !== "object") return;
    const required = new Set();
    mapRetainedRuleSetReferences(name => {
      if (Object.prototype.hasOwnProperty.call(originals, name)) required.add(name);
      return name;
    });
    const reserved = new Set([...Object.keys(providers), ...Object.keys(originals)]);
    const aliases = new Map();
    for (const name of required) {
      const original = originals[name];
      if (!original || typeof original !== "object") continue;
      let alias = name;
      if (Object.prototype.hasOwnProperty.call(providers, name) && !sameValue(original, providers[name])) {
        const base = `🧩 机场规则·${name}`;
        alias = base;
        let index = 2;
        while (reserved.has(alias)) alias = `${base} ${index++}`;
      }
      aliases.set(name, alias);
      reserved.add(alias);
      const cloned = deepClone(original);
      providers[alias] = cloned;
      retainedRuleProviders.push(cloned);
    }
    mapRetainedRuleSetReferences(name => aliases.has(name) ? aliases.get(name) : name);
  }

  function deepClone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function dedupeGroups(groups) {
    const seen = new Set();
    return groups.filter(group => {
      if (!group || typeof group.name !== "string" || !group.name) return false;
      if (seen.has(group.name)) return false;
      seen.add(group.name);
      return true;
    });
  }

  function buildProviders() {
    const providers = Object.create(null);
    const providerProxy = isOptionEnabled("规则集走代理") ? "🚀 节点选择" : "DIRECT";

    for (const [name] of RULE_BINDINGS) {
      if (!isOptionEnabled(name)) continue;
      providers[name] = {
        type: "http",
        behavior: "classical",
        format: "yaml",
        path: `./rule-providers/anfeng_${name}.yaml`,
        url: `${RULE_BASE}/${name}/${name}.yaml`,
        interval: RULE_INTERVAL,
        proxy: providerProxy,
      };
    }
    const generated = Object.entries(providers);
    preserveRequiredRuleProviders(providers);

    // Retained file/HTTP sources keep their paths. Move only generated HTTP caches
    // when a retained source would otherwise share and overwrite the same file.
    function pathKey(value) {
      if (typeof value !== "string") return "";
      const parts = [];
      for (const part of value.replace(/\\/g, "/").split("/")) {
        if (part === ".") continue;
        if (part === ".." && parts.length && parts[parts.length - 1] !== "..") parts.pop();
        else parts.push(part);
      }
      return parts.join("/").toLowerCase();
    }
    const occupied = new Set([
      ...retainedRuleProviders,
      ...Object.values(config["proxy-providers"] || {}),
    ].filter(provider => provider && typeof provider.path === "string").map(provider => pathKey(provider.path)));
    for (const [name, provider] of generated) {
      if (providers[name] !== provider) continue;
      const base = `./rule-providers/anfeng_${name}_ruleforge`;
      let index = 2;
      let candidate = provider.path;
      if (occupied.has(pathKey(candidate))) candidate = `${base}.yaml`;
      while (occupied.has(pathKey(candidate))) candidate = `${base}_${index++}.yaml`;
      provider.path = candidate;
      occupied.add(pathKey(candidate));
    }
    return providers;
  }

  function buildRules() {
    const rules = ["GEOSITE,private,DIRECT", "GEOIP,private,DIRECT,no-resolve"];

    if (isOptionEnabled("Microsoft")) rules.push(...MICROSOFT_LOGIN_PROXY_RULES);

    for (const [name, policy] of RULE_BINDINGS) {
      if (isOptionEnabled(name)) rules.push(`RULE-SET,${name},${policy}`);
    }

    // Keep CN IP as a literal direct fallback; do not route it through the
    // visible Domestic policy group.
    rules.push("GEOIP,CN,DIRECT,no-resolve");

    rules.push("MATCH,🐟 漏网之鱼");
    return rules;
  }

  function applyChainDialerToInlineLandingNodes() {
    if (!Array.isArray(config.proxies)) return;

    for (const proxy of config.proxies) {
      if (!proxy || typeof proxy !== "object") continue;
      if (typeof proxy.name !== "string" || !isLandingNode(proxy.name)) continue;
      if (proxy.type === "direct" || proxy.type === "reject") continue;

      // Respect subscription/custom definitions that already specify their own chain.
      if (!proxy["dialer-proxy"]) {
        proxy["dialer-proxy"] = CHAIN_GROUP;
        AUTO_CHAIN_NODES.add(proxy);
      }
    }
  }

  function unique(values) {
    return Array.from(new Set(values.filter(value => typeof value !== "undefined" && value !== null && value !== "")));
  }
}

