import { supabase } from "@/integrations/supabase/client";
import { DbPatient } from "@/hooks/usePatients";

function generateLocalAnalysisDb(patient: DbPatient): string {
  const daysSince = Math.floor(
    (Date.now() - new Date(patient.last_visit_date).getTime()) / (1000 * 60 * 60 * 24)
  );
  const classification = patient.classification || "frio";
  const score = patient.priority_score || 0;

  let analysis = `📊 **Análise do Paciente**\n\n`;
  analysis += `• Classificação: ${classification.toUpperCase()}\n`;
  analysis += `• Dias sem visita: ${daysSince}\n`;
  analysis += `• Score de prioridade: ${score}/100\n`;
  analysis += `• Tipo de pagamento: ${patient.payment_type === "particular" ? "Particular" : "Convênio"}\n\n`;

  if (classification === "frio") {
    analysis += `⚠️ **Atenção**: Paciente inativo há mais de 90 dias. Alta prioridade de reativação.`;
  } else if (classification === "morno") {
    analysis += `🌤 **Moderado**: Paciente com potencial de retorno.`;
  } else {
    analysis += `✅ **Ativo**: Paciente recente. Foco em fidelização.`;
  }

  return analysis;
}

function generateLocalMessageDb(patient: DbPatient): string {
  const classification = patient.classification || "frio";
  const daysSince = Math.floor(
    (Date.now() - new Date(patient.last_visit_date).getTime()) / (1000 * 60 * 60 * 24)
  );

  if (classification === "frio") {
    return `Olá ${patient.name}! Sentimos muito sua falta! Já se passaram ${daysSince} dias desde seu último ${patient.last_procedure}. Que tal agendarmos uma consulta? 😊`;
  }
  if (classification === "morno") {
    return `Oi ${patient.name}! Faz ${daysSince} dias desde seu último ${patient.last_procedure}. Posso agendar um horário para você?`;
  }
  return `Olá ${patient.name}! Estamos à disposição. Temos condições especiais este mês!`;
}

async function getClinicInfoFromDb(clinicId: string) {
  const { data } = await supabase
    .from("clinics")
    .select("name, about")
    .eq("id", clinicId)
    .single();
  return data as { name: string; about: string } | null;
}

export async function analyzePatientDb(patient: DbPatient): Promise<string> {
  try {
    const clinicInfo = patient.clinic_id ? await getClinicInfoFromDb(patient.clinic_id) : null;
    const { data, error } = await supabase.functions.invoke("ai-analyze", {
      body: {
        patient: {
          name: patient.name,
          email: patient.email,
          phone: patient.phone,
          birthday: patient.birthday,
          lastProcedure: patient.last_procedure,
          lastVisitDate: patient.last_visit_date,
          paymentType: patient.payment_type,
          notes: patient.notes,
          status: patient.status,
          classification: patient.classification,
          priorityScore: patient.priority_score,
        },
        action: "analyze",
        clinicInfo: clinicInfo || { name: "", about: "" },
      },
    });

    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data.result;
  } catch (err) {
    console.warn("AI service unavailable, using local analysis:", err);
    return generateLocalAnalysisDb(patient);
  }
}

export async function generateAiMessageDb(patient: DbPatient): Promise<string> {
  try {
    const clinicInfo = patient.clinic_id ? await getClinicInfoFromDb(patient.clinic_id) : null;
    const { data, error } = await supabase.functions.invoke("ai-analyze", {
      body: {
        patient: {
          name: patient.name,
          email: patient.email,
          phone: patient.phone,
          birthday: patient.birthday,
          lastProcedure: patient.last_procedure,
          lastVisitDate: patient.last_visit_date,
          paymentType: patient.payment_type,
          notes: patient.notes,
          status: patient.status,
          classification: patient.classification,
          priorityScore: patient.priority_score,
        },
        action: "message",
        clinicInfo: clinicInfo || { name: "", about: "" },
      },
    });

    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data.result;
  } catch (err) {
    console.warn("AI service unavailable, using local message:", err);
    return generateLocalMessageDb(patient);
  }
}

// Keep old exports for backward compatibility
import { Patient } from "@/types/patient";
export async function analyzePatient(patient: Patient): Promise<string> {
  return analyzePatientDb(patient as any);
}
export async function generateAiMessage(patient: Patient): Promise<string> {
  return generateAiMessageDb(patient as any);
}
