/** 当前登录用户（未登录返回 user: null，供前台/后台共用） */
export default defineEventHandler((event) => {
  return { user: currentUser(event) }
})
