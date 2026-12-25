import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sidebarPath = path.join(root, "src", "components", "layout", "Sidebar.tsx");
const sidebar = fs.readFileSync(sidebarPath, "utf8");
const requiredRoutes = [
  "/", "/customers/all", "/customers/new", "/customers/club-members",
  "/campaigns/list-campaigns", "/campaigns/new-campaigns", "/campaigns/campaigns-full-report",
  "/sales-marketing/promotions", "/sales-marketing/permanent-discount", "/sales-marketing/flash-offers",
  "/sales-marketing/smart-bundle", "/sales-marketing/intent-marketing", "/sales-marketing/seasonal-calendar",
  "/sales-marketing/quick-broadcast", "/rewards/new", "/rewards/new-ai", "/rewards/prizes",
  "/rewards/lottery", "/scoring", "/sales-reports/summary", "/sales-reports/generate",
  "/sales-reports/visit-behavior", "/finance/history", "/finance/transactions", "/support/tickets",
  "/support/open", "/support/new", "/help", "/server-connection",
];

for (const route of requiredRoutes) {
  if (!new RegExp(`href\\s*:\\s*"${route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(sidebar)) {
    throw new Error(`Sidebar route missing: ${route}`);
  }

  if (route !== "/" && !fs.existsSync(path.join(root, "src", "app", "(app)", route, "page.tsx"))) {
    throw new Error(`Sidebar route has no page: ${route}`);
  }
}

const uiLabPath = path.join(root, "src", "app", "(app)", "ui-lab", "buttons", "page.tsx");
if (fs.existsSync(uiLabPath) || sidebar.includes("/ui-lab")) {
  throw new Error("Developer UI Lab must not be exposed in the production panel.");
}

console.log("Panel navigation regression checks passed.");
