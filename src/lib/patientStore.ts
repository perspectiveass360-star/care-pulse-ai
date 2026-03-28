import { Patient, InteractionLog, ReactivationItem, PatientClassification, DashboardStats } from "@/types/patient";

const PATIENTS_KEY = "medpulse_patients";
const INTERACTIONS_KEY = "medpulse_interactions";
const REACTIVATION_KEY = "medpulse_reactivation";
const AI_SETTINGS_KEY = "medpulse_ai_settings";
const CLINIC_INFO_KEY = "medpulse_clinic_info";

function generateId(): string {
  return crypto.randomUUID();
}

// AI SETTINGS
export interface AiSettings {
  provider: "lovable" | "openai" | "gemini";
  apiKey?: string;
  model?: string;
}

export function getAiSettings(): AiSettings {
  const data = localStorage.getItem(AI_SETTINGS_KEY);
  return data ? JSON.parse(data) : { provider: "lovable" };
}

export function saveAiSettings(settings: AiSettings) {
  localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
}

// CLINIC INFO
export interface ClinicInfo {
  name: string;
  about: string;
}

export function getClinicInfo(): ClinicInfo {
  const data = localStorage.getItem(CLINIC_INFO_KEY);
  return data ? JSON.parse(data) : { name: "", about: "" };
}

export function saveClinicInfo(info: ClinicInfo) {
  localStorage.setItem(CLINIC_INFO_KEY, JSON.stringify(info));
}

// PATIENTS
export function getPatients(): Patient[] {
  const data = localStorage.getItem(PATIENTS_KEY);
  return data ? JSON.parse(data) : [];
}

export function savePatients(patients: Patient[]) {
  localStorage.setItem(PATIENTS_KEY, JSON.stringify(patients));
}

export function addPatient(patient: Omit<Patient, "id" | "createdAt" | "updatedAt">): Patient {
  const patients = getPatients();
  const newPatient: Patient = {
    ...patient,
    id: generateId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  patients.push(newPatient);
  savePatients(patients);
  return newPatient;
}

export function updatePatient(id: string, updates: Partial<Patient>): Patient | null {
  const patients = getPatients();
  const idx = patients.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  patients[idx] = { ...patients[idx], ...updates, updatedAt: new Date().toISOString() };
  savePatients(patients);
  return patients[idx];
}

export function deletePatient(id: string) {
  const patients = getPatients().filter((p) => p.id !== id);
  savePatients(patients);
}

export function importPatientsFromCSV(csvText: string): Patient[] {
  const lines = csvText.trim().split("\n");
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const patients = getPatients();
  const imported: Patient[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, j) => (row[h] = values[j] || ""));

    const newPatient: Patient = {
      id: generateId(),
      name: row["name"] || row["nome"] || `Paciente ${i}`,
      email: row["email"] || "",
      phone: row["phone"] || row["telefone"] || "",
      birthday: row["birthday"] || row["aniversario"] || row["data_nascimento"] || "",
      lastProcedure: row["lastprocedure"] || row["procedimento"] || "",
      lastVisitDate: row["lastvisitdate"] || row["ultima_visita"] || new Date().toISOString().split("T")[0],
      paymentType: (row["paymenttype"] || row["pagamento"] || "particular") as any,
      notes: row["notes"] || row["observacoes"] || "",
      status: "novo",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    patients.push(newPatient);
    imported.push(newPatient);
  }
  savePatients(patients);
  return imported;
}

