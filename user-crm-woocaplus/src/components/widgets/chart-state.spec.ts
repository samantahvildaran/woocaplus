import { getChartState } from "./chart-state";

describe("getChartState", () => {
  const series = [{ key: "orders" }, { key: "members" }];

  it("keeps a real zero-valued series out of the chart canvas", () => {
    expect(getChartState([{ orders: 0, members: 0 }], series, false, null)).toBe("empty");
  });

  it("prioritizes loading and request errors over old data", () => {
    expect(getChartState([{ orders: 5 }], series, true, null)).toBe("loading");
    expect(getChartState([{ orders: 5 }], series, false, "خطا")).toBe("error");
  });

  it("renders only when an authoritative series has activity", () => {
    expect(getChartState([{ orders: 0, members: 2 }], series, false, null)).toBe("ready");
  });
});
