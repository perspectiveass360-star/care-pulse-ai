import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";

export interface DbPatient {
  id: string;
  clinic_id: string;
  assigned_to: string | null;
  name: string;
  email: string;
  phone: string;
  birthday: string;
  last_procedure: string;
  last_visit_date: string;
  payment_type: string;
  notes: string;
  status: string;
  classification: string | null;
  priority_score: number;
  ai_analysis: string | null;
  ai_message: string | null;
  created_at: string;
  updated_at: string;
}

function classifyPatient(lastVisitDate: string): string {
  const daysSince = Math.floor(
    (Date.now() - new Date(lastVisitDate).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (daysSince <= 30) return "quente";
  if (daysSince <= 90) return "morno";
  return "frio";
}

function calcScore(patient: { last_visit_date: string; payment_type: string; status: string }): number {
  const daysSince = Math.floor(
    (Date.now() - new Date(patient.last_visit_date).getTime()) / (1000 * 60 * 60 * 24)
  );
  let score = 0;
  if (daysSince > 180) score += 40;
  else if (daysSince > 90) score += 30;
  else if (daysSince > 30) score += 15;
  if (patient.payment_type === "particular") score += 20;
  else if (patient.payment_type === "convenio") score += 10;
  if (patient.status === "novo") score += 10;
  if (patient.status === "em_contato") score += 5;
  return Math.min(score, 100);
}

export function usePatients() {
  const { clinicId } = useAuth();
  const [patients, setPatients] = useState<DbPatient[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPatients = useCallback(async () => {
    if (!clinicId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("patients")
      .select("*")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching patients:", error);
      toast.error("Erro ao carregar pacientes");
    } else {
      setPatients((data as DbPatient[]) || []);
    }
    setLoading(false);
  }, [clinicId]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const addPatient = async (patient: Partial<DbPatient>) => {
    if (!clinicId) return null;
    const classification = classifyPatient(patient.last_visit_date || new Date().toISOString());
    const score = calcScore({
      last_visit_date: patient.last_visit_date || "",
      payment_type: patient.payment_type || "particular",
      status: patient.status || "novo",
    });

    const insertData = {
      clinic_id: clinicId,
      name: patient.name || "Paciente",
      email: patient.email || "",
      phone: patient.phone || "",
      birthday: patient.birthday || "",
      last_procedure: patient.last_procedure || "",
      last_visit_date: patient.last_visit_date || "",
      payment_type: patient.payment_type || "particular",
      notes: patient.notes || "",
      status: patient.status || "novo",
      assigned_to: patient.assigned_to || null,
      classification,
      priority_score: score,
    };

    const { data, error } = await supabase
      .from("patients")
      .insert(insertData)
      .select()
      .single();

    if (error) {
      toast.error("Erro ao adicionar paciente");
      return null;
    }
    await fetchPatients();
    return data as DbPatient;
  };

  const updatePatient = async (id: string, updates: Partial<DbPatient>) => {
    const extra: Partial<DbPatient> = { updated_at: new Date().toISOString() };
    if (updates.last_visit_date) {
      extra.classification = classifyPatient(updates.last_visit_date);
    }
    const { error } = await supabase
      .from("patients")
      .update({ ...updates, ...extra })
      .eq("id", id);

    if (error) {
      toast.error("Erro ao atualizar paciente");
      return;
    }
    await fetchPatients();
  };

  const deletePatient = async (id: string) => {
    const { error } = await supabase.from("patients").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao deletar paciente");
      return;
    }
    await fetchPatients();
  };

  const importCSV = async (csvText: string) => {
    if (!clinicId) return [];
    const lines = csvText.trim().split("\n");
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const rows: Partial<DbPatient>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, j) => (row[h] = values[j] || ""));

      const lvd = row["lastvisitdate"] || row["ultima_visita"] || new Date().toISOString().split("T")[0];
      const pt = (row["paymenttype"] || row["pagamento"] || "particular");

      rows.push({
        clinic_id: clinicId!,
        name: row["name"] || row["nome"] || `Paciente ${i}`,
        email: row["email"] || "",
        phone: row["phone"] || row["telefone"] || "",
        birthday: row["birthday"] || row["aniversario"] || row["data_nascimento"] || "",
        last_procedure: row["lastprocedure"] || row["procedimento"] || "",
        last_visit_date: lvd,
        payment_type: pt,
        notes: row["notes"] || row["observacoes"] || "",
        status: "novo",
        classification: classifyPatient(lvd),
        priority_score: calcScore({ last_visit_date: lvd, payment_type: pt, status: "novo" }),
      } as any);
    }

    const { data, error } = await supabase.from("patients").insert(rows as any).select();
    if (error) {
      toast.error("Erro ao importar pacientes");
      return [];
    }
    await fetchPatients();
    return (data as DbPatient[]) || [];
  };

  return { patients, loading, fetchPatients, addPatient, updatePatient, deletePatient, importCSV };
}
