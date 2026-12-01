import { TODAY, nextMonthDate } from './dates.js';

export const blankLoanForm = (dir) => ({ dir, who: '', a: '', d: TODAY, due: nextMonthDate(), n: '', acc: '' });
export const blankRecForm = () => ({ id: '', kind: 'bill', n: '', a: '', c: 'bills', d: '', acc: '', to: '', months: '' });
