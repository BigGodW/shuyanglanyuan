/**
 * 七牛云配置自检：生成签名 → 上传探针文件 → 查询 → 删除
 * 运行：npm run qiniu:check
 */
import qiniu from 'qiniu'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const {
  NUXT_QINIU_ACCESS_KEY: ak,
  NUXT_QINIU_SECRET_KEY: sk,
  NUXT_QINIU_BUCKET: bucket,
  NUXT_QINIU_DOMAIN: domain,
  NUXT_QINIU_ZONE: zoneKey = 'z0'
} = process.env

if (!ak || !sk || !bucket || !domain) {
  console.error('[qiniu] .env 中缺少 NUXT_QINIU_* 配置')
  process.exit(1)
}

const zones = {
  z0: qiniu.zone.Zone_z0,
  z1: qiniu.zone.Zone_z1,
  z2: qiniu.zone.Zone_z2,
  na0: qiniu.zone.Zone_na0,
  as0: qiniu.zone.Zone_as0
}

const mac = new qiniu.auth.digest.Mac(ak, sk)
const config = new qiniu.conf.Config()
config.zone = zones[zoneKey] || zones.z0
config.useHttpsDomain = true

const key = `uploads/_probe/${Date.now()}-check.txt`
const tempFile = path.join(os.tmpdir(), `sym-qiniu-check-${Date.now()}.txt`)

try {
  await fs.writeFile(tempFile, `shuyanglanyuan qiniu check ${new Date().toISOString()}`)

  const putPolicy = new qiniu.rs.PutPolicy({ scope: `${bucket}:${key}`, expires: 600 })
  const token = putPolicy.uploadToken(mac)

  const uploader = new qiniu.resume_up.ResumeUploader(config)
  const res = await uploader.putFile(token, key, tempFile)
  console.log('[qiniu] 上传成功 key =', res.data.key, ' hash =', res.data.hash)

  const manager = new qiniu.rs.BucketManager(mac, config)
  const stored = await new Promise((resolve, reject) => {
    manager.stat(bucket, key, (err, body) => (err ? reject(err) : resolve(body)))
  })
  console.log('[qiniu] 空间内对象已确认，大小 =', stored.fsize, '字节')

  await new Promise((resolve, reject) => {
    manager.delete(bucket, key, (err, body, info) => {
      if (err) return reject(err)
      if (info.statusCode !== 200) return reject(new Error(`delete status ${info.statusCode}`))
      resolve()
    })
  })

  console.log(`[qiniu] 访问地址格式：https://${domain}/${key}`)
  console.log('[qiniu] 自检通过（探针文件已删除）')
} catch (error) {
  console.error('[qiniu] 自检失败：', error.message || error)
  process.exitCode = 1
} finally {
  await fs.unlink(tempFile).catch(() => {})
}
