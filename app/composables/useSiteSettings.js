/**
 * 站点设置：全局共享配置（前台所有页面读取）。
 * 首次从 /api/site 加载，主题通过 <html data-theme> 应用到整站。
 */
export function useSiteSettings() {
  const settings = useState('site-settings', () => null)

  async function load() {
    if (settings.value) return settings.value
    try {
      const data = await $fetch('/api/site')
      settings.value = data?.settings || {}
    } catch {
      settings.value = {}
    }
    return settings.value
  }

  function applyTheme() {
    if (import.meta.server) return
    const theme = settings.value?.theme || 'empty-valley'
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('site-theme', theme)
    } catch {}
  }

  return { settings, load, applyTheme }
}
