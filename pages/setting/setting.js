// pages/setting/setting.js
const app = getApp()

// 预设颜色
const COLOR_OPTIONS = [
  '#FF6B35', '#FF3B30', '#FF2D55', '#FF9500',
  '#FFCC00', '#34C759', '#30D158', '#00C7BE',
  '#32ADE6', '#007AFF', '#5856D6', '#AF52DE',
  '#FF375F', '#FF6961', '#FFAB40', '#A8E063',
  '#4FC3F7', '#7986CB', '#F06292', '#4DB6AC'
]

// 预设方案
const PRESETS = {
  lucky: {
    name: '幸运抽奖',
    items: [
      { label: '一等奖', ratio: 5, color: '#FF6B35' },
      { label: '二等奖', ratio: 10, color: '#FF9500' },
      { label: '三等奖', ratio: 15, color: '#FFCC00' },
      { label: '幸运奖', ratio: 20, color: '#34C759' },
      { label: '参与奖', ratio: 25, color: '#007AFF' },
      { label: '再来一次', ratio: 25, color: '#AF52DE' }
    ]
  },
  food: {
    name: '今天吃啥',
    items: [
      { label: '火锅🍲', ratio: 20, color: '#FF3B30' },
      { label: '烧烤🍖', ratio: 15, color: '#FF9500' },
      { label: '寿司🍣', ratio: 15, color: '#FF6B35' },
      { label: '麻辣烫🌶️', ratio: 20, color: '#FF2D55' },
      { label: '炒饭🍳', ratio: 15, color: '#FFCC00' },
      { label: '随便吃', ratio: 15, color: '#34C759' }
    ]
  },
  activity: {
    name: '周末活动',
    items: [
      { label: '看电影🎬', ratio: 20, color: '#007AFF' },
      { label: '爬山🏔️', ratio: 15, color: '#34C759' },
      { label: '逛街🛍️', ratio: 20, color: '#FF2D55' },
      { label: '打游戏🎮', ratio: 20, color: '#5856D6' },
      { label: '宅在家🏠', ratio: 15, color: '#FF9500' },
      { label: '约朋友👫', ratio: 10, color: '#FF6B35' }
    ]
  },
  decision: {
    name: '做决定',
    items: [
      { label: '做吧！', ratio: 40, color: '#34C759' },
      { label: '不做！', ratio: 30, color: '#FF3B30' },
      { label: '再想想', ratio: 20, color: '#FF9500' },
      { label: '问朋友', ratio: 10, color: '#007AFF' }
    ]
  }
}

