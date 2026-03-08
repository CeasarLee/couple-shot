const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  let roomId
  let retries = 0
  const maxRetries = 5

  while (retries < maxRetries) {
    roomId = Math.floor(100000 + Math.random() * 900000)
    const existing = await db
      .collection('rooms')
      .where({ roomId, status: 'active' })
      .count()
    if (existing.total === 0) break
    retries++
  }

  if (retries >= maxRetries) {
    return { success: false, message: '创建房间失败，请重试' }
  }

  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000)

  await db.collection('rooms').add({
    data: {
      roomId,
      creatorId: OPENID,
      status: 'active',
      createdAt: db.serverDate(),
      expiresAt,
    },
  })

  return { success: true, roomId }
}
