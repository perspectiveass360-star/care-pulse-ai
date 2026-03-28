import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface Clinic {
  id: string;
  name: string;
  about: string;
  created_at: string;
}

export function useClinic() {
  const { clinicId } = useAuth();
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchClinic = useCallback(async () => {
    if (!clinicId) return;
    const { data } = await supabase
      .from("clinics")
      .select("*")
      .eq("id", clinicId)
      .single();
    if (data) setClinic(data as Clinic);
    setLoading(false);
  }, [clinicId]);

  useEffect(() => {
    fetchClinic();
  }, [fetchClinic]);

  const updateClinic = async (updates: Partial<Clinic>) => {
    if (!clinicId) return;
    await supabase.from("clinics").update(updates).eq("id", clinicId);
    await fetchClinic();
  };

  return { clinic, loading, updateClinic, fetchClinic };
}
