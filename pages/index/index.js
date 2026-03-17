// pages/index/index.js
const app = getApp()

Page({
  data: {
    canvasSize: 320,        // canvas 像素尺寸（px）
    rotateAngle: 0,         // 当前旋转角度
    duration: 5,            // 动画时长（秒）
    spinning: false,        // 是否正在旋转
    showModal: false,       // 是否显示中奖弹窗
    currentPrize: {},       // 当前中奖项
    history: [],            // 抽奖历史
    wheelItems: []          // 转盘配置
  },

  onLoad() {
    this.totalAngle = 0     // 累计旋转角度（不重置，保证连续旋转）
    this.loadData()
  },

  onShow() {
    // 每次显示时重新加载（设置页可能修改了配置）
    this.loadData()
  },

  loadData() {
    const items = app.globalData.wheelItems
    const history = wx.getStorageSync('spinHistory') || []
    this.setData({ wheelItems: items, history })
    // 等待 canvas 渲染完成后绘制
    this.nextTick(() => this.drawWheel())
  },

  nextTick(fn) {
    setTimeout(fn, 50)
  },

  // =====================
  // 绘制转盘
  // =====================
  drawWheel() {
    const items = this.data.wheelItems
    if (!items || items.length === 0) return

    const query = wx.createSelectorQuery()
    query.select('#wheelCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0] || !res[0].node) return

        const canvas = res[0].node
        const dpr = wx.getSystemInfoSync().pixelRatio
        const size = res[0].width * dpr

        canvas.width = size
        canvas.height = size

        const ctx = canvas.getContext('2d')
        const cx = size / 2
        const cy = size / 2
        const radius = size / 2

        // 计算每个扇区的角度
        const totalRatio = items.reduce((sum, item) => sum + (item.ratio || 1), 0)
        let startAngle = -Math.PI / 2  // 从顶部开始

        items.forEach((item, index) => {
          const angle = (item.ratio / totalRatio) * 2 * Math.PI
          const endAngle = startAngle + angle
          const midAngle = startAngle + angle / 2

          // 绘制扇形
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.arc(cx, cy, radius, startAngle, endAngle)
          ctx.closePath()
          ctx.fillStyle = item.color || this.getDefaultColor(index)
          ctx.fill()

          // 绘制分割线
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(
            cx + radius * Math.cos(startAngle),
            cy + radius * Math.sin(startAngle)
          )
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'
          ctx.lineWidth = 3
          ctx.stroke()

          // 绘制文字
          ctx.save()
          ctx.translate(cx, cy)
          ctx.rotate(midAngle)

          // 文字背景（增强可读性）
          const textRadius = radius * 0.62
          ctx.font = `bold ${Math.max(22, Math.min(32, 600 / items.length))}px sans-serif`
          ctx.fillStyle = '#fff'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.shadowColor = 'rgba(0,0,0,0.4)'
          ctx.shadowBlur = 6

          // 长文字换行处理
          const label = item.label || ''
          if (label.length <= 4) {
            ctx.fillText(label, textRadius, 0)
          } else {
            const half = Math.ceil(label.length / 2)
            ctx.fillText(label.slice(0, half), textRadius, -16)
            ctx.fillText(label.slice(half), textRadius, 16)
          }

          ctx.restore()
          startAngle = endAngle
        })

        // 绘制中心圆
        ctx.beginPath()
        ctx.arc(cx, cy, radius * 0.18, 0, 2 * Math.PI)
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.18)
        grad.addColorStop(0, '#FFE066')
        grad.addColorStop(1, '#FF9500')
        ctx.fillStyle = grad
        ctx.shadowColor = 'rgba(0,0,0,0.3)'
        ctx.shadowBlur = 10
        ctx.fill()

        // 中心圆边框
        ctx.beginPath()
        ctx.arc(cx, cy, radius * 0.18, 0, 2 * Math.PI)
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 4
        ctx.stroke()
      })
  },

  getDefaultColor(index) {
    const colors = ['#FF6B35', '#FF8C42', '#FFA726', '#66BB6A', '#42A5F5', '#AB47BC', '#EC407A', '#26C6DA']
    return colors[index % colors.length]
  },

  // =====================
  // 开始抽奖
  // =====================
  onSpin() {
    if (this.data.spinning) return

    const items = this.data.wheelItems
    if (!items || items.length === 0) {
      wx.showToast({ title: '请先设置转盘内容', icon: 'none' })
      return
    }

    // 按比例随机抽取
    const prize = this.randomPrize(items)
    const prizeIndex = items.indexOf(prize)

    // 计算目标角度
    const totalRatio = items.reduce((sum, item) => sum + (item.ratio || 1), 0)
    let prizeStartRatio = 0
    for (let i = 0; i < prizeIndex; i++) {
      prizeStartRatio += items[i].ratio || 1
    }
    const prizeMidRatio = prizeStartRatio + (prize.ratio || 1) / 2

    // 转盘从顶部(-90°)开始，顺时针旋转
    // 中奖扇区中心需要转到顶部指针位置
    const prizeAngleDeg = (prizeMidRatio / totalRatio) * 360
    // 需要旋转的角度 = 360 - prizeAngleDeg（让中奖区转到顶部）
    const targetOffset = (360 - prizeAngleDeg) % 360

    // 至少转 5 圈 + 目标偏移
    const minSpins = 5 + Math.floor(Math.random() * 3)
    const targetAngle = this.totalAngle + minSpins * 360 + targetOffset - (this.totalAngle % 360)

    this.totalAngle = targetAngle
    this.currentPrize = prize

    this.setData({
      spinning: true,
      rotateAngle: targetAngle,
      duration: 5 + Math.random() * 2
    })

    // 动画结束后显示结果
    setTimeout(() => {
      this.onSpinEnd(prize)
    }, (this.data.duration + 0.3) * 1000)
  },

  randomPrize(items) {
    const totalRatio = items.reduce((sum, item) => sum + (item.ratio || 1), 0)
    let rand = Math.random() * totalRatio
    for (const item of items) {
      rand -= (item.ratio || 1)
      if (rand <= 0) return item
    }
    return items[items.length - 1]
  },

  onSpinEnd(prize) {
    // 记录历史
    const now = new Date()
    const timeStr = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}`
    const history = [
      { label: prize.label, color: prize.color, time: timeStr },
      ...this.data.history
    ].slice(0, 20)  // 最多保留20条

    wx.setStorageSync('spinHistory', history)

    this.setData({
      spinning: false,
      showModal: true,
      currentPrize: prize,
      history
    })
  },

  closeModal() {
    this.setData({ showModal: false })
  },

  clearHistory() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有抽奖记录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('spinHistory')
          this.setData({ history: [] })
        }
      }
    })
  },

  noop() {}
})
