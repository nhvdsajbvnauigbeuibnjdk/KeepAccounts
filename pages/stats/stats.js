const {
  formatMoney,
  getBudgetProgress,
  getCurrentBook,
  getMonthKey,
  getMonthlyBudgets,
  getMonthlyRecords,
  summarize,
  summarizeByCategory
} = require('../../utils/account');

const app = getApp();

Page({
  data: {
    budgetStats: [],
    categoryStats: [],
    currentBook: {},
    maxExpense: 0,
    monthKey: '',
    summary: {
      income: '0.00',
      expense: '0.00',
      balance: '0.00'
    }
  },

  onShow() {
    this.loadStats();
  },

  loadStats() {
    const monthKey = getMonthKey();
    const currentBook = getCurrentBook();
    const records = getMonthlyRecords(monthKey, currentBook.id);
    const summary = summarize(records);
    const categoryStats = summarizeByCategory(records, app.globalData.categories);
    const maxExpense = categoryStats[0] ? categoryStats[0].amount : 0;
    const budgetStats = getBudgetProgress(records, getMonthlyBudgets(monthKey, currentBook.id), app.globalData.categories).map((budget) => {
      const category = budget.categoryId === 'all'
        ? { name: '总预算', icon: '💳' }
        : app.globalData.categories.find((item) => item.id === budget.categoryId) || { name: '其他', icon: '🧾' };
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

    this.setData({
      budgetStats,
      categoryStats: categoryStats.map((item) => ({
        ...item,
        amountText: formatMoney(item.amount),
        percent: maxExpense ? Math.round((item.amount / maxExpense) * 100) : 0
      })),
      currentBook,
      maxExpense,
      monthKey,
      summary: {
        income: formatMoney(summary.income),
        expense: formatMoney(summary.expense),
        balance: formatMoney(summary.balance)
      }
    });
  }
});
