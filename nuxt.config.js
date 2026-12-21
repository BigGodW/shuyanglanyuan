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
    public: {
      siteName: '蜀杨兰园',
      // 分享卡片 / canonical 需要绝对地址；部署时用 NUXT_SITE_URL 覆盖
      siteUrl: ''
    }
  }
})
