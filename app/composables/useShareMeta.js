/**
 * 分享 SEO：统一生成 Open Graph / Twitter Card / canonical / JSON-LD。
 *
 * 微信、抖音、QQ、微博等 App 分享时读取的是页面 <meta> 标签，
 * 而不是 JS 弹层，因此服务端渲染出的 og:* 才是「分享显示图片和站点信息」的关键。
 *
 * 用法（任意页面）：
 *   useShareMeta(() => ({
 *     title: '品种名',
 *     description: '简介',
 *     image: coverUrl,
 *     type: 'article',
 *     publishedTime: iso,
 *     author: '园主'
 *   }))
 *
 * 不传参数时使用站点默认设置，布局里已调用一次作为全站兜底。
 */
export function useShareMeta(options) {
  const config = useRuntimeConfig()
  const { settings } = useSiteSettings()

  // 必须在 setup 阶段取 requestURL：useHead 的回调执行时已丢失 Nuxt 实例上下文，
  // 在其中调用 useRequestURL() 会抛错，导致 canonical 变成空 href。
  const requestURL = useRequestURL()

  const resolveOptions = () => {
    const value = typeof options === 'function' ? options() : unref(options)
    return value || {}
  }

  /** 站点根地址：优先环境变量，否则用当前请求的 origin（SSR 阶段即可拿到） */
  function siteOrigin() {
    const configured = String(config.public?.siteUrl || '').trim()
    if (configured) return configured.replace(/\/+$/, '')
    return requestURL.origin
  }

  /** 相对路径图片补全为绝对地址；微信/抖音要求 og:image 必须可绝对访问 */
  function absoluteImage(image, origin) {
    if (!image) return ''
    if (/^(https?:)?\/\//i.test(image)) return image
    if (!origin) return image
    return `${origin}${image.startsWith('/') ? '' : '/'}${image}`
  }

  /** canonical 地址：优先取传入 url，否则取当前路由（去掉 hash 与 query） */
  function pageUrl(origin, customUrl) {
    if (customUrl) return absoluteImage(customUrl, origin)
    return `${origin}${requestURL.pathname}`
  }

  useHead(() => {
    const data = resolveOptions()
    const site = settings.value || {}
    const origin = siteOrigin()
    const siteName = site.siteName || config.public?.siteName || '蜀杨兰园'
    const finalTitle = data.title || site.seoTitle || siteName
    const finalDesc = data.description || site.seoDescription || ''
    const finalImage = absoluteImage(data.image || site.logo || '/logo.png', origin)
    const finalUrl = pageUrl(origin, data.url)
    const type = data.type || 'website'

    const meta = [
      { name: 'description', content: finalDesc },
      // Open Graph（微信 / 抖音 / QQ / 微博主要读取这一组）
      { property: 'og:site_name', content: siteName },
      { property: 'og:type', content: type },
      { property: 'og:title', content: finalTitle },
      { property: 'og:description', content: finalDesc },
      { property: 'og:url', content: finalUrl },
      { property: 'og:image', content: finalImage },
      { property: 'og:image:secure_url', content: finalImage },
      { property: 'og:image:alt', content: finalTitle },
      { property: 'og:locale', content: 'zh_CN' },
      // Twitter / X Card
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: finalTitle },
      { name: 'twitter:description', content: finalDesc },
      { name: 'twitter:image', content: finalImage }
    ]

    // 文章类补充发布时间与作者，利于资讯被识别为新闻
    if (data.publishedTime) {
      meta.push({ property: 'article:published_time', content: data.publishedTime })
      meta.push({ property: 'og:updated_time', content: data.publishedTime })
    }
    if (data.author) meta.push({ property: 'article:author', content: data.author })

    const link = [{ rel: 'canonical', href: finalUrl }]

    // JSON-LD 结构化数据：提升搜索引擎对站点/文章的理解
    const schema =
      data.schema ||
      (type === 'article'
        ? {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: finalTitle,
            description: finalDesc,
            image: finalImage,
            url: finalUrl,
            datePublished: data.publishedTime || undefined,
            author: data.author ? { '@type': 'Person', name: data.author } : undefined,
            publisher: { '@type': 'Organization', name: siteName }
          }
        : {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: siteName,
            description: finalDesc,
            url: origin,
            image: finalImage
          })

    return {
      meta,
      link,
      script: [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify(schema)
        }
      ]
    }
  })
}
