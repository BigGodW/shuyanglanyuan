import { defineNuxtPlugin } from '#app'
import Vant from 'vant'

/**
 * 全局注册 Vant 组件。
 * 后续若关注首屏体积，可改为按需引入（unplugin-vue-components + VantResolver）。
 */
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(Vant)
})
