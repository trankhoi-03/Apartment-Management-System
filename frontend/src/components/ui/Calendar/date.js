// Date-only values: local civil dates, independent of UTC conversion.
export const dateKey = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
export const localDate = (y,m,d=1) => new Date(y,m,d,12);
export function fromKey(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [y,m,d]=key.split('-').map(Number);
  const result=localDate(y,m-1,d);
  return dateKey(result)===key ? result : null;
}
export const monthKey = d => dateKey(d).slice(0,7);
export const addDays = (d,n) => localDate(d.getFullYear(),d.getMonth(),d.getDate()+n);
export const daysInMonth = (y,m) => localDate(y,m+1,0).getDate();
export function moveMonth(d,y,m) {
  const target=localDate(y,m);
  return localDate(target.getFullYear(),target.getMonth(),Math.min(d.getDate(),daysInMonth(target.getFullYear(),target.getMonth())));
}
export function monthDays(d) {
  const first=localDate(d.getFullYear(),d.getMonth());
  const start=addDays(first,-first.getDay());
  const count=Math.ceil((first.getDay()+daysInMonth(d.getFullYear(),d.getMonth()))/7)*7;
  return Array.from({length:count},(_,i)=>addDays(start,i));
}
