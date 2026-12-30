import { isAfterToday, endOfToday } from "./submissionDates";

describe("submission status dates", () => {
  const now = new Date(2026, 11, 16, 15, 0, 0);

  test("allows today and rejects a later calendar day", () => {
    expect(isAfterToday(new Date(2026, 11, 16, 8, 0, 0), now)).toBe(false);
    expect(isAfterToday(endOfToday(now), now)).toBe(false);
    expect(isAfterToday(new Date(2026, 11, 17, 0, 0, 0), now)).toBe(true);
    expect(isAfterToday(null, now)).toBe(false);
  });
});
