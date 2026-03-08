const db = wx.cloud.database()

class SignalManager {
  constructor() {
    this.watcher = null
    this.roomId = null
  }

  /**
   * Watch for signals of a specific type in a room.
   * Used by photographer to listen for 'capture' commands,
   * and by director to listen for 'capture_result' responses.
   */
  startWatching(roomId, signalType, onSignal) {
    this.roomId = roomId
    this.stopWatching()

    this.watcher = db
      .collection('signals')
      .where({ roomId, type: signalType })
      .watch({
        onChange: (snapshot) => {
          for (const change of snapshot.docChanges) {
            if (change.dataType === 'init') continue
            if (change.doc && change.doc.type === signalType) {
              onSignal(change.doc)
            }
          }
        },
        onError: (err) => {
          console.error('Signal watch error:', err)
        },
      })
  }

  async sendCapture(roomId) {
    return db.collection('signals').add({
      data: {
        roomId,
        type: 'capture',
        timestamp: Date.now(),
        createdAt: db.serverDate(),
      },
    })
  }

  async sendCaptureResult(roomId, success) {
    return db.collection('signals').add({
      data: {
        roomId,
        type: 'capture_result',
        success,
        timestamp: Date.now(),
        createdAt: db.serverDate(),
      },
    })
  }

  stopWatching() {
    if (this.watcher) {
      this.watcher.close()
      this.watcher = null
    }
  }

  async cleanUp(roomId) {
    try {
      const result = await db.collection('signals').where({ roomId }).get()
      const tasks = result.data.map((doc) =>
        db.collection('signals').doc(doc._id).remove()
      )
      await Promise.all(tasks)
    } catch (err) {
      console.error('Signal cleanup error:', err)
    }
  }
}

export default SignalManager
