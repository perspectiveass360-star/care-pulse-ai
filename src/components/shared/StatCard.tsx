import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: "up" | "down" | "neutral";
  accentColor?: string;
}

export default function StatCard({ title, value, subtitle, icon: Icon, accentColor }: StatCardProps) {
  return (
    <div className="elevated-card rounded-xl p-5 animate-fade-in">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${accentColor || "bg-primary/10"}`}>
          <Icon className={`h-5 w-5 ${accentColor ? "" : "text-primary"}`} />
        </div>
      </div>
    </div>
  );
}
