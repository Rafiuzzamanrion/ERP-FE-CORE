import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/test/render";

import { SeriesMark } from "../chart/series-mark";
import { ChartCard } from "../chart-card";
import { DeltaChip } from "../delta-chip";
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
  it("shows the figure, the change, the history and the footnote", () => {
    renderWithProviders(
      <StatCard
        label="People"
        value="42"
        delta={{ label: "-5%", direction: "down" }}
        history={[1, 2]}
        footnote="vs November"
      />
    );
    expect(screen.getByText("42")).toHaveClass("tabular-nums");
    expect(screen.getByText("-5%")).toBeInTheDocument();
    expect(screen.getByText("vs November")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "People" })).toBeInTheDocument();
  });
});

describe("DeltaChip", () => {
  it.each([
    ["up", undefined, "text-success"],
    ["down", undefined, "text-warning"],
    ["up", "down", "text-warning"],
    ["down", "down", "text-success"],
    ["flat", undefined, "text-muted-foreground"],
  ] as const)("%s with good=%s is %s", (direction, good, tone) => {
    renderWithProviders(
      <DeltaChip label="5%" direction={direction} good={good} />
    );
    expect(screen.getByText("5%")).toHaveClass(tone);
  });
});

describe("SeriesMark", () => {
  it("has the colour of its series, and leaves the words to its neighbour", () => {
    const { container } = renderWithProviders(
      <SeriesMark series={1} className="mt-1" />
    );
    const mark = container.querySelector(".bg-chart-2");
    expect(mark).toHaveClass("mt-1");
    expect(mark).toHaveAttribute("aria-hidden", "true");
  });
});

describe("ChartCard", () => {
  it("lists the parts of a donut with their share", () => {
    renderWithProviders(
      <ChartCard
        type="donut"
        title="Channels"
        action="2 files"
        note="Split by channel"
        center={{ label: "4 people", value: "2 channels" }}
        data={[
          { key: "bank", label: "Bank", value: 75 },
          { key: "cash", label: "Cash", value: 25 },
        ]}
        formatValue={(value) => `৳${value}`}
      />
    );
    const [bank, cash] = screen.getAllByRole("listitem");
    expect(bank).toHaveTextContent("Bank৳7575%");
    expect(cash).toHaveTextContent("Cash৳2525%");
    for (const text of ["2 files", "2 channels", "Split by channel"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("has a headline above the chart", () => {
    renderWithProviders(
      <ChartCard
        type="area"
        title="Trend"
        headline={{ value: "৳9", label: "this month" }}
        data={[{ month: "Jan", pay: 9 }]}
        category={{ key: "month", label: "Month" }}
        series={[{ key: "pay", label: "Pay" }]}
      />
    );
    expect(screen.getByText("৳9")).toBeInTheDocument();
    expect(screen.getByText("this month")).toBeInTheDocument();
  });

  it.each(["bar", "line", "area"] as const)(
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
