// app.js
App({
  globalData: {
    // 默认转盘配置
    wheelItems: [
      { label: '一等奖', ratio: 5, color: '#FF6B35' },
      { label: '二等奖', ratio: 10, color: '#FF8C42' },
      { label: '三等奖', ratio: 15, color: '#FFA726' },
      { label: '幸运奖', ratio: 20, color: '#66BB6A' },
      { label: '参与奖', ratio: 25, color: '#42A5F5' },
      { label: '再来一次', ratio: 25, color: '#AB47BC' }
    ]
  },

  onLaunch() {
    // 从本地存储读取配置
    const saved = wx.getStorageSync('wheelItems')
    if (saved && saved.length > 0) {
      this.globalData.wheelItems = saved
    }
  },

  saveWheelItems(items) {
    this.globalData.wheelItems = items
    wx.setStorageSync('wheelItems', items)
  }
})
