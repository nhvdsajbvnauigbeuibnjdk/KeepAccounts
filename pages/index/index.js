const {
  formatMoney,
  getBooks,
  getBudgetProgress,
  getCurrentBook,
  getCurrentBookId,
  getMonthKey,
  getMonthlyBudgets,
  getMonthlyRecords,
  removeRecord,
  setCurrentBookId,
  summarize
} = require('../../utils/account');

const app = getApp();

Page({
  data: {
    books: [],
    budgetOverview: {
      amount: '0.00',
      percent: 0,
      remain: '0.00',
      spent: '0.00'
    },
    currentBook: {},
    monthKey: '',
    records: [],
    summary: {
      income: '0.00',
      expense: '0.00',
      balance: '0.00'
    }
  },

  onShow() {
    this.loadRecords();
  },

  loadRecords() {
    const monthKey = getMonthKey();
    const currentBook = getCurrentBook();
    const books = getBooks();
    const records = getMonthlyRecords(monthKey, currentBook.id).map((record) => ({
      ...record,
      amountText: formatMoney(record.amount),
      category: this.getCategory(record.categoryId),
      title: record.purpose || record.note || this.getCategory(record.categoryId).name
    }));
    const summary = summarize(records);
    const budgets = getMonthlyBudgets(monthKey, currentBook.id);
    const budgetAll = getBudgetProgress(records, budgets, app.globalData.categories).find((item) => item.categoryId === 'all');

    this.setData({
      books,
      budgetOverview: budgetAll ? {
        amount: formatMoney(budgetAll.amount),
        percent: budgetAll.percent,
        remain: formatMoney(budgetAll.remain),
        spent: formatMoney(budgetAll.spent)
      } : {
        amount: '0.00',
        percent: 0,
        remain: '0.00',
        spent: formatMoney(summary.expense)
      },
      currentBook,
      monthKey,
      records,
      summary: {
        income: formatMoney(summary.income),
        expense: formatMoney(summary.expense),
        balance: formatMoney(summary.balance)
      }
    });
  },

  getCategory(categoryId) {
    return app.globalData.categories.find((category) => category.id === categoryId) || {
      name: '其他',
      icon: '🧾'
    };
  },

  chooseBook(event) {
    const book = this.data.books[Number(event.detail.value)];
    setCurrentBookId(book.id);
    this.loadRecords();
  },

  goAdd() {
    wx.removeStorageSync('editingRecordId');
    wx.switchTab({ url: '/pages/add/add' });
  },

  goBooks() {
    wx.navigateTo({ url: '/pages/books/books' });
  },

  editRecord(event) {
    wx.setStorageSync('editingRecordId', event.currentTarget.dataset.id);
    wx.switchTab({ url: '/pages/add/add' });
  },

  deleteRecord(event) {
    const { id } = event.currentTarget.dataset;
    wx.showModal({
      title: '删除记录',
      content: '确认删除这笔账单吗？',
      success: (result) => {
        if (!result.confirm) return;
        removeRecord(id);
        wx.showToast({ title: '已删除', icon: 'success' });
        this.loadRecords();
      }
    });
  }
});
