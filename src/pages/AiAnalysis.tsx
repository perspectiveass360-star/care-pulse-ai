import { useEffect, useState } from "react";
import { Brain, Zap, TrendingUp, AlertTriangle } from "lucide-react";
import { getPatients, classifyAllPatients, getDashboardStats } from "@/lib/patientStore";
import { Patient } from "@/types/patient";
import { Button } from "@/components/ui/button";
import { ClassificationBadge } from "@/components/shared/StatusBadge";
import { toast } from "sonner";

interface Insight {
  icon: typeof Brain;
  title: string;
  description: string;
  type: "info" | "warning" | "success";
}

export default function AiAnalysis() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    setPatients(getPatients());
  }, []);

  const runAnalysis = () => {
    setAnalyzing(true);
    setTimeout(() => {
      const classified = classifyAllPatients();
      setPatients(classified);
      const stats = getDashboardStats();

      const newInsights: Insight[] = [];

      if (stats.inactivePatients > stats.activePatients) {
        newInsights.push({
          icon: AlertTriangle,
          title: "Alta taxa de inatividade",
          description: `${stats.inactivePatients} pacientes inativos contra ${stats.activePatients} ativos. Recomendamos uma campanha de reativação urgente.`,
          type: "warning",
        });
      }

      if (stats.byClassification.frio > 0) {
        newInsights.push({
          icon: Zap,
          title: `${stats.byClassification.frio} pacientes frios detectados`,
          description: "Esses pacientes não visitam a clínica há mais de 90 dias. Uma mensagem personalizada pode recuperar até 30% deles.",
          type: "info",
        });
      }

      if (stats.conversionRate > 20) {
        newInsights.push({
          icon: TrendingUp,
          title: `Taxa de conversão: ${stats.conversionRate}%`,
          description: "Boa taxa de conversão! Continue focando nos pacientes quentes para manter o crescimento.",
          type: "success",
        });
      }

      const particularCount = classified.filter((p) => p.paymentType === "particular").length;
      if (particularCount > classified.length * 0.4) {
        newInsights.push({
          icon: TrendingUp,
          title: "Alto potencial de LTV",
          description: `${particularCount} pacientes são particulares — foco em fidelização pode aumentar significativamente a receita.`,
          type: "success",
        });
      }

      newInsights.push({
        icon: Brain,
        title: "Recomendação de IA",
        description: "Com base nos dados, sugerimos priorizar contato com pacientes mornos via WhatsApp nos próximos 7 dias. Taxa de resposta estimada: 45%.",
        type: "info",
      });

      setInsights(newInsights);
      setAnalyzing(false);
      toast.success("Análise concluída com sucesso!");
    }, 1500);
  };

  const typeStyles = {
    info: "border-l-info bg-info/5",
    warning: "border-l-warning bg-warning/5",
    success: "border-l-success bg-success/5",
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Análise com IA</h1>
          <p className="text-muted-foreground mt-1">Inteligência artificial aplicada aos dados da sua clínica</p>
        </div>
        <Button onClick={runAnalysis} disabled={analyzing}>
          <Brain className={`h-4 w-4 mr-2 ${analyzing ? "animate-pulse-soft" : ""}`} />
          {analyzing ? "Analisando..." : "Executar Análise"}
        </Button>
      </div>

      {insights.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-foreground">Insights Gerados</h3>
          {insights.map((insight, i) => (
            <div key={i} className={`elevated-card rounded-xl p-5 border-l-4 ${typeStyles[insight.type]} animate-slide-in`} style={{ animationDelay: `${i * 100}ms` }}>
              <div className="flex items-start gap-3">
                <insight.icon className="h-5 w-5 mt-0.5 text-foreground/70" />
                <div>
                  <h4 className="font-medium text-foreground">{insight.title}</h4>
                  <p className="text-sm text-muted-foreground mt-1">{insight.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="elevated-card rounded-xl p-6">
        <h3 className="font-semibold text-foreground mb-4">Classificação Automática</h3>
        <div className="grid gap-2">
          {patients.slice(0, 10).map((p) => (
            <div key={p.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                  {p.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.lastProcedure}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {p.classification && <ClassificationBadge classification={p.classification} />}
                <span className="text-xs text-muted-foreground">Score: {p.priorityScore}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
