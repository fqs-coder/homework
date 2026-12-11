import { createRoot } from "react-dom/client";
import { ProbabilityPage } from "@/components/probability-page";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Offline page root is missing.");
}

createRoot(container).render(<ProbabilityPage />);
