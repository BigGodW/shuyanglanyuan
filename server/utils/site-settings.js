/**
 * 站点设置：默认值与读写工具（Nitro 自动导入）。
 * 全站可编辑信息集中存于 sym_site_settings 的 'site' 键（jsonb）。
 */

export const SITE_SETTINGS_KEY = 'site'

export const THEMES = {
  'empty-valley': {
    name: '空谷幽兰',
    desc: '青绿雅致 · 默认主题',
    swatches: ['#3c6a50', '#c9a45c', '#faf8f3']
  },
  'ink-fragrance': {
    name: '墨韵兰香',
    desc: '水墨黑金 · 沉稳大气',
    swatches: ['#2b2b2f', '#b08d4f', '#f5f2ea']
  },
  'pure-heart': {
    name: '素心雅集',
    desc: '暖米素雅 · 温润含蓄',
    swatches: ['#7a6a58', '#b98a5a', '#faf6ef']
  }
}

/** 默认站点配置——同时作为前台兜底和后台表单初始值 */
export function defaultSiteSettings() {
  return {
    // 基本信息
    siteName: '蜀杨兰园',
    nameEn: 'SHU YANG LAN YUAN',
    slogan: '蜀中兰韵 · 一叶知春',
    logo: '/logo.png',
    favicon: '/favicon.ico',
    seoTitle: '蜀杨兰园 · 蜀中兰韵，一叶知春',
    seoDescription: '蜀杨兰园坐落于四川，专注国兰引种、培育与兰文化传播，愿以一园兰草，与爱兰之人共享四时花信。',
    // ICP 备案号（显示在页脚，需可后台修改）
    icp: '蜀ICP备2026074663号',
    // 主题
    theme: 'empty-valley',
    // 首页
    hero: {
      eyebrow: 'SHUYANG ORCHID GARDEN',
      title: '蜀中兰韵',
      titleAccent: '一叶知春',
      desc: '蜀杨兰园坐落于四川，专注于国兰的引种、培育与文化传播。愿以一园兰草，与爱兰之人共享四时花信。',
      image: 'https://img.shuyanglanyuan.cn/uploads/web/1797489617269-169b06dc.webp',
      primaryText: '浏览兰花品种',
      primaryTo: '/products',
      secondaryText: '联系园主',
      secondaryTo: '/contact'
    },
    // 首页推荐展示数量（推荐优先，按此数量截取）
    homepage: {
      featuredOrchids: 4,
      featuredNews: 3
    },
    // 首页轮播图：后台按顺序维护，status 为 disabled 时前台不展示
    banners: [],
    features: [
      { title: '国兰培育', desc: '春兰、蕙兰、建兰、寒兰等传统名品的引种与驯化。', icon: 'flower-o' },
      { title: '兰文化传播', desc: '兰展、雅集、线上课堂，让更多人读懂一株兰。', icon: 'bookmark-o' },
      { title: '园主服务', desc: '选苗咨询、养护指导、售后期跟踪的一对一服务。', icon: 'service-o' }
    ],
    intro: {
      title: '走进兰园',
      desc: '一园兰草，四时花信。以兰会友，静候知音。'
    },
    // 关于
    about: {
      eyebrow: 'ABOUT US',
      title: '兰园故事',
      desc: '一方兰园，二十年光阴。这里记录蜀杨兰园与兰草相伴的来时路。',
      story: [
        '蜀杨兰园以国兰栽培为主业，兼顾兰文化推广。园内现有春兰、蕙兰、建兰、寒兰等多个品类，从引种、翻盆、控水到花期管理，均遵循传统经验并结合本地气候逐步调整。',
        '以兰为媒，以文化为魂。我们愿与每一位爱兰之人，共赴这场跨越四时的清雅之约。'
      ],
      milestones: [
        { year: '2004', text: '于自家小院引种第一批春兰，兰园雏形初现。' },
        { year: '2012', text: '建成第一座标准化兰棚，开始系统化培育蕙兰。' },
        { year: '2019', text: '发起本地兰友雅集，连续多年参与区域性兰展。' },
        { year: '现在', text: '线上展示与兰文化传播同步推进，期待与更多知音相遇。' }
      ],
      info: [
        { label: '所在地', value: '四川' },
        { label: '主营', value: '国兰培育' },
        { label: '开放方式', value: '预约参观' }
      ]
    },
    // 品种列表页（pageSize 为官网与小程序每次加载的条数，1~50）
    products: {
      eyebrow: 'ORCHID VARIETIES',
      title: '兰花品种',
      desc: '按兰种分类与花型类型浏览兰园在售与珍藏品种。',
      pageSize: 6
    },
    // 资讯列表页（pageSize 为官网与小程序每次加载的条数，1~50）
    news: {
      eyebrow: 'NEWS',
      title: '资讯动态',
      desc: '花期播报、养护札记与兰界见闻。',
      pageSize: 6
    },
    // 文章评论：reviewEnabled 为 true 时新评论需后台审核，false 时发布后立即公开
    // pageSize 为前台每次加载的顶层评论条数（点击「加载更多」再取下一批）
    comments: {
      reviewEnabled: true,
      pageSize: 5
    },
    // 登录页
    login: {
      welcome: '欢迎回到兰园',
      desc: '登录以管理您的兰园账户',
      seal: '兰'
    },
    // 联系
    contact: {
      eyebrow: 'CONTACT',
      title: '联系我们',
      desc: '参观、选苗或合作，欢迎留下联系方式，我们静候知音。',
      address: '四川省 · 蜀杨兰园',
      phone: '17323131723',
      showPhoneContact: true,
      email: '待补充',
      wechat: '',
      visitNote: '请提前预约',
      notice: '欢迎留言，园主会尽快查看并回复；如需即时沟通请直接电话联系。',
      // 高德地图 POI 定位（iframe 嵌入 + 点击导航），来源于高德地图 POI 分享嵌入代码
      amapPoiId: 'B0M6OHKZZ1',
      amapName: '蜀杨兰园大自然兰花种植基地',
      amapAddress: '上河院子北150米',
      longitude: '103.829083',
      latitude: '30.819559'
    },
    // 页脚
    footer: {
      slogan: '蜀中兰韵，一叶知春。专注国兰培育与兰文化传播，愿以一方兰园，静候知音。',
      image: 'https://img.shuyanglanyuan.cn/uploads/web/1797490089647-31693237.webp',
      copyright: '蜀杨兰园 · 保留所有权利'
    },
    // 微信小程序管理设置
    miniProgram: {
      name: '蜀杨兰园',
      intro: '微信一键登录，浏览兰花品种与园区资讯；编辑 / 管理员绑定官网账号后可查看库存等内部数据。',
      shareTitle: '蜀杨兰园 · 蜀中兰韵，一叶知春',
      notice: '',
      wechatLoginEnabled: true,
      showPhoneConsult: true,
      showStock: true,
      contactTip: ''
    }
  }
}

