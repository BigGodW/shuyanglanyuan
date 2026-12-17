import qiniu from 'qiniu'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

export const QINIU_UPLOAD_HOST = 'https://upload.qiniup.com'

const ZONES = {
  z0: 'Zone_z0', // 华东
  z1: 'Zone_z1', // 华北
  z2: 'Zone_z2', // 华南
  na0: 'Zone_na0', // 北美
  as0: 'Zone_as0' // 新加坡
}

export function getQiniuConfig() {
  return useRuntimeConfig().qiniu
}

export function isQiniuConfigured() {
  const cfg = getQiniuConfig()
  return Boolean(cfg.accessKey && cfg.secretKey && cfg.bucket && cfg.domain)
}

function mac() {
  const cfg = getQiniuConfig()
  return new qiniu.auth.digest.Mac(cfg.accessKey, cfg.secretKey)
}

function bucketManager() {
  return new qiniu.rs.BucketManager(mac(), uploadConfig())
}

function uploadConfig() {
  const cfg = getQiniuConfig()
  const config = new qiniu.conf.Config()
  config.zone = qiniu.zone[ZONES[cfg.zone] || ZONES.z0]
  config.useHttpsDomain = true
  return config
}

/** 目录前缀统一成 a/b/ 形式（七牛没有真实目录，用 key 前缀模拟） */
export function normalizeMediaPrefix(prefix) {
  const clean = String(prefix || '').trim().replace(/^\/+/, '')
  if (!clean) return ''
  return clean.endsWith('/') ? clean : `${clean}/`
}

/** 生成公共资源访问地址 */
export function qiniuPublicUrl(key) {
  const cfg = getQiniuConfig()
  const domain = String(cfg.domain).replace(/^https?:\/\//, '').replace(/\/+$/, '')
  return `https://${domain}/${key}`
}

/** 缩略图地址：走七牛 imageView2，按需拉取小图节省流量 */
export function qiniuThumbUrl(key, width = 320) {
  return `${qiniuPublicUrl(key)}?imageView2/2/w/${width}/format/webp`
}

/** 生成浏览器直传凭证（客户端拿到后直接 POST 到 QINIU_UPLOAD_HOST） */
export function createUploadToken(key, expires = 3600) {
  const cfg = getQiniuConfig()
  const putPolicy = new qiniu.rs.PutPolicy({
    scope: `${cfg.bucket}:${key}`,
    expires
  })
  return putPolicy.uploadToken(mac())
}

/**
 * 服务端上传：支持本地文件路径或 Buffer
 * 用于后台批量导入 / 七牛连通性自检等场景
 */
export async function uploadToQiniu(key, localFileOrBuffer) {
  const uploader = new qiniu.resume_up.ResumeUploader(uploadConfig())
  const token = createUploadToken(key)

  const isBuffer = Buffer.isBuffer(localFileOrBuffer)
  const tempFile = isBuffer
    ? path.join(os.tmpdir(), `sym-upload-${randomUUID()}`)
    : localFileOrBuffer

  if (isBuffer) await fs.writeFile(tempFile, localFileOrBuffer)

  try {
    const res = await uploader.putFile(token, key, tempFile)
    return {
      key: res.data.key,
      hash: res.data.hash,
      url: qiniuPublicUrl(res.data.key)
    }
  } finally {
    if (isBuffer) await fs.unlink(tempFile).catch(() => {})
  }
}

/** 删除空间中的对象 */
export function deleteQiniuObject(key) {
  const cfg = getQiniuConfig()

  return new Promise((resolve, reject) => {
    bucketManager().delete(cfg.bucket, key, (err, body, info) => {
      if (err) return reject(err)
      if (info.statusCode === 200) return resolve(true)
      reject(new Error(`删除失败 status=${info.statusCode} body=${JSON.stringify(body)}`))
    })
  })
}

/** 查询对象元信息（用于存在性校验），对象不存在时返回 null */
export function statQiniuObject(key) {
  const cfg = getQiniuConfig()

  return new Promise((resolve, reject) => {
    bucketManager().stat(cfg.bucket, key, (err, body, info) => {
      if (err) return reject(err)
      if (info.statusCode === 200) return resolve(body)
      if (info.statusCode === 612) return resolve(null) // 612 = 文件不存在
      reject(new Error(`stat 失败 status=${info.statusCode}`))
    })
  })
}

/**
 * 批量删除空间中的对象
 * 七牛单次 /batch 最多 1000 条操作，调用方需自行按 1000 分批
 */
export function batchDeleteQiniuObjects(bucket, keys) {
  return new Promise((resolve, reject) => {
    if (!keys || !keys.length) return resolve([])
    const ops = keys.map((key) => qiniu.rs.deleteOp(bucket, key))
    bucketManager().batch(ops, (err, body, info) => {
      if (err) return reject(err)
      if (info && info.statusCode !== 200) {
        return reject(new Error(`批量删除失败 status=${info.statusCode}`))
      }
      resolve(Array.isArray(body) ? body : [])
    })
  })
}

/**
 * 按前缀列目录（delimiter 为 '/'，返回子目录 commonPrefixes 与当前层文件 items）
 */
export function listQiniuObjects(prefix, { delimiter = '/', limit = 500, marker = '' } = {}) {
  const cfg = getQiniuConfig()

  return new Promise((resolve, reject) => {
    bucketManager().listPrefix(
      cfg.bucket,
      { prefix, delimiter, limit, marker },
      (err, body, info) => {
        if (err) return reject(err)
        if (info.statusCode !== 200) {
          return reject(new Error(`列目录失败 status=${info.statusCode}`))
        }
        resolve(body)
      }
    )
  })
}

/** 循环拉取某个前缀下的全部对象（用于文件夹重命名 / 删除等全量操作） */
export async function listAllQiniuObjects(prefix, opts = {}) {
  const items = []
  const commonPrefixes = []
  let marker = ''

  do {
    const data = await listQiniuObjects(prefix, { ...opts, marker })
    if (Array.isArray(data.items)) items.push(...data.items)
    if (Array.isArray(data.commonPrefixes)) commonPrefixes.push(...data.commonPrefixes)
    marker = data.marker || ''
  } while (marker)

  return { items, commonPrefixes }
}

/** 批量移动对象：pairs = [[srcKey, destKey], ...] */
export function batchMoveQiniuObjects(bucket, pairs) {
  return new Promise((resolve, reject) => {
    if (!pairs?.length) return resolve([])
    const ops = pairs.map(([src, dest]) => qiniu.rs.moveOp(bucket, src, bucket, dest))
    bucketManager().batch(ops, (err, body, info) => {
      if (err) return reject(err)
      if (info && info.statusCode !== 200) {
        return reject(new Error(`批量移动失败 status=${info.statusCode}`))
      }
      resolve(Array.isArray(body) ? body : [])
    })
  })
}

