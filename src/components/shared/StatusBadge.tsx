import { PatientStatus, PatientClassification } from "@/types/patient";

const statusConfig: Record<PatientStatus, { label: string; className: string }> = {
  novo: { label: "Novo", className: "bg-info/15 text-info" },
  em_contato: { label: "Em contato", className: "bg-warning/15 text-warning" },
  agendado: { label: "Agendado", className: "bg-primary/15 text-primary" },
  convertido: { label: "Convertido", className: "bg-success/15 text-success" },
  perdido: { label: "Perdido", className: "bg-destructive/15 text-destructive" },
};

const classificationConfig: Record<PatientClassification, { label: string; className: string }> = {
  quente: { label: "🔥 Quente", className: "bg-hot/15 text-hot" },
  morno: { label: "🌤 Morno", className: "bg-warm/15 text-warm" },
  frio: { label: "❄️ Frio", className: "bg-cold/15 text-cold" },
};

export function StatusBadge({ status }: { status: PatientStatus }) {
  const config = statusConfig[status];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}

export function ClassificationBadge({ classification }: { classification: PatientClassification }) {
  const config = classificationConfig[classification];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}
