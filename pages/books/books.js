const { addBook, deleteBook, getBooks, getCurrentBookId, setCurrentBookId, updateBook } = require('../../utils/account');

Page({
  data: {
    books: [],
    currentBookId: '',
    description: '',
    editId: '',
    name: ''
  },

  onShow() {
    this.loadBooks();
  },

  loadBooks() {
    this.setData({ books: getBooks(), currentBookId: getCurrentBookId() });
  },

  inputName(event) { this.setData({ name: event.detail.value }); },
  inputDescription(event) { this.setData({ description: event.detail.value }); },

  selectBook(event) {
    setCurrentBookId(event.currentTarget.dataset.id);
    this.loadBooks();
    wx.showToast({ title: '已切换账本', icon: 'success' });
  },

  editBook(event) {
    const book = this.data.books.find((item) => item.id === event.currentTarget.dataset.id);
    if (!book) return;
    this.setData({ editId: book.id, name: book.name, description: book.description || '' });
  },

  cancelEdit() {
    this.setData({ editId: '', name: '', description: '' });
  },

  saveBook() {
    const name = this.data.name.trim();
    if (!name) {
      wx.showToast({ title: '请输入账本名称', icon: 'none' });
      return;
    }

    if (this.data.editId) {
      updateBook(this.data.editId, { name, description: this.data.description.trim() });
      wx.showToast({ title: '已更新', icon: 'success' });
    } else {
      addBook({ name, description: this.data.description });
      wx.showToast({ title: '已新增', icon: 'success' });
    }
    this.cancelEdit();
    this.loadBooks();
  },

  removeBook(event) {
    const { id } = event.currentTarget.dataset;
    wx.showModal({
      title: '删除账本',
      content: '删除账本会同步删除其中的账单和预算，确认继续吗？',
      success: (result) => {
        if (!result.confirm) return;
        const response = deleteBook(id);
        if (!response.ok) {
          wx.showToast({ title: response.message, icon: 'none' });
          return;
        }
        wx.showToast({ title: '已删除', icon: 'success' });
        this.loadBooks();
      }
    });
  }
});
