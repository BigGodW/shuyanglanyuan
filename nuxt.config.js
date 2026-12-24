import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  srcDir: 'app/',

  // 本机 3000 端口被其它软件占用（返回 403），开发端口固定为 3001
  devServer: { port: 3001 },

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()]
  },

  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'format-detection', content: 'telephone=no' }
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.ico' }]
    }
  },

  runtimeConfig: {
    db: {
      host: '',
      port: 5432,
      user: '',
      password: '',
      database: '',
      max: 10
    },
    qiniu: {
      accessKey: '',
      secretKey: '',
      bucket: '',
      domain: '',
      zone: 'z0'
    },
    admin: {
      username: '',
      password: ''
    },
    wechat: {
      appId: '',
      appSecret: ''
    },
    wechatMini: {
      appId: '',
      appSecret: ''
    },
    public: {
      siteName: '蜀杨兰园',
      // 分享卡片 / canonical 需要绝对地址。
      // EdgeOne 云函数回源时 useRequestURL() 会拿到内部域名，必须显式指定正式域名。
      // 构建期读取 NUXT_PUBLIC_SITE_URL，未设置时用正式域名兜底。
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://text.shuyanglanyuan.cn'
    }
  }
})
