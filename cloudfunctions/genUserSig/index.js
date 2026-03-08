const cloud = require('wx-server-sdk')
const TLSSigAPIv2 = require('tls-sig-api-v2')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// TODO: Replace with your actual TRTC credentials from https://console.cloud.tencent.com/trtc
const SDKAPPID = 0
const SECRETKEY = ''

exports.main = async (event, context) => {
  const { userId } = event

  if (!userId) {
    return { success: false, message: 'userId 不能为空' }
  }

  if (!SDKAPPID || !SECRETKEY) {
    return {
      success: false,
      message: 'TRTC 凭证未配置，请在云函数中设置 SDKAPPID 和 SECRETKEY',
    }
  }

  const api = new TLSSigAPIv2.Api(SDKAPPID, SECRETKEY)
  const userSig = api.genSig(userId, 86400)

  return {
    success: true,
    userSig,
    sdkAppID: SDKAPPID,
  }
}
