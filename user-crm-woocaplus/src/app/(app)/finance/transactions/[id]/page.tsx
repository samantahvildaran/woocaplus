import { redirect } from "next/navigation";

/** Ledger details are shown in the authenticated finance history until a dedicated API detail route is added. */
export default function FinanceTransactionRedirect() {
  redirect("/finance/history");
}
