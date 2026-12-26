import { Badge } from "@/components/ui/badge";

export function MissingRateBadge() {
  return (
    <Badge
      variant="outline"
      className="shrink-0 border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300"
    >
      Rate needed
    </Badge>
  );
}
