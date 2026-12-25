/**
 * 前台当前登录用户：统一 useAsyncData('auth-me') 的 handler 与选项，
 * 供页头、评论与各页面共享，避免重复调用触发 NUXT_E3004 警告。
 * 登录 / 登出后可通过 refreshNuxtData('auth-me') 刷新全部订阅处。
 */
export function useAuthMe() {
  const requestFetch = useRequestFetch()
  return useAsyncData(
    'auth-me',
    () => requestFetch('/api/auth/me'),
    { default: () => ({ user: null }) }
  )
}
