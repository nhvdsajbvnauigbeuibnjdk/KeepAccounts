const {
  formatMoney,
  getBudgetProgress,
  getCurrentBook,
  getMonthKey,
  getMonthlyBudgets,
  getMonthlyRecords,
  removeBudget,
  upsertBudget
} = require('../../utils/account');

const app = getApp();

Page({
  data: {
    amount: '',
    budgets: [],
    categoryId: 'all',
    categories: [],
    currentBook: {},
    monthKey: '',
    selectedCategoryName: '总预算'
  },

  onLoad() {
    this.initCategories();
  },

  onShow() {
    this.loadBudgets();
  },

  initCategories() {
    const categories = [
      { id: 'all', name: '总预算', icon: '💳' },
      ...app.globalData.categories.filter((category) => category.type === 'expense' || category.type === 'both')
    ];
    this.setData({ categories, selectedCategoryName: categories[0].name });
  },

  loadBudgets() {
    const monthKey = getMonthKey();
    const currentBook = getCurrentBook();
    const budgets = getBudgetProgress(getMonthlyRecords(monthKey, currentBook.id), getMonthlyBudgets(monthKey, currentBook.id), app.globalData.categories)
      .map((budget) => {
        const category = this.data.categories.find((item) => item.id === budget.categoryId) || this.data.categories[0];
        return {
          ...budget,
          amountText: formatMoney(budget.amount),
          categoryName: category.name,
          icon: category.icon,
          remainText: formatMoney(budget.remain),
          spentText: formatMoney(budget.spent),
          widthPercent: budget.percent > 100 ? 100 : budget.percent
        };
      });
    this.setData({ budgets, currentBook, monthKey });
  },

  chooseCategory(event) {
    const category = this.data.categories[Number(event.detail.value)];
    this.setData({ categoryId: category.id, selectedCategoryName: category.name });
  },

  inputAmount(event) {
    this.setData({ amount: event.detail.value });
  },

  saveBudget() {
    const amount = Number(this.data.amount);
    if (!amount || amount <= 0) {
      wx.showToast({ title: '请输入预算金额', icon: 'none' });
      return;
    }
    upsertBudget({
      amount,
      bookId: this.data.currentBook.id,
      categoryId: this.data.categoryId,
      monthKey: this.data.monthKey
    });
    this.setData({ amount: '' });
    wx.showToast({ title: '预算已保存', icon: 'success' });
    this.loadBudgets();
  },

  deleteBudget(event) {
    const { id } = event.currentTarget.dataset;
    wx.showModal({
      title: '删除预算',
      content: '确认删除这条预算吗？',
      success: (result) => {
        if (!result.confirm) return;
        removeBudget(id);
        wx.showToast({ title: '已删除', icon: 'success' });
        this.loadBudgets();
      }
    });
  }
});
