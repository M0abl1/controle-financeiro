import type { Loan } from "./types";

/**
 * Divide o valor de um empréstimo em parcelas mensais, em centavos, para que
 * a soma das parcelas feche exatamente com o total. Os centavos que sobram da
 * divisão vão para as primeiras parcelas.
 */
export function loanSchedule(loan: Pick<Loan, "value" | "installments" | "startMonth">) {
  const totalCents = Math.round(loan.value * 100);
  const baseCents = Math.floor(totalCents / loan.installments);
  const remainder = totalCents - baseCents * loan.installments;
  const [year, month] = loan.startMonth.split("-").map(Number);
  return Array.from({ length: loan.installments }, (_, index) => {
    const date = new Date(year, month - 1 + index, 1);
    return {
      number: index + 1,
      month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
      }),
      value: (baseCents + (index < remainder ? 1 : 0)) / 100,
    };
  });
}
