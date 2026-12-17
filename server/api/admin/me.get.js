export default defineEventHandler((event) => {
  const user = requireStaff(event)
  return { ok: true, user }
})
