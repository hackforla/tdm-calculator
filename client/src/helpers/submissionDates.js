export const LIMITED_SUBMISSION_DATE_FIELDS = [
  "dateAssigned",
  "dateInvoicePaid",
  "dateCoO"
];

export const endOfToday = (now = new Date()) => {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return end;
};

export const isAfterToday = (date, now = new Date()) => {
  if (!date) return false;
  const candidate = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(candidate.getTime())) return false;
  return candidate.getTime() > endOfToday(now).getTime();
};
