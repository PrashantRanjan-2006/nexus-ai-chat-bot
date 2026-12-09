import { z } from "zod";
import { Type, type FunctionDeclaration } from "@google/genai";

export interface ToolExecutionResult {
  name: string;
  args: Record<string, unknown>;
  result: unknown;
  requiresConfirmation?: boolean;
}

export const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "calculator",
    description:
      "Safely evaluate a mathematical arithmetic expression (supports +, -, *, /, ^, %, parentheses, sqrt, sin, cos, log, abs, round).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        expression: {
          type: Type.STRING,
          description: "Mathematical expression to evaluate, e.g., '(125 * 1.18) + sqrt(144)'",
        },
      },
      required: ["expression"],
    },
  },
  {
    name: "unit_converter",
    description: "Convert values between common units of length, weight, temperature, or digital storage.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        value: { type: Type.NUMBER, description: "Numeric value to convert" },
        fromUnit: { type: Type.STRING, description: "Source unit (e.g. km, miles, kg, lbs, c, f, mb, gb)" },
        toUnit: { type: Type.STRING, description: "Target unit" },
      },
      required: ["value", "fromUnit", "toUnit"],
    },
  },
  {
    name: "get_current_datetime",
    description: "Get the current date and time in a specified IANA timezone.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        timezone: {
          type: Type.STRING,
          description: "IANA timezone string, e.g., 'UTC', 'Asia/Kolkata', 'America/New_York'",
        },
      },
    },
  },
  {
    name: "generate_chart_data",
    description:
      "Format structured numerical data into a JSON chart specification for interactive rendering.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Chart title" },
        chartType: {
          type: Type.STRING,
          description: "One of: bar, line, area",
        },
        labels: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "X-axis category labels",
        },
        values: {
          type: Type.ARRAY,
          items: { type: Type.NUMBER },
          description: "Numeric values matching labels",
        },
        seriesName: { type: Type.STRING, description: "Name of the metric series" },
      },
      required: ["title", "chartType", "labels", "values"],
    },
  },
];

const calculatorSchema = z.object({
  expression: z.string().min(1).max(200),
});

const unitConverterSchema = z.object({
  value: z.number().finite(),
  fromUnit: z.string().min(1).max(20),
  toUnit: z.string().min(1).max(20),
});

const datetimeSchema = z.object({
  timezone: z.string().max(60).optional(),
});

const chartSchema = z.object({
  title: z.string().min(1).max(120),
  chartType: z.enum(["bar", "line", "area"]),
  labels: z.array(z.string()).min(1).max(50),
  values: z.array(z.number().finite()).min(1).max(50),
  seriesName: z.string().optional(),
});

