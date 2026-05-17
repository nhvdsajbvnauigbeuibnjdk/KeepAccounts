App({
  globalData: {
    categories: [
      { id: 'food', name: '餐饮', icon: '🍜', type: 'expense' },
      { id: 'transport', name: '交通', icon: '🚇', type: 'expense' },
      { id: 'shopping', name: '购物', icon: '🛍️', type: 'expense' },
      { id: 'housing', name: '居家', icon: '🏠', type: 'expense' },
      { id: 'medical', name: '医疗', icon: '💊', type: 'expense' },
      { id: 'education', name: '学习', icon: '📚', type: 'expense' },
      { id: 'travel', name: '旅行', icon: '✈️', type: 'expense' },
      { id: 'entertainment', name: '娱乐', icon: '🎬', type: 'expense' },
      { id: 'salary', name: '工资', icon: '💰', type: 'income' },
      { id: 'bonus', name: '奖金', icon: '🎁', type: 'income' },
      { id: 'transfer', name: '转账', icon: '🔁', type: 'income' },
      { id: 'other', name: '其他', icon: '🧾', type: 'both' }
    ]
  },

  onLaunch() {
    const records = wx.getStorageSync('records') || [];
    wx.setStorageSync('records', records);
  }
});
