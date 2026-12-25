/**
 * IP 实际定位：优先本地 ip2region 库（离线、快），本地无有效结果时回退在线 API。
 * 结果带内存缓存，避免运营概览高频刷新时重复查询。
 *
 * 返回结构：{ text, country, province, city, isp, source } 或 null（无效/内网 IP）。
 */
import { IP2Region } from 'ip2region/node'

const CACHE_TTL = 24 * 60 * 60 * 1000
const FAIL_TTL = 10 * 60 * 1000
const MAX_CACHE = 3000
const ONLINE_TIMEOUT = 6000

const cache = new Map()

// 本地库实例放在 globalThis，避免 Nitro 热更新时重复加载（约 11MB）。
const g = globalThis
let query = g.__ip2regionQuery
if (!query) {
  try {
    query = new IP2Region({ families: [4] })
    g.__ip2regionQuery = query
  } catch (e) {
    console.error('[ip-location] 本地 IP 库加载失败，将仅使用在线查询', e?.message || e)
  }
}

function isPrivateIpv4(ip) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip)
  if (!m) return false
  const a = Number(m[1])
  const b = Number(m[2])
  if (a === 10 || a === 127 || a === 0 || a >= 224) return true
  if (a === 192 && b === 168) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 169 && b === 254) return true
  return false
}

function normalize(ip) {
  const value = String(ip || '').trim()
  if (!value || value === 'unknown') return ''
  // ::ffff:1.2.3.4 形式映射到 IPv4
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(value)
  return mapped ? mapped[1] : value
}

function cleanPart(value) {
  if (!value) return ''
  const text = String(value).trim()
  return !text || text === '0' || /^reserved$/i.test(text) ? '' : text
}

function localLookup(ip) {
  if (!query) return null
  try {
    const r = query.lookup(ip)
    if (!r) return null
    const raw = r.extensions?.raw || {}
    const country = cleanPart(raw.country_name || r.country?.name)
    const province = cleanPart(raw.region_name || r.subdivisions?.[0]?.name)
    const city = cleanPart(raw.city_name || r.city?.name)
    const isp = cleanPart(raw.isp || r.isp)
    if (!country && !province && !city) return null
    return {
      country,
      province,
      city,
      isp,
      code: cleanPart(raw.country_code || r.country?.code),
      source: 'local'
    }
  } catch {
    return null
  }
}

async function onlineLookup(ip) {
  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?lang=zh-CN&fields=status,country,regionName,city,isp`,
      { signal: AbortSignal.timeout(ONLINE_TIMEOUT) }
    )
    if (!res.ok) return null
    const data = await res.json()
    if (data?.status !== 'success') return null
    const country = cleanPart(data.country)
    const province = cleanPart(data.regionName)
    const city = cleanPart(data.city)
    const isp = cleanPart(data.isp)
    if (!country && !province && !city) return null
    return { country, province, city, isp, code: '', source: 'online' }
  } catch {
    return null
  }
}

function formatText(loc) {
  if (!loc) return ''
  const parts = []
  // 国内展示省略“中国”前缀，直接省市
  if (loc.province) parts.push(loc.province)
  if (loc.city && loc.city !== loc.province) parts.push(loc.city)
  if (!parts.length && loc.country) parts.push(loc.country)
  if (loc.isp) parts.push(loc.isp)
  return parts.filter(Boolean).join(' · ')
}

function remember(key, value, ttl) {
  if (cache.size >= MAX_CACHE) {
    const first = cache.keys().next().value
    if (first !== undefined) cache.delete(first)
  }
  cache.set(key, { value, expire: Date.now() + ttl })
}

/**
 * 查询 IP 定位（异步）。本地库命中即返回，否则在线兜底；均失败返回 null。
 * @param {string} ip
 * @returns {Promise<object|null>}
 */
export async function lookupIpLocation(ip) {
  const address = normalize(ip)
  if (!address || isPrivateIpv4(address)) return null

  const cached = cache.get(address)
  if (cached && cached.expire > Date.now()) return cached.value

  let location = localLookup(address)
  // 本地库未命中，或命中但非中国（多为英文），走在线 API 获取中文省市
  if (!location || location.code !== 'CN') {
    const online = await onlineLookup(address)
    if (online) location = online
  }

  if (location) {
    location.text = formatText(location)
    remember(address, location, CACHE_TTL)
  } else {
    remember(address, null, FAIL_TTL)
  }
  return location
}

/** 批量查询，返回 { [ip]: location|null } */
export async function lookupIpLocations(ips) {
  const unique = [...new Set((ips || []).map(normalize).filter(Boolean))]
  const entries = await Promise.all(
    unique.map(async (ip) => [ip, await lookupIpLocation(ip)])
  )
  return Object.fromEntries(entries)
}

function shortRegion(name) {
  return String(name || '')
    .trim()
    .replace(/(自治区|特别行政区|自治州|地区|省|市|盟)$/, '')
    .replace(/(维吾尔|壮族|回族)$/, '')
    .trim()
}

/**
 * 根据 IP 生成匿名评论昵称：[地区]+兰友，如 四川兰友、北京兰友、美国兰友。
 * 无法定位时返回「兰友」。
 */
export async function anonymousCommentAuthor(ip) {
  const loc = await lookupIpLocation(ip)
  if (loc) {
    const region = shortRegion(loc.province) || shortRegion(loc.city)
    if (region) return `${region}兰友`
    if (loc.country && !/^(中国|china|cn)$/i.test(loc.country.trim())) {
      const country = shortRegion(loc.country)
      if (country) return `${country}兰友`
    }
  }
  return '兰友'
}
