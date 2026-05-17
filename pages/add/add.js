const { addRecord, formatMoney, getBooks, getNowTime, getRecordById, getToday, updateRecord } = require('../../utils/account');

const app = getApp();

Page({
  data: {
    amount: '',
    bookId: '',
    books: [],
    categories: [],
    categoryId: '',
    date: '',
    editId: '',
    note: '',
    payee: '',
    purpose: '',
    time: '',
    type: 'expense',
    selectedBookName: '默认账本'
  },

  onLoad(options = {}) {
    this.setData({ editId: options.id || '' });
    this.resetForm();
    if (options.id) this.loadRecord(options.id);
  },

  onShow() {
    const editingRecordId = wx.getStorageSync('editingRecordId');
    if (editingRecordId && editingRecordId !== this.data.editId) {
      this.setData({ editId: editingRecordId });
      this.loadRecord(editingRecordId);
    }
    this.refreshBooks();
    this.refreshCategories(this.data.type);
  },

  resetForm() {
    const type = 'expense';
    const categories = this.getCategories(type);
    const books = getBooks();
    this.setData({
      amount: '',
      bookId: books[0].id,
      books,
      selectedBookName: books[0].name,
      categories,
      categoryId: categories[0].id,
      date: getToday(),
      note: '',
      payee: '',
      purpose: '',
      time: getNowTime(),
      type
    });
  },

  loadRecord(id) {
    const record = getRecordById(id);
    if (!record) {
      wx.showToast({ title: '记录不存在', icon: 'none' });
      return;
    }
    const categories = this.getCategories(record.type);
    this.setData({
      amount: formatMoney(record.amount),
      bookId: record.bookId,
      categories,
      selectedBookName: (getBooks().find((book) => book.id === record.bookId) || getBooks()[0]).name,
      categoryId: record.categoryId,
      date: record.date,
      note: record.note || '',
      payee: record.payee || '',
      purpose: record.purpose || '',
      time: record.time || getNowTime(),
      type: record.type
    });
  },

  refreshBooks() {
    const books = getBooks();
    const exists = books.some((book) => book.id === this.data.bookId);
    const bookId = exists ? this.data.bookId : books[0].id;
    const selectedBook = books.find((book) => book.id === bookId) || books[0];
    this.setData({ books, bookId, selectedBookName: selectedBook.name });
  },

  getCategories(type) {
    return app.globalData.categories.filter((category) => category.type === type || category.type === 'both');
  },

  refreshCategories(type) {
    const categories = this.getCategories(type);
    const exists = categories.some((category) => category.id === this.data.categoryId);
    this.setData({ categories, categoryId: exists ? this.data.categoryId : categories[0].id });
  },

  changeType(event) {
    const { type } = event.currentTarget.dataset;
    this.setData({ type });
    this.refreshCategories(type);
  },

  chooseCategory(event) {
    this.setData({ categoryId: event.currentTarget.dataset.id });
  },

  chooseBook(event) {
    const book = this.data.books[Number(event.detail.value)];
    this.setData({ bookId: book.id, selectedBookName: book.name });
  },

  inputAmount(event) { this.setData({ amount: event.detail.value }); },
  inputNote(event) { this.setData({ note: event.detail.value }); },
  inputPayee(event) { this.setData({ payee: event.detail.value }); },
  inputPurpose(event) { this.setData({ purpose: event.detail.value }); },
  changeDate(event) { this.setData({ date: event.detail.value }); },
  changeTime(event) { this.setData({ time: event.detail.value }); },

  submitRecord() {
    const amount = Number(this.data.amount);
    if (!amount || amount <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' });
      return;
    }
    if (!this.data.purpose.trim()) {
      wx.showToast({ title: '请填写用途', icon: 'none' });
      return;
    }

    const payload = {
      amount: formatMoney(amount),
      bookId: this.data.bookId,
      categoryId: this.data.categoryId,
      date: this.data.date,
      note: this.data.note.trim(),
      payee: this.data.payee.trim(),
      purpose: this.data.purpose.trim(),
      time: this.data.time,
      type: this.data.type
    };

    if (this.data.editId) {
      updateRecord(this.data.editId, payload);
    } else {
      addRecord(payload);
    }

    wx.removeStorageSync('editingRecordId');
    wx.showToast({ title: this.data.editId ? '已更新' : '保存成功', icon: 'success' });
    this.setData({ editId: '' });
    this.resetForm();
    wx.switchTab({ url: '/pages/index/index' });
  }
});
