const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { roomId } = event
  const roomIdNum = parseInt(roomId, 10)

  if (!roomIdNum || roomIdNum < 100000 || roomIdNum > 999999) {
    return { success: false, message: '请输入有效的6位房间号' }
  }

  const result = await db
    .collection('rooms')
    .where({ roomId: roomIdNum, status: 'active' })
    .get()

  if (result.data.length === 0) {
    return { success: false, message: '房间不存在或已过期' }
  }

  const room = result.data[0]
  if (new Date() > new Date(room.expiresAt)) {
    await db
      .collection('rooms')
      .doc(room._id)
      .update({ data: { status: 'expired' } })
    return { success: false, message: '房间已过期，请让拍摄方重新创建' }
  }

  return { success: true, roomId: roomIdNum }
}
