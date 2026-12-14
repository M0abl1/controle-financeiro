import { describe, expect, it } from "vitest";
import { loanSchedule } from "./loanSchedule";

describe("loanSchedule", () => {
  it("divide o valor em parcelas que somam exatamente o total", () => {
    const schedule = loanSchedule({ value: 100, installments: 3, startMonth: "2026-01" });

    expect(schedule.map((p) => p.value)).toEqual([33.34, 33.33, 33.33]);
    const totalCents = schedule.reduce((sum, p) => sum + Math.round(p.value * 100), 0);
    expect(totalCents).toBe(10000);
  });

  it("numera as parcelas e avança os meses, virando o ano", () => {
    const schedule = loanSchedule({ value: 400, installments: 4, startMonth: "2026-11" });

    expect(schedule.map((p) => p.number)).toEqual([1, 2, 3, 4]);
    expect(schedule.map((p) => p.month)).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
    ]);
    expect(schedule.every((p) => p.value === 100)).toBe(true);
  });

  it("trata parcela única", () => {
    expect(loanSchedule({ value: 59.9, installments: 1, startMonth: "2026-05" })).toMatchObject([
      { number: 1, month: "2026-05", value: 59.9 },
    ]);
  });
});
