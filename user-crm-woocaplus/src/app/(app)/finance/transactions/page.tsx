import { redirect } from "next/navigation";

/** Legacy URL retained without preserving its former static data source. */
export default function FinanceTransactionsRedirect() {
  redirect("/finance/history");
}
