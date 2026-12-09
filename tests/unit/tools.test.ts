import { describe, it, expect } from "vitest";
import { executeServerTool } from "@/lib/tools/registry";

describe("AI Tool Registry", () => {
  it("evaluates safe math expressions in calculator", async () => {
    const res = await executeServerTool("calculator", {
      expression: "(10 + 5) * 2 + sqrt(144)",
    });
    expect((res.result as { value: number }).value).toBe(42);
  });

  it("rejects arbitrary code injection in calculator", async () => {
    await expect(
      executeServerTool("calculator", {
        expression: "process.exit(1)",
      })
    ).rejects.toThrow();
  });

  it("converts units accurately", async () => {
    const temp = await executeServerTool("unit_converter", {
      value: 100,
      fromUnit: "c",
      toUnit: "f",
    });
    expect((temp.result as { value: number }).value).toBe(212);

    const dist = await executeServerTool("unit_converter", {
      value: 5,
      fromUnit: "km",
      toUnit: "m",
    });
    expect((dist.result as { value: number }).value).toBe(5000);
  });

  it("generates structured chart data", async () => {
    const chart = await executeServerTool("generate_chart_data", {
      title: "Monthly Revenue",
      chartType: "bar",
      labels: ["Jan", "Feb"],
      values: [1000, 1500],
    });
    expect((chart.result as { data: unknown[] }).data).toHaveLength(2);
  });
});
