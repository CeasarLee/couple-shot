import TRTCHelper from '../../utils/trtc-helper'
import SignalManager from '../../utils/signal'

Page({
  data: {
    roomId: 0,
    statusBarHeight: 44,
    pusher: {},
    playerList: [],
    connectionStatus: 'connecting',
    statusText: '连接中...',
    capturing: false,
    showResult: false,
    resultSuccess: false,
  },

  onLoad(options) {
    const sysInfo = wx.getSystemInfoSync()
    this.setData({
      roomId: parseInt(options.roomId, 10),
      statusBarHeight: sysInfo.statusBarHeight || 44,
    })

    this.trtcHelper = null
    this.signalManager = new SignalManager()
    this._initRoom()
  },

  onUnload() {
    this.signalManager.stopWatching()
    if (this.trtcHelper) {
      this.trtcHelper.destroy()
    }
  },

  async _initRoom() {
    try {
      const userId = `director_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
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
        onRemoteVideoAdd: this._onRemoteVideoAdd.bind(this),
        onRemoteVideoRemove: this._onRemoteVideoRemove.bind(this),
        onError: this._onError.bind(this),
      })

      // Director enters room without camera/mic
      const pusherConfig = this.trtcHelper.enterRoom({
        sdkAppID,
        userID: userId,
        userSig,
        roomID: this.data.roomId,
        enableCamera: false,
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
    this.setData({
      connectionStatus: 'waiting',
      statusText: '等待拍摄方开启相机...',
    })

    // Watch for capture results from photographer
    this.signalManager.startWatching(this.data.roomId, 'capture_result', (signal) => {
      this._handleCaptureResult(signal)
    })
  },

  _onLocalLeave() {
    this.setData({ connectionStatus: 'connecting', statusText: '已断开' })
  },

  _onRemoteUserJoin(event) {
    this.setData({
      connectionStatus: 'connected',
      statusText: '已连接',
    })
    wx.vibrateShort({ type: 'light' })
  },

  _onRemoteUserLeave(event) {
    this.setData({
      connectionStatus: 'waiting',
      statusText: '拍摄方已离开，等待重新连接...',
      playerList: event.data.playerList,
    })
  },

  _onRemoteVideoAdd(event) {
    const { player } = event.data
    // Subscribe to the remote video stream
    this.setData({
      playerList: this.trtcHelper.setPlayerAttributes(player.id, {
        muteVideo: false,
        muteAudio: true,
        objectFit: 'contain',
      }),
    })
  },

  _onRemoteVideoRemove(event) {
    this.setData({
      playerList: event.data.playerList,
    })
  },

  _onError(event) {
    console.error('TRTC error:', event)
    this.setData({ connectionStatus: 'error', statusText: '连接出错' })
  },

  async onRemoteCapture() {
    if (this.data.capturing || this.data.connectionStatus !== 'connected') return

    this.setData({ capturing: true })
    wx.vibrateShort({ type: 'medium' })

    try {
      await this.signalManager.sendCapture(this.data.roomId)
      // Wait for result from photographer (handled by watcher)
      // Auto-reset capturing state after timeout
      setTimeout(() => {
        if (this.data.capturing) {
          this.setData({ capturing: false })
        }
      }, 5000)
    } catch (err) {
      console.error('Send capture error:', err)
      this.setData({ capturing: false })
      wx.showToast({ title: '发送拍照指令失败', icon: 'none' })
    }
  },

  _handleCaptureResult(signal) {
    this.setData({
      capturing: false,
      showResult: true,
      resultSuccess: signal.success,
    })

    if (signal.success) {
      wx.vibrateShort({ type: 'light' })
    }

    setTimeout(() => {
      this.setData({ showResult: false })
    }, 2500)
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
  _playerStateChangeHandler(event) {
    if (this.trtcHelper) this.trtcHelper.playerStateChangeHandler(event)
  },
  _playerFullScreenChangeHandler(event) {
    if (this.trtcHelper) this.trtcHelper.playerFullScreenChangeHandler(event)
  },
  _playerNetStatusHandler(event) {
    if (this.trtcHelper) this.trtcHelper.playerNetStatusHandler(event)
  },
  _playerAudioVolumeNotify(event) {
    if (this.trtcHelper) this.trtcHelper.playerAudioVolumeNotify(event)
  },
})
