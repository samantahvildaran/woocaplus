// app/ai/suggestion/[id]/page.tsx
import { notFound } from "next/navigation";
import { getSuggestionById } from "@/data/ai-sales-assistant";
import SuggestionDetails from "@/components/ai/SuggestionDetails";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SuggestionPage({ params }: PageProps) {
  const { id } = await params;
  const suggestion = getSuggestionById(id);

  if (!suggestion) {
    notFound();
  }

  return <SuggestionDetails suggestion={suggestion} />;
}