// CLASSIFICATION ENGINE
export function classifyPatient(patient: Patient): PatientClassification {
  const daysSinceVisit = Math.floor(
    (Date.now() - new Date(patient.lastVisitDate).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (daysSinceVisit <= 30) return "quente";
  if (daysSinceVisit <= 90) return "morno";
  return "frio";
}

export function calculatePriorityScore(patient: Patient): number {
  const daysSince = Math.floor(
    (Date.now() - new Date(patient.lastVisitDate).getTime()) / (1000 * 60 * 60 * 24)
  );
  let score = 0;
  if (daysSince > 180) score += 40;
  else if (daysSince > 90) score += 30;
  else if (daysSince > 30) score += 15;
  if (patient.paymentType === "particular") score += 20;
  else if (patient.paymentType === "convenio") score += 10;
  if (patient.status === "novo") score += 10;
  if (patient.status === "em_contato") score += 5;
  return Math.min(score, 100);
}

export function classifyAllPatients(): Patient[] {
  const patients = getPatients();
  const updated = patients.map((p) => ({
    ...p,
    classification: classifyPatient(p),
    priorityScore: calculatePriorityScore(p),
    updatedAt: new Date().toISOString(),
  }));
  savePatients(updated);
  return updated;
}

// BIRTHDAY CHECK
export function getBirthdaysThisWeek(): Patient[] {
  const patients = getPatients();
  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  return patients.filter((p) => {
    if (!p.birthday) return false;
    const bday = new Date(p.birthday);
    const thisYearBday = new Date(now.getFullYear(), bday.getMonth(), bday.getDate());
    return thisYearBday >= now && thisYearBday <= weekFromNow;
  });
}

// INTERACTIONS
export function getInteractions(patientId?: string): InteractionLog[] {
  const data = localStorage.getItem(INTERACTIONS_KEY);
  const all: InteractionLog[] = data ? JSON.parse(data) : [];
  return patientId ? all.filter((i) => i.patientId === patientId) : all;
}

export function addInteraction(interaction: Omit<InteractionLog, "id" | "createdAt">): InteractionLog {
  const interactions = getInteractions();
  const newInteraction: InteractionLog = {
    ...interaction,
    id: generateId(),
    createdAt: new Date().toISOString(),
  };
  interactions.push(newInteraction);
  localStorage.setItem(INTERACTIONS_KEY, JSON.stringify(interactions));
  return newInteraction;
}

// REACTIVATION
export function getReactivationList(): ReactivationItem[] {
  const data = localStorage.getItem(REACTIVATION_KEY);
  return data ? JSON.parse(data) : [];
}

export function generateReactivationList(): ReactivationItem[] {
  const patients = classifyAllPatients();
  const inactive = patients.filter(
    (p) => p.classification === "frio" || p.classification === "morno"
  );
  inactive.sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0));

  const messages: Record<PatientClassification, (name: string, proc: string) => string> = {
    frio: (name, proc) =>
      `Olá ${name}! Sentimos sua falta na clínica. Faz tempo desde seu último ${proc}. Que tal agendar uma consulta de acompanhamento? Temos novidades que podem te interessar! 😊`,
    morno: (name, proc) =>
      `Oi ${name}! Como você está? Notamos que seu último ${proc} foi há algum tempo. Gostaríamos de convidá-lo(a) para uma avaliação. Temos horários disponíveis esta semana!`,
    quente: (name) =>
      `Olá ${name}! Tudo bem? Estamos com condições especiais este mês. Gostaria de saber mais?`,
  };

  const list: ReactivationItem[] = inactive.map((p) => ({
    id: generateId(),
    patientId: p.id,
    reason:
      p.classification === "frio"
        ? `Inativo há mais de 90 dias. Último procedimento: ${p.lastProcedure}`
        : `Paciente morno. Pode ser reativado com contato adequado.`,
    suggestedMessage: messages[p.classification || "frio"](p.name, p.lastProcedure),
    priority: p.priorityScore || 0,
    contacted: false,
    createdAt: new Date().toISOString(),
  }));

  localStorage.setItem(REACTIVATION_KEY, JSON.stringify(list));
  return list;
}

export function markReactivationContacted(id: string) {
  const list = getReactivationList();
  const idx = list.findIndex((r) => r.id === id);
  if (idx !== -1) {
    list[idx].contacted = true;
    localStorage.setItem(REACTIVATION_KEY, JSON.stringify(list));
  }
}

// DASHBOARD STATS
export function getDashboardStats(): DashboardStats {
  const patients = getPatients();
  const now = Date.now();
  const activeThreshold = 90 * 24 * 60 * 60 * 1000;

  const active = patients.filter((p) => now - new Date(p.lastVisitDate).getTime() <= activeThreshold);
  const inactive = patients.filter((p) => now - new Date(p.lastVisitDate).getTime() > activeThreshold);
  const reactivation = getReactivationList().filter((r) => !r.contacted);
  const converted = patients.filter((p) => p.status === "convertido");

  const byClassification = { quente: 0, morno: 0, frio: 0 };
  patients.forEach((p) => {
    const c = p.classification || classifyPatient(p);
    byClassification[c]++;
  });

  const byStatus = { novo: 0, em_contato: 0, agendado: 0, convertido: 0, perdido: 0 };
  patients.forEach((p) => byStatus[p.status]++);

  return {
    totalPatients: patients.length,
    activePatients: active.length,
    inactivePatients: inactive.length,
    reactivationPending: reactivation.length,
    conversionRate: patients.length > 0 ? Math.round((converted.length / patients.length) * 100) : 0,
    byClassification,
    byStatus,
    birthdaysThisWeek: getBirthdaysThisWeek(),
  };
}