/** 深合并：用已保存配置覆盖默认值，保证新增字段有兜底 */
function deepMerge(base, extra) {
  if (!extra || typeof extra !== 'object' || Array.isArray(extra)) return base
  const out = { ...base }
  for (const key of Object.keys(extra)) {
    const value = extra[key]
    if (value && typeof value === 'object' && !Array.isArray(value) && base[key] && typeof base[key] === 'object' && !Array.isArray(base[key])) {
      out[key] = deepMerge(base[key], value)
    } else if (value !== undefined) {
      out[key] = value
    }
  }
  return out
}

export async function getSiteSettings() {
  const { rows } = await dbQuery(
    'select value from sym_site_settings where key = $1',
    [SITE_SETTINGS_KEY]
  )
  const saved = { ...(rows[0]?.value || {}) }
  // 兼容旧结构：{ name, slogan } -> { siteName, slogan }
  if (saved.name && !saved.siteName) saved.siteName = saved.name
  const defaults = defaultSiteSettings()
  // 兼容旧版高德配置：历史保存的空 POI / 坐标字段回退到默认真实定位
  const savedContact = saved.contact && typeof saved.contact === 'object' ? saved.contact : {}
  for (const key of ['amapPoiId', 'amapName', 'amapAddress', 'longitude', 'latitude']) {
    if (!savedContact[key]) savedContact[key] = defaults.contact[key]
  }
  saved.contact = savedContact
  return deepMerge(defaults, saved)
}

export async function saveSiteSettings(value) {
  await dbQuery(
    `insert into sym_site_settings (key, value, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at`,
    [SITE_SETTINGS_KEY, JSON.stringify(value)]
  )
}
