export type PatientStatus = "novo" | "em_contato" | "agendado" | "convertido" | "perdido";
export type PatientClassification = "quente" | "morno" | "frio";
export type PaymentType = "particular" | "convenio";

export interface Patient {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  birthday?: string;
  lastProcedure: string;
  lastVisitDate: string;
  paymentType: PaymentType;
  notes: string;
  status: PatientStatus;
  classification?: PatientClassification;
  priorityScore?: number;
  aiAnalysis?: string;
  aiMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InteractionLog {
  id: string;
  patientId: string;
  type: "ligacao" | "whatsapp" | "email" | "sms" | "presencial";
  notes: string;
  createdAt: string;
}

export interface ReactivationItem {
  id: string;
  patientId: string;
  reason: string;
  suggestedMessage: string;
  priority: number;
  contacted: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalPatients: number;
  activePatients: number;
  inactivePatients: number;
  reactivationPending: number;
  conversionRate: number;
  byClassification: { quente: number; morno: number; frio: number };
  byStatus: Record<PatientStatus, number>;
  birthdaysThisWeek: Patient[];
}

export const STATUS_COLUMNS: { key: PatientStatus; label: string }[] = [
  { key: "novo", label: "Novo" },
  { key: "em_contato", label: "Em Contato" },
  { key: "agendado", label: "Agendado" },
  { key: "convertido", label: "Convertido" },
  { key: "perdido", label: "Perdido" },
];
