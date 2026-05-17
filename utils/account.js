const RECORDS_KEY = 'records';
const BOOKS_KEY = 'books';
const CURRENT_BOOK_KEY = 'currentBookId';
const BUDGETS_KEY = 'budgets';

const DEFAULT_BOOK = {
  id: 'default-book',
  name: '默认账本',
  description: '日常收支记录',
  createdAt: '2026-01-01T00:00:00.000Z'
};

const formatMoney = (value) => {
  const number = Number(value) || 0;
  return number.toFixed(2);
};

const pad = (value) => String(value).padStart(2, '0');

const getToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const getNowTime = () => {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

const getMonthKey = (date) => (date || getToday()).slice(0, 7);

const createId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

const ensureBooks = () => {
  const books = wx.getStorageSync(BOOKS_KEY) || [];
  if (books.length > 0) return books;
  wx.setStorageSync(BOOKS_KEY, [DEFAULT_BOOK]);
  wx.setStorageSync(CURRENT_BOOK_KEY, DEFAULT_BOOK.id);
  return [DEFAULT_BOOK];
};

const getBooks = () => ensureBooks();

const saveBooks = (books) => {
  wx.setStorageSync(BOOKS_KEY, books);
};

const getCurrentBookId = () => {
  const books = ensureBooks();
  const currentBookId = wx.getStorageSync(CURRENT_BOOK_KEY);
  if (books.some((book) => book.id === currentBookId)) return currentBookId;
  wx.setStorageSync(CURRENT_BOOK_KEY, books[0].id);
  return books[0].id;
};

const setCurrentBookId = (bookId) => {
  const books = ensureBooks();
  const target = books.find((book) => book.id === bookId) || books[0];
  wx.setStorageSync(CURRENT_BOOK_KEY, target.id);
  return target.id;
};

const getCurrentBook = () => getBooks().find((book) => book.id === getCurrentBookId()) || DEFAULT_BOOK;

const addBook = ({ name, description }) => {
  const books = getBooks();
  const book = {
    id: createId('book'),
    name: name.trim(),
    description: (description || '').trim(),
    createdAt: new Date().toISOString()
  };
  saveBooks([book, ...books]);
  setCurrentBookId(book.id);
  return book;
};

const updateBook = (id, patch) => {
  const books = getBooks().map((book) => (book.id === id ? { ...book, ...patch, updatedAt: new Date().toISOString() } : book));
  saveBooks(books);
  return books.find((book) => book.id === id);
};

const deleteBook = (id) => {
  const books = getBooks();
  if (books.length <= 1) return { ok: false, message: '至少保留一个账本' };
  const nextBooks = books.filter((book) => book.id !== id);
  saveBooks(nextBooks);
  saveRecords(getRecords().filter((record) => record.bookId !== id));
  saveBudgets(getBudgets().filter((budget) => budget.bookId !== id));
  if (getCurrentBookId() === id) setCurrentBookId(nextBooks[0].id);
  return { ok: true };
};

const getRecords = () => wx.getStorageSync(RECORDS_KEY) || [];

const normalizeRecord = (record) => ({
  ...record,
  amount: Number(record.amount),
  bookId: record.bookId || getCurrentBookId(),
  categoryId: record.categoryId || 'other',
  date: record.date || getToday(),
  time: record.time || getNowTime(),
  payee: (record.payee || '').trim(),
  purpose: (record.purpose || '').trim(),
  note: (record.note || '').trim()
});

const saveRecords = (records) => {
  wx.setStorageSync(RECORDS_KEY, records.map(normalizeRecord));
};

const addRecord = (record) => {
  const records = getRecords();
  const nextRecord = normalizeRecord({
    id: createId('record'),
    createdAt: new Date().toISOString(),
    ...record
  });
  saveRecords([nextRecord, ...records]);
  return nextRecord;
};

const updateRecord = (id, patch) => {
  const records = getRecords().map((record) => (
    record.id === id
      ? normalizeRecord({ ...record, ...patch, updatedAt: new Date().toISOString() })
      : normalizeRecord(record)
  ));
  saveRecords(records);
  return records.find((record) => record.id === id);
};

const removeRecord = (id) => {
  const records = getRecords().filter((record) => record.id !== id);
  saveRecords(records);
  return records;
};

const getRecordById = (id) => getRecords().find((record) => record.id === id);

const getMonthlyRecords = (monthKey = getMonthKey(), bookId = getCurrentBookId()) => getRecords()
  .filter((record) => getMonthKey(record.date) === monthKey && (!bookId || record.bookId === bookId));

const summarize = (records) => records.reduce(
  (summary, record) => {
    if (record.type === 'income') {
      summary.income += Number(record.amount) || 0;
    } else {
      summary.expense += Number(record.amount) || 0;
    }
    summary.balance = summary.income - summary.expense;
    return summary;
  },
  { income: 0, expense: 0, balance: 0 }
);

const summarizeByCategory = (records, categories) => {
  const categoryMap = categories.reduce((map, category) => {
    map[category.id] = category;
    return map;
  }, {});

  const totals = records.reduce((map, record) => {
    if (record.type !== 'expense') return map;
    const key = record.categoryId || 'other';
    const category = categoryMap[key] || categoryMap.other || { name: '其他', icon: '🧾' };
    if (!map[key]) {
      map[key] = {
        categoryId: key,
        name: category.name,
        icon: category.icon,
        amount: 0
      };
    }
    map[key].amount += Number(record.amount) || 0;
    return map;
  }, {});

  return Object.keys(totals)
    .map((key) => totals[key])
    .sort((a, b) => b.amount - a.amount);
};

const getBudgets = () => wx.getStorageSync(BUDGETS_KEY) || [];

const saveBudgets = (budgets) => {
  wx.setStorageSync(BUDGETS_KEY, budgets.map((budget) => ({ ...budget, amount: Number(budget.amount) })));
};

const upsertBudget = (budget) => {
  const budgets = getBudgets();
  const monthKey = budget.monthKey || getMonthKey();
  const bookId = budget.bookId || getCurrentBookId();
  const categoryId = budget.categoryId || 'all';
  const existing = budgets.find((item) => item.monthKey === monthKey && item.bookId === bookId && item.categoryId === categoryId);
  if (existing) {
    return updateBudget(existing.id, budget);
  }
  const nextBudget = {
    id: createId('budget'),
    monthKey,
    bookId,
    categoryId,
    amount: Number(budget.amount),
    createdAt: new Date().toISOString()
  };
  saveBudgets([nextBudget, ...budgets]);
  return nextBudget;
};

const updateBudget = (id, patch) => {
  const budgets = getBudgets().map((budget) => (budget.id === id ? { ...budget, ...patch, amount: Number(patch.amount), updatedAt: new Date().toISOString() } : budget));
  saveBudgets(budgets);
  return budgets.find((budget) => budget.id === id);
};

const removeBudget = (id) => {
  const budgets = getBudgets().filter((budget) => budget.id !== id);
  saveBudgets(budgets);
  return budgets;
};

const getMonthlyBudgets = (monthKey = getMonthKey(), bookId = getCurrentBookId()) => getBudgets()
  .filter((budget) => budget.monthKey === monthKey && budget.bookId === bookId);

const getBudgetProgress = (records, budgets, categories) => {
  const categoryExpenses = summarizeByCategory(records, categories);
  const expenseMap = categoryExpenses.reduce((map, item) => {
    map[item.categoryId] = item.amount;
    map.all += item.amount;
    return map;
  }, { all: 0 });

  return budgets.map((budget) => {
    const spent = expenseMap[budget.categoryId] || 0;
    const amount = Number(budget.amount) || 0;
    return {
      ...budget,
      spent,
      remain: amount - spent,
      percent: amount ? Math.min(Math.round((spent / amount) * 100), 999) : 0
    };
  });
};

module.exports = {
  addBook,
  addRecord,
  deleteBook,
  formatMoney,
  getBooks,
  getBudgetProgress,
  getBudgets,
  getCurrentBook,
  getCurrentBookId,
  getMonthKey,
  getMonthlyBudgets,
  getMonthlyRecords,
  getNowTime,
  getRecordById,
  getRecords,
  getToday,
  removeBudget,
  removeRecord,
  saveBooks,
  saveBudgets,
  saveRecords,
  setCurrentBookId,
  summarize,
  summarizeByCategory,
  updateBook,
  updateRecord,
  upsertBudget
};