function safeEvaluateMath(expr: string): number {
  const sanitized = expr
    .replace(/\s+/g, "")
    .replace(/\^/g, "**")
    .replace(/sqrt\(/gi, "Math.sqrt(")
    .replace(/abs\(/gi, "Math.abs(")
    .replace(/round\(/gi, "Math.round(")
    .replace(/sin\(/gi, "Math.sin(")
    .replace(/cos\(/gi, "Math.cos(")
    .replace(/log\(/gi, "Math.log10(")
    .replace(/pi/gi, "Math.PI");

  // Strict allowlist: only digits, operators, parens, decimal point, and Math.* functions
  const stripped = sanitized.replace(/Math\.(sqrt|abs|round|sin|cos|log10|PI)/g, "");
  if (!/^[0-9+\-*/().%]+$/.test(stripped)) {
    throw new Error("Invalid characters in mathematical expression");
  }

  const fn = new Function(`"use strict"; return (${sanitized});`);
  const result = fn();
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error("Expression did not evaluate to a finite number");
  }
  return Number(result.toPrecision(12));
}

const LENGTH_TO_M: Record<string, number> = {
  m: 1,
  km: 1000,
  cm: 0.01,
  mm: 0.001,
  miles: 1609.344,
  mile: 1609.344,
  mi: 1609.344,
  ft: 0.3048,
  inch: 0.0254,
  in: 0.0254,
};

const WEIGHT_TO_KG: Record<string, number> = {
  kg: 1,
  g: 0.001,
  mg: 0.000001,
  lbs: 0.45359237,
  lb: 0.45359237,
  oz: 0.0283495,
};

const DATA_TO_BYTES: Record<string, number> = {
  b: 1,
  kb: 1024,
  mb: 1024 ** 2,
  gb: 1024 ** 3,
  tb: 1024 ** 4,
};

function convertUnits(value: number, from: string, to: string) {
  const f = from.toLowerCase().trim();
  const t = to.toLowerCase().trim();

  if (f === t) return { value, unit: to };

  // Temperature
  if (["c", "celsius"].includes(f) && ["f", "fahrenheit"].includes(t)) {
    return { value: Number(((value * 9) / 5 + 32).toFixed(4)), unit: "F" };
  }
  if (["f", "fahrenheit"].includes(f) && ["c", "celsius"].includes(t)) {
    return { value: Number((((value - 32) * 5) / 9).toFixed(4)), unit: "C" };
  }
  if (["c", "celsius"].includes(f) && ["k", "kelvin"].includes(t)) {
    return { value: Number((value + 273.15).toFixed(4)), unit: "K" };
  }

  if (f in LENGTH_TO_M && t in LENGTH_TO_M) {
    const meters = value * LENGTH_TO_M[f];
    return { value: Number((meters / LENGTH_TO_M[t]).toFixed(6)), unit: to };
  }
  if (f in WEIGHT_TO_KG && t in WEIGHT_TO_KG) {
    const kg = value * WEIGHT_TO_KG[f];
    return { value: Number((kg / WEIGHT_TO_KG[t]).toFixed(6)), unit: to };
  }
  if (f in DATA_TO_BYTES && t in DATA_TO_BYTES) {
    const bytes = value * DATA_TO_BYTES[f];
    return { value: Number((bytes / DATA_TO_BYTES[t]).toFixed(6)), unit: to };
  }

  throw new Error(`Unsupported unit conversion from ${from} to ${to}`);
}

export async function executeServerTool(
  name: string,
  rawArgs: Record<string, unknown>
): Promise<ToolExecutionResult> {
  switch (name) {
    case "calculator": {
      const parsed = calculatorSchema.parse(rawArgs);
      const value = safeEvaluateMath(parsed.expression);
      return { name, args: parsed, result: { expression: parsed.expression, value } };
    }
    case "unit_converter": {
      const parsed = unitConverterSchema.parse(rawArgs);
      const converted = convertUnits(parsed.value, parsed.fromUnit, parsed.toUnit);
      return { name, args: parsed, result: converted };
    }
    case "get_current_datetime": {
      const parsed = datetimeSchema.parse(rawArgs);
      const tz = parsed.timezone || "UTC";
      const now = new Date();
      try {
        const formatted = new Intl.DateTimeFormat("en-US", {
          timeZone: tz,
          dateStyle: "full",
          timeStyle: "long",
        }).format(now);
        return { name, args: parsed, result: { timezone: tz, formatted, iso: now.toISOString() } };
      } catch {
        return { name, args: parsed, result: { timezone: "UTC", formatted: now.toUTCString(), iso: now.toISOString() } };
      }
    }
    case "generate_chart_data": {
      const parsed = chartSchema.parse(rawArgs);
      const data = parsed.labels.map((label, idx) => ({
        name: label,
        value: parsed.values[idx] ?? 0,
      }));
      return {
        name,
        args: parsed,
        result: {
          title: parsed.title,
          chartType: parsed.chartType,
          seriesName: parsed.seriesName || "Value",
          data,
        },
      };
    }
    default:
      throw new Error(`Unknown or unauthorized tool: ${name}`);
  }
}
