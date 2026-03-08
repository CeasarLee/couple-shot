import TRTCHelper from '../../utils/trtc-helper'
import SignalManager from '../../utils/signal'

Page({
  data: {
    roomId: 0,
    statusBarHeight: 44,
    pusher: {},
    playerList: [],
    connectionStatus: 'connecting', // connecting | waiting | connected | error
    statusText: '连接中...',
    flashOn: false,
    showFlash: false,
    showRemoteToast: false,
  },

  onLoad(options) {
    const sysInfo = wx.getSystemInfoSync()
    this.setData({
      roomId: parseInt(options.roomId, 10),
      statusBarHeight: sysInfo.statusBarHeight || 44,
    })

    this.trtcHelper = null
    this.signalManager = new SignalManager()
    this._requestPermissions().then(() => this._initRoom())
  },

  onUnload() {
    this.signalManager.stopWatching()
    this.signalManager.cleanUp(this.data.roomId)
    if (this.trtcHelper) {
      this.trtcHelper.destroy()
    }
  },

  async _requestPermissions() {
    try {
      await wx.authorize({ scope: 'scope.camera' })
    } catch (e) {
      wx.showModal({
        title: '需要相机权限',
        content: '请在设置中允许使用相机',
        success: (res) => { if (res.confirm) wx.openSetting() },
      })
      throw new Error('Camera permission denied')
    }
    try {
      await wx.authorize({ scope: 'scope.writePhotosAlbum' })
    } catch (e) {
      // Non-critical: snapshot can still work, just might prompt later
    }
  },

  async _initRoom() {
    try {
      const userId = `photographer_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      const sigRes = await wx.cloud.callFunction({
        name: 'genUserSig',
        data: { userId },
      })

      if (!sigRes.result.success) {
        this.setData({ connectionStatus: 'error', statusText: sigRes.result.message })
        return
      }

      const { userSig, sdkAppID } = sigRes.result

      this.trtcHelper = new TRTCHelper(this)
      this.trtcHelper.bindEvents({
        onLocalJoin: this._onLocalJoin.bind(this),
        onLocalLeave: this._onLocalLeave.bind(this),
        onRemoteUserJoin: this._onRemoteUserJoin.bind(this),
        onRemoteUserLeave: this._onRemoteUserLeave.bind(this),
        onError: this._onError.bind(this),
      })

      const pusherConfig = this.trtcHelper.enterRoom({
        sdkAppID,
        userID: userId,
        userSig,
        roomID: this.data.roomId,
        enableCamera: true,
        enableMic: false,
      })

      this.setData({ pusher: pusherConfig }, () => {
        this.trtcHelper.startPush()
      })
    } catch (err) {
      console.error('Init room error:', err)
      this.setData({ connectionStatus: 'error', statusText: '连接失败' })
    }
  },

  _onLocalJoin() {
    this.setData({ connectionStatus: 'waiting', statusText: '等待指导方加入...' })
    this.signalManager.startWatching(this.data.roomId, 'capture', (signal) => {
      this._handleRemoteCapture(signal)
    })
  },

  _onLocalLeave() {
    this.setData({ connectionStatus: 'connecting', statusText: '已断开' })
  },

  _onRemoteUserJoin(event) {
    this.setData({
      connectionStatus: 'connected',
      statusText: '已连接',
      playerList: event.data.playerList,
    })
    wx.vibrateShort({ type: 'light' })
  },

  _onRemoteUserLeave(event) {
    this.setData({
      connectionStatus: 'waiting',
      statusText: '指导方已离开，等待重新连接...',
      playerList: event.data.playerList,
    })
  },

  _onError(event) {
    console.error('TRTC error:', event)
    this.setData({ connectionStatus: 'error', statusText: '连接出错' })
  },

  async _handleRemoteCapture() {
    wx.vibrateShort({ type: 'heavy' })
    this.setData({ showRemoteToast: true })

    await this._doCapture()

    setTimeout(() => {
      this.setData({ showRemoteToast: false })
    }, 2000)
  },

  async _doCapture() {
    this.setData({ showFlash: true })
    setTimeout(() => this.setData({ showFlash: false }), 200)

    try {
      this.trtcHelper.snapshot()
      this.signalManager.sendCaptureResult(this.data.roomId, true)
      wx.showToast({ title: '已保存到相册', icon: 'success', duration: 1500 })
    } catch (err) {
      console.error('Capture error:', err)
      this.signalManager.sendCaptureResult(this.data.roomId, false)
      wx.showToast({ title: '拍照失败', icon: 'none' })
    }
  },

  onManualCapture() {
    this._doCapture()
  },

  onSwitchCamera() {
    if (this.trtcHelper) {
      this.trtcHelper.switchCamera()
    }
  },

  onToggleFlashlight() {
    const flashOn = !this.data.flashOn
    if (this.trtcHelper) {
      this.setData({
        flashOn,
        pusher: this.trtcHelper.setPusherAttributes({
          enableTorch: flashOn,
        }),
      })
    }
  },

  onBack() {
    wx.navigateBack()
  },

  // --- TRTC WXML event handler proxies ---
  _pusherStateChangeHandler(event) {
    if (this.trtcHelper) this.trtcHelper.pusherStateChangeHandler(event)
  },
  _pusherNetStatusHandler(event) {
    if (this.trtcHelper) this.trtcHelper.pusherNetStatusHandler(event)
  },
  _pusherErrorHandler(event) {
    if (this.trtcHelper) this.trtcHelper.pusherErrorHandler(event)
  },
})