// GENERATE LOCAL AI MESSAGE (fallback)
export function generateLocalMessage(patient: Patient): string {
  const classification = patient.classification || classifyPatient(patient);
  const daysSince = Math.floor(
    (Date.now() - new Date(patient.lastVisitDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  if (classification === "frio") {
    return `Olá ${patient.name}! Sentimos muito sua falta! Já se passaram ${daysSince} dias desde seu último ${patient.lastProcedure}. Gostaríamos muito de recebê-lo(a) novamente. Temos novidades e condições especiais para você! Que tal agendarmos uma consulta? 😊`;
  }
  if (classification === "morno") {
    return `Oi ${patient.name}! Tudo bem? Faz ${daysSince} dias desde seu último ${patient.lastProcedure}. Estamos com horários disponíveis esta semana e adoraríamos te ver novamente! Posso agendar um horário para você?`;
  }
  return `Olá ${patient.name}! Esperamos que esteja tudo bem! Passando para lembrar que estamos à disposição. Temos condições especiais este mês. Gostaria de saber mais?`;
}

export function generateLocalAnalysis(patient: Patient): string {
  const classification = patient.classification || classifyPatient(patient);
  const daysSince = Math.floor(
    (Date.now() - new Date(patient.lastVisitDate).getTime()) / (1000 * 60 * 60 * 24)
  );
  const score = patient.priorityScore || calculatePriorityScore(patient);

  let analysis = `📊 **Análise do Paciente**\n\n`;
  analysis += `• Classificação: ${classification.toUpperCase()}\n`;
  analysis += `• Dias sem visita: ${daysSince}\n`;
  analysis += `• Score de prioridade: ${score}/100\n`;
  analysis += `• Tipo de pagamento: ${patient.paymentType === "particular" ? "Particular" : "Convênio"}\n\n`;

  if (classification === "frio") {
    analysis += `⚠️ **Atenção**: Paciente inativo há mais de 90 dias. Alta prioridade de reativação. Recomenda-se contato imediato via WhatsApp com oferta personalizada.`;
  } else if (classification === "morno") {
    analysis += `🌤 **Moderado**: Paciente com potencial de retorno. Sugerimos contato amigável com lembrança do último procedimento.`;
  } else {
    analysis += `✅ **Ativo**: Paciente recente. Foco em fidelização e acompanhamento.`;
  }

  if (patient.birthday) {
    const bday = new Date(patient.birthday);
    const now = new Date();
    const thisYearBday = new Date(now.getFullYear(), bday.getMonth(), bday.getDate());
    const daysUntil = Math.ceil((thisYearBday.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysUntil >= 0 && daysUntil <= 30) {
      analysis += `\n\n🎂 **Aniversário em ${daysUntil} dias!** Ótima oportunidade para contato.`;
    }
  }

  return analysis;
}

// SEED DATA
export function seedDemoData() {
  if (getPatients().length > 0) return;
  const demoPatients: Omit<Patient, "id" | "createdAt" | "updatedAt">[] = [
    { name: "Maria Silva", email: "maria@email.com", phone: "(11) 99999-1234", birthday: "1985-04-15", lastProcedure: "Limpeza dental", lastVisitDate: "2025-12-15", paymentType: "particular", notes: "Paciente regular", status: "convertido", classification: "quente", priorityScore: 15 },
    { name: "João Santos", email: "joao@email.com", phone: "(11) 98888-5678", birthday: "1990-03-28", lastProcedure: "Consulta dermatológica", lastVisitDate: "2025-08-20", paymentType: "convenio", notes: "Retorno pendente", status: "em_contato", classification: "morno", priorityScore: 45 },
    { name: "Ana Oliveira", email: "ana@email.com", phone: "(11) 97777-9012", birthday: "1978-07-10", lastProcedure: "Exame de rotina", lastVisitDate: "2025-03-10", paymentType: "convenio", notes: "Não retornou", status: "novo", classification: "frio", priorityScore: 70 },
    { name: "Carlos Mendes", email: "carlos@email.com", phone: "(11) 96666-3456", birthday: "1982-11-22", lastProcedure: "Cirurgia menor", lastVisitDate: "2025-11-01", paymentType: "particular", notes: "Acompanhamento necessário", status: "agendado", classification: "quente", priorityScore: 25 },
    { name: "Patricia Lima", email: "patricia@email.com", phone: "(11) 95555-7890", birthday: "1995-01-05", lastProcedure: "Consulta oftalmológica", lastVisitDate: "2025-06-05", paymentType: "convenio", notes: "Mudou de cidade", status: "perdido", classification: "frio", priorityScore: 55 },
    { name: "Roberto Alves", email: "roberto@email.com", phone: "(11) 94444-2345", birthday: "1988-09-18", lastProcedure: "Check-up geral", lastVisitDate: "2025-10-22", paymentType: "particular", notes: "", status: "em_contato", classification: "morno", priorityScore: 40 },
    { name: "Fernanda Costa", email: "fernanda@email.com", phone: "(11) 93333-6789", birthday: "1992-12-03", lastProcedure: "Fisioterapia", lastVisitDate: "2025-04-18", paymentType: "convenio", notes: "Tratamento interrompido", status: "novo", classification: "frio", priorityScore: 65 },
    { name: "Lucas Pereira", email: "lucas@email.com", phone: "(11) 92222-0123", birthday: "2000-06-25", lastProcedure: "Vacinação", lastVisitDate: "2026-01-10", paymentType: "particular", notes: "Doses em dia", status: "convertido", classification: "quente", priorityScore: 10 },
  ];
  demoPatients.forEach(addPatient);
  classifyAllPatients();
  generateReactivationList();
}
