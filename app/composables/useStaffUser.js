/**
 * 后台当前登录人员（admin / editor），供布局与页面共享
 * 未登录时返回 null，由 admin-auth 中间件负责跳转登录页
 */
export function useStaffUser() {
  const requestFetch = useRequestFetch()

  return useAsyncData(
    'admin-me',
    async () => {
      try {
        const res = await requestFetch('/api/admin/me')
        return res?.user || null
      } catch {
        return null
      }
    },
    { default: () => null }
  )
}
