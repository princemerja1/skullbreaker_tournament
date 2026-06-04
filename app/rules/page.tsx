import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const rules = [
  {
    title: "Squad Format",
    body: "Only squad (4-player) teams are eligible. Each team must register exactly 4 main players. One optional substitute may be listed.",
  },
  {
    title: "One Team Per Player",
    body: "A single BGMI ID cannot be registered on more than one team. Duplicate IDs across teams will result in disqualification.",
  },
  {
    title: "Registration & Payment",
    body: "Registration is confirmed only after successful online payment. Team slots are limited to 16 on a first-paid basis.",
  },
  {
    title: "Prize Distribution",
    body: "Prizes are distributed after match results are verified by organizers. 1st: ₹200, 2nd: ₹100, 3rd: ₹50, 4th: Free slot in next tournament.",
  },
  {
    title: "Refunds",
    body: "No refunds after registration closes or once the tournament has started.",
  },
  {
    title: "Final Authority",
    body: "All disputes are resolved by tournament organizers. Their decision is final and binding.",
  },
];

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 text-center text-3xl font-bold text-brand">Tournament Rules</h1>
      <div className="space-y-4">
        {rules.map((rule) => (
          <Card key={rule.title}>
            <CardHeader>
              <CardTitle className="text-lg">{rule.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-zinc-400">{rule.body}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