Page({
  data: {
    editItems: [],
    colorOptions: COLOR_OPTIONS,
    showColorPicker: false,
    selectedColor: '',
    editingColorIndex: -1
  },

  onLoad() {
    this.loadItems()
  },

  onShow() {
    this.loadItems()
  },

  loadItems() {
    const items = JSON.parse(JSON.stringify(app.globalData.wheelItems))
    this.setData({ editItems: this.calcPercents(items) })
  },

  // 计算每项百分比
  calcPercents(items) {
    const total = items.reduce((s, i) => s + (Number(i.ratio) || 1), 0)
    return items.map(item => ({
      ...item,
      ratio: Number(item.ratio) || 1,
      percent: total > 0 ? Math.round((item.ratio / total) * 100) : 0
    }))
  },

  // 奖项名称输入
  onLabelInput(e) {
    const index = e.currentTarget.dataset.index
    const items = [...this.data.editItems]
    items[index].label = e.detail.value
    this.setData({ editItems: items })
  },

  // 比例输入
  onRatioInput(e) {
    const index = e.currentTarget.dataset.index
    const val = parseInt(e.detail.value) || 1
    const items = [...this.data.editItems]
    items[index].ratio = Math.max(1, Math.min(999, val))
    this.setData({ editItems: this.calcPercents(items) })
  },

  // 增加比例
  increaseRatio(e) {
    const index = e.currentTarget.dataset.index
    const items = [...this.data.editItems]
    items[index].ratio = Math.min(999, (items[index].ratio || 1) + 1)
    this.setData({ editItems: this.calcPercents(items) })
  },

  // 减少比例
  decreaseRatio(e) {
    const index = e.currentTarget.dataset.index
    const items = [...this.data.editItems]
    items[index].ratio = Math.max(1, (items[index].ratio || 1) - 1)
    this.setData({ editItems: this.calcPercents(items) })
  },

  // 删除奖项
  deleteItem(e) {
    const items = this.data.editItems
    if (items.length <= 2) {
      wx.showToast({ title: '至少保留2个奖项', icon: 'none' })
      return
    }
    const index = e.currentTarget.dataset.index
    const newItems = items.filter((_, i) => i !== index)
    this.setData({ editItems: this.calcPercents(newItems) })
  },

  // 添加奖项
  addItem() {
    if (this.data.editItems.length >= 12) {
      wx.showToast({ title: '最多支持12个奖项', icon: 'none' })
      return
    }
    const colors = COLOR_OPTIONS
    const usedColors = this.data.editItems.map(i => i.color)
    const nextColor = colors.find(c => !usedColors.includes(c)) || colors[this.data.editItems.length % colors.length]

    const items = [...this.data.editItems, {
      label: `奖项${this.data.editItems.length + 1}`,
      ratio: 10,
      color: nextColor
    }]
    this.setData({ editItems: this.calcPercents(items) })
  },

  // 打开颜色选择器
  pickColor(e) {
    const index = e.currentTarget.dataset.index
    const currentColor = this.data.editItems[index].color
    this.setData({
      showColorPicker: true,
      editingColorIndex: index,
      selectedColor: currentColor
    })
  },

  selectColor(e) {
    this.setData({ selectedColor: e.currentTarget.dataset.color })
  },

  closeColorPicker() {
    const { editingColorIndex, selectedColor } = this.data
    if (editingColorIndex >= 0 && selectedColor) {
      const items = [...this.data.editItems]
      items[editingColorIndex].color = selectedColor
      this.setData({ editItems: items })
    }
    this.setData({ showColorPicker: false, editingColorIndex: -1 })
  },

  // 应用预设
  applyPreset(e) {
    const preset = PRESETS[e.currentTarget.dataset.preset]
    if (!preset) return
    wx.showModal({
      title: `应用预设：${preset.name}`,
      content: '将替换当前所有奖项设置，确定吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ editItems: this.calcPercents(JSON.parse(JSON.stringify(preset.items))) })
        }
      }
    })
  },

  // 保存设置
  saveSettings() {
    const items = this.data.editItems

    // 验证
    for (let i = 0; i < items.length; i++) {
      if (!items[i].label || items[i].label.trim() === '') {
        wx.showToast({ title: `第${i + 1}个奖项名称不能为空`, icon: 'none' })
        return
      }
    }

    const saveItems = items.map(({ label, ratio, color }) => ({ label: label.trim(), ratio, color }))
    app.saveWheelItems(saveItems)

    wx.showToast({ title: '保存成功！', icon: 'success' })
    setTimeout(() => {
      wx.switchTab({ url: '/pages/index/index' })
    }, 800)
  },

  // 恢复默认
  resetDefault() {
    wx.showModal({
      title: '恢复默认',
      content: '确定要恢复默认设置吗？',
      success: (res) => {
        if (res.confirm) {
          const defaultItems = [
            { label: '一等奖', ratio: 5, color: '#FF6B35' },
            { label: '二等奖', ratio: 10, color: '#FF8C42' },
            { label: '三等奖', ratio: 15, color: '#FFA726' },
            { label: '幸运奖', ratio: 20, color: '#66BB6A' },
            { label: '参与奖', ratio: 25, color: '#42A5F5' },
            { label: '再来一次', ratio: 25, color: '#AB47BC' }
          ]
          this.setData({ editItems: this.calcPercents(defaultItems) })
        }
      }
    })
  },

  noop() {}
})
