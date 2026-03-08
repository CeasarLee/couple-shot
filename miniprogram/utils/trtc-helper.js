import TRTC from 'trtc-wx'

class TRTCHelper {
  constructor(page) {
    this.page = page
    this.trtc = new TRTC(page)
    this.EVENT = this.trtc.EVENT
    this.isInRoom = false
  }

  bindEvents(callbacks = {}) {
    const eventMap = {
      onLocalJoin: this.EVENT.LOCAL_JOIN,
      onLocalLeave: this.EVENT.LOCAL_LEAVE,
      onRemoteUserJoin: this.EVENT.REMOTE_USER_JOIN,
      onRemoteUserLeave: this.EVENT.REMOTE_USER_LEAVE,
      onRemoteVideoAdd: this.EVENT.REMOTE_VIDEO_ADD,
      onRemoteVideoRemove: this.EVENT.REMOTE_VIDEO_REMOVE,
      onError: this.EVENT.ERROR,
    }

    Object.entries(eventMap).forEach(([key, eventCode]) => {
      if (callbacks[key]) {
        this.trtc.on(eventCode, callbacks[key], this.page)
      }
    })
  }

  enterRoom({ sdkAppID, userID, userSig, roomID, enableCamera = true, enableMic = false }) {
    const pusherConfig = this.trtc.enterRoom({
      sdkAppID,
      userID,
      userSig,
      roomID,
      scene: 'rtc',
      enableCamera,
      enableMic,
      frontCamera: 'back',
      enableZoom: true,
      videoWidth: 720,
      videoHeight: 1280,
      beautyLevel: 0,
      minBitrate: 600,
      maxBitrate: 1500,
    })
    this.isInRoom = true
    return pusherConfig
  }

  exitRoom() {
    this.isInRoom = false
    return this.trtc.exitRoom()
  }

  startPush() {
    this.trtc.getPusherInstance().start()
  }

  switchCamera() {
    this.trtc.getPusherInstance().switchCamera()
  }

  snapshot() {
    return this.trtc.getPusherInstance().snapshot()
  }

  getPlayerList() {
    return this.trtc.getPlayerList()
  }

  setPusherAttributes(config) {
    return this.trtc.setPusherAttributes(config)
  }

  setPlayerAttributes(id, config) {
    return this.trtc.setPlayerAttributes(id, config)
  }

  // --- WXML event handler proxies ---
  pusherStateChangeHandler(event) {
    this.trtc.pusherEventHandler(event)
  }

  pusherNetStatusHandler(event) {
    this.trtc.pusherNetStatusHandler(event)
  }

  pusherErrorHandler(event) {
    this.trtc.pusherErrorHandler(event)
  }

  playerStateChangeHandler(event) {
    this.trtc.playerEventHandler(event)
  }

  playerFullScreenChangeHandler(event) {
    this.trtc.playerFullscreenChangeHandler(event)
  }

  playerNetStatusHandler(event) {
    this.trtc.playerNetStatusHandler(event)
  }

  playerAudioVolumeNotify(event) {
    this.trtc.playerAudioVolumeNotify(event)
  }

  destroy() {
    if (this.isInRoom) {
      this.exitRoom()
    }
  }
}

export default TRTCHelper
