export type ChartSeries = { key: string };
export type ChartState = "loading" | "error" | "empty" | "ready";

/** Keeps zero-valued real series separate from fabricated chart structure. */
export function getChartState(
  data: Array<Record<string, unknown>>,
  series: ChartSeries[],
  loading: boolean,
  error: string | null,
): ChartState {
  if (loading) return "loading";
  if (error) return "error";
  const hasActivity = data.some((row) =>
    series.some((definition) => Number(row?.[definition.key] || 0) !== 0),
  );
  return hasActivity ? "ready" : "empty";
}
