Page({
  data: {
    statusBarHeight: 44,
    showJoinPanel: false,
    roomIdInput: '',
    creating: false,
    joining: false,
  },

  onLoad() {
    const sysInfo = wx.getSystemInfoSync()
    this.setData({ statusBarHeight: sysInfo.statusBarHeight || 44 })
  },

  async onCreateRoom() {
    if (this.data.creating) return
    this.setData({ creating: true })

    try {
      const res = await wx.cloud.callFunction({ name: 'createRoom' })
      const { success, roomId, message } = res.result

      if (!success) {
        wx.showToast({ title: message || '创建失败', icon: 'none' })
        return
      }

      wx.navigateTo({
        url: `/pages/photographer/photographer?roomId=${roomId}`,
      })
    } catch (err) {
      console.error('createRoom error:', err)
      wx.showToast({ title: '创建房间失败，请重试', icon: 'none' })
    } finally {
      this.setData({ creating: false })
    }
  },

  onShowJoinPanel() {
    this.setData({ showJoinPanel: true, roomIdInput: '' })
  },

  onHideJoinPanel() {
    this.setData({ showJoinPanel: false })
  },

  preventBubble() {},

  onRoomIdInput(e) {
    this.setData({ roomIdInput: e.detail.value })
  },

  async onJoinRoom() {
    const { roomIdInput, joining } = this.data
    if (roomIdInput.length !== 6 || joining) return

    this.setData({ joining: true })

    try {
      const res = await wx.cloud.callFunction({
        name: 'joinRoom',
        data: { roomId: roomIdInput },
      })
      const { success, roomId, message } = res.result

      if (!success) {
        wx.showToast({ title: message || '加入失败', icon: 'none' })
        return
      }

      this.setData({ showJoinPanel: false })
      wx.navigateTo({
        url: `/pages/director/director?roomId=${roomId}`,
      })
    } catch (err) {
      console.error('joinRoom error:', err)
      wx.showToast({ title: '加入房间失败，请重试', icon: 'none' })
    } finally {
      this.setData({ joining: false })
    }
  },
})
