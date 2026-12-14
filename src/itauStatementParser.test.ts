import { describe, expect, it } from "vitest";
import {
  isoDate,
  pageLines,
  parseCurrency,
  parseStatementLines,
} from "./itauStatementParser";

const header = [
  "extrato conta / lançamentos",
  "saldo disponível R$ 1.234,56",
  "período de visualização: 01/11/2026 até 30/11/2026",
];

describe("parseCurrency", () => {
  it("converte o formato brasileiro em número", () => {
    expect(parseCurrency("1.234,56")).toBe(1234.56);
    expect(parseCurrency("-89,90")).toBe(-89.9);
    expect(parseCurrency("0,01")).toBe(0.01);
  });
});

describe("isoDate", () => {
  it("converte dd/mm/aaaa para aaaa-mm-dd", () => {
    expect(isoDate("05/11/2026")).toBe("2026-11-05");
  });
});

describe("pageLines", () => {
  const item = (str: string, x: number, y: number) => ({
    str,
    transform: [1, 0, 0, 1, x, y],
  });

  it("agrupa por altura, ordena de cima para baixo e da esquerda para a direita", () => {
    const lines = pageLines([
      item("-50,00", 300, 100),
      item("05/11/2026", 10, 101),
      item("MERCADO", 100, 99),
      item("extrato conta", 10, 500),
      item("   ", 10, 300),
    ]);
    expect(lines).toEqual(["extrato conta", "05/11/2026 MERCADO -50,00"]);
  });
});

describe("parseStatementLines", () => {
  it("lê saldo, período e lançamentos", async () => {
    const result = await parseStatementLines([
      ...header,
      "03/11/2026 PIX RECEBIDO JOAO 2.500,00",
      "04/11/2026 MERCADO CENTRAL -150,35 2.349,65",
      "04/11/2026 SALDO DO DIA 2.349,65",
    ]);

    expect(result.balance).toBe(1234.56);
    expect(result.periodStart).toBe("2026-11-01");
    expect(result.periodEnd).toBe("2026-11-30");
    expect(result.transactions).toHaveLength(2);
    expect(result.transactions[0]).toMatchObject({
      kind: "income",
      value: 2500,
      description: "PIX RECEBIDO JOAO",
      date: "2026-11-03",
      category: "Não categorizado",
    });
    expect(result.transactions[1]).toMatchObject({
      kind: "expense",
      value: 150.35,
      description: "MERCADO CENTRAL",
    });
  });

  it("gera ids estáveis e distintos para lançamentos repetidos no mesmo dia", async () => {
    const lines = [
      ...header,
      "10/11/2026 CAFE -8,00",
      "10/11/2026 CAFE -8,00",
    ];
    const first = await parseStatementLines(lines);
    const second = await parseStatementLines(lines);

    const ids = first.transactions.map((t) => t.id);
    expect(new Set(ids).size).toBe(2);
    expect(ids).toEqual(second.transactions.map((t) => t.id));
    expect(ids[0]).toMatch(/^itau-[0-9a-f]{40}$/);
  });

  it("ignora lançamentos com valor zero", async () => {
    const result = await parseStatementLines([
      ...header,
      "10/11/2026 TARIFA ESTORNADA 0,00",
      "11/11/2026 PADARIA -12,00",
    ]);
    expect(result.transactions.map((t) => t.description)).toEqual(["PADARIA"]);
  });

  it("deixa o período vazio quando ele não aparece", async () => {
    const result = await parseStatementLines([
      "extrato conta / lançamentos",
      "R$ 10,00",
      "11/11/2026 PADARIA -12,00",
    ]);
    expect(result.periodStart).toBe("");
    expect(result.periodEnd).toBe("");
  });

  it("recusa PDFs que não são extrato Itaú", async () => {
    await expect(parseStatementLines(["fatura do cartão"])).rejects.toThrow(
      "modelo de extrato Itaú",
    );
  });

  it("recusa extrato sem saldo", async () => {
    await expect(
      parseStatementLines(["extrato conta / lançamentos", "11/11/2026 PADARIA -12,00"]),
    ).rejects.toThrow("saldo");
  });

  it("recusa extrato sem lançamentos", async () => {
    await expect(parseStatementLines(header)).rejects.toThrow("Nenhum lançamento");
  });
});
