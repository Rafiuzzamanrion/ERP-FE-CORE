import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/test/render";

import { ChartCard } from "../chart-card";
import { Sparkline } from "../sparkline";
import { StatCard } from "../stat-card";

describe("Sparkline", () => {
  it("is one named picture", () => {
    renderWithProviders(<Sparkline data={[1, 3, 2]} label="Sales" />);
    expect(screen.getByRole("img", { name: "Sales" })).toBeInTheDocument();
  });

  it("shows nothing without data", () => {
    renderWithProviders(<Sparkline data={[]} label="Sales" />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("StatCard", () => {
  it("shows the figure, the trend and the history", () => {
    renderWithProviders(
      <StatCard
        title="People"
        value="42"
        trend={{ label: "5% fewer", direction: "down", isGood: false }}
        history={[1, 2]}
      />
    );
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("5% fewer")).toHaveClass("text-destructive");
    expect(screen.getByRole("img", { name: "People" })).toBeInTheDocument();
  });
});

describe("ChartCard", () => {
  it.each(["bar", "line"] as const)(
    "gives a %s chart's numbers as a table too",
    (type) => {
      renderWithProviders(
        <ChartCard
          type={type}
          title="Sales"
          data={[
            { month: "Jan", sales: 10, costs: 4 },
            { month: "Feb", sales: 20, costs: 5 },
          ]}
          category={{ key: "month", label: "Month" }}
          series={[
            { key: "sales", label: "Sales" },
            { key: "costs", label: "Costs" },
          ]}
          formatValue={(value) => `৳${value}`}
        />
      );
      const table = screen.getByRole("table", { name: "Sales" });
      const row = within(table).getByRole("row", { name: /Feb/ });
      expect(row).toHaveTextContent("৳20");
      expect(row).toHaveTextContent("৳5");
    }
  );
});
