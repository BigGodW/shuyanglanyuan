<script setup>
/**
 * 移动端底部导航栏。
 * 手机端是主要访问场景，底部常驻导航比汉堡菜单少一次点击，
 * 因此在 PC 端导航栏之外额外提供一条底部导航。
 * 仅移动端显示（外层 md:hidden），PC 端布局完全不变。
 *
 * 每一项都对应一个真实页面，避免出现「点了却没换页」的入口；
 * 登录 / 注册 / 退出 / 后台入口仍由顶栏的菜单按钮统一收纳。
 */
const route = useRoute()

const tabs = [
  { label: '首页', to: '/', icon: 'wap-home-o' },
  { label: '品种', to: '/products', icon: 'flower-o', match: ['/products', '/orchids'] },
  { label: '资讯', to: '/news', icon: 'newspaper-o' },
  { label: '联系', to: '/contact', icon: 'service-o' }
]

const isActive = (tab) => {
  if (!tab.match) return route.path === tab.to
  return tab.match.some((p) => route.path.startsWith(p))
}
</script>

<template>
  <nav
    class="mobile-tabbar md:hidden"
    aria-label="移动端主导航"
  >
    <div class="flex items-stretch">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        class="mobile-tabbar__item"
        :class="{ 'is-active': isActive(tab) }"
        :aria-current="isActive(tab) ? 'page' : undefined"
      >
        <span class="mobile-tabbar__icon">
          <van-icon :name="tab.icon" />
        </span>
        <span class="mobile-tabbar__label">{{ tab.label }}</span>
      </NuxtLink>
    </div>
  </nav>
</template>
