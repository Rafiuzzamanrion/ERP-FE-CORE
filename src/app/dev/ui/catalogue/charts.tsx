"use client";

import { ChartCard } from "@/components/shared/chart-card";
import { SeriesMark } from "@/components/shared/chart/series-mark";
import { Money } from "@/components/shared/money";
import { Sparkline } from "@/components/shared/sparkline";
import { StatCard } from "@/components/shared/stat-card";
import { formatMoney } from "@/lib/money";

import { Demo, Group, Pair } from "./parts";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map(
  (month, index) => ({
    month,
    sales: 4_200_000 + index * 610_000,
    costs: 3_100_000 + (index % 3) * 420_000,
  })
);
const category = { key: "month", label: "Month" };
const sales = [{ key: "sales", label: "Sales" }];
const channels = ["Bank", "bKash", "Nagad", "Cash", "Others"];

export function Charts() {
  return (
    <Group id="charts" title="Charts">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="People"
          value="1,284"
          delta={{ label: "+12%", direction: "up" }}
          history={[12, 14, 13, 17, 16, 21, 24]}
          footnote="vs last month"
        />
        <StatCard
          label="Payroll"
          value={<Money isWhole amount={1_845_000_00} />}
          delta={{ label: "+4%", direction: "up", good: "down" }}
          history={[30, 31, 31, 33, 32, 34, 36]}
          footnote="vs last month"
        />
        <StatCard label="Open tasks" value="37" />
      </div>
      <Pair>
        <ChartCard
          title="Sales and costs"
          description="First half of 2026"
          data={months}
          category={category}
          series={[...sales, { key: "costs", label: "Costs" }]}
          formatValue={(value) => formatMoney(value)}
        />
        <ChartCard
          title="Sales"
          type="line"
          data={months}
          category={category}
          series={sales}
          formatValue={(value) => formatMoney(value)}
        />
        <ChartCard
          title="Sales as an area"
          type="area"
          data={months}
          category={category}
          series={sales}
          headline={{ value: "৳72,500", label: "in June" }}
          formatValue={(value) => formatMoney(value, "BDT", 0)}
        />
        <ChartCard
          title="People by team"
          type="donut"
          center={{ label: "People", value: "100" }}
          data={[
            { key: "sales", label: "Sales", value: 48 },
            { key: "finance", label: "Finance", value: 32 },
            { key: "people", label: "People", value: 20 },
          ]}
        />
      </Pair>
      <Demo name="shared/chart/series-mark, shared/sparkline">
        {channels.map((channel, index) => (
          <span key={channel} className="flex items-center gap-2 text-sm">
            <SeriesMark series={index} /> {channel}
          </span>
        ))}
        <Sparkline
          className="w-40"
          label="A rising line"
          data={[12, 14, 13, 17, 16, 21, 24]}
        />
      </Demo>
    </Group>
  );
}
