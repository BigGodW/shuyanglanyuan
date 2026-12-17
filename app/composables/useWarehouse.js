/**
 * 仓库管理共享数据：总览统计、大棚排位、品种下拉。
 * 四个子页面共用同一份 useState，切换 Tab 时刷新，避免各自重复维护基础数据。
 */
export function useWarehouse() {
  const requestFetch = useRequestFetch()
  const warehouse = useState('warehouse-overview', () => null)
  const pendingOverview = ref(false)
  const overviewError = ref('')

  async function loadOverview() {
    pendingOverview.value = true
    overviewError.value = ''
    try {
      warehouse.value = await requestFetch('/api/admin/warehouse/overview')
    } catch (e) {
      overviewError.value = e?.data?.message || '仓库数据加载失败'
    } finally {
      pendingOverview.value = false
    }
  }

  return {
    warehouse,
    pendingOverview,
    overviewError,
    loadOverview,
    overview: computed(() => warehouse.value?.overview || {}),
    greenhouses: computed(() => warehouse.value?.greenhouses || []),
    activeGreenhouses: computed(() => warehouse.value?.greenhouses?.filter((g) => g.status === 'active') || []),
    orchids: computed(() => warehouse.value?.orchids || [])
  }
}
