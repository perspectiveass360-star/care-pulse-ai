import { useState, useEffect } from "react";
import { Settings as SettingsIcon, Brain, Zap, Check, Building2, LogOut } from "lucide-react";
import { useClinic } from "@/hooks/useClinic";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export default function Settings() {
  const navigate = useNavigate();
  const { clinic, updateClinic } = useClinic();
  const { isAdmin } = useAuth();
  const [clinicName, setClinicName] = useState("");
  const [clinicAbout, setClinicAbout] = useState("");

  useEffect(() => {
    if (clinic) {
      setClinicName(clinic.name);
      setClinicAbout(clinic.about);
    }
  }, [clinic]);

  const handleSave = async () => {
    await updateClinic({ name: clinicName, about: clinicAbout });
    toast.success("Configurações salvas com sucesso!");
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth", { replace: true });
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-[60vh] text-muted-foreground">
        <p>Apenas administradores podem acessar configurações.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <SettingsIcon className="h-6 w-6" />
            Configurações
          </h1>
          <p className="text-muted-foreground mt-1">Configure as integrações do sistema</p>
        </div>
        <Button variant="outline" onClick={handleLogout} className="text-destructive hover:text-destructive">
          <LogOut className="h-4 w-4 mr-2" />
          Sair
        </Button>
      </div>

      {/* Clinic Info */}
      <div className="elevated-card rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <Building2 className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold text-foreground">Sobre a Clínica</h3>
            <p className="text-sm text-muted-foreground">Essas informações serão usadas pela IA para contextualizar análises e mensagens</p>
          </div>
        </div>
        <Input
          placeholder="Nome da Clínica"
          value={clinicName}
          onChange={(e) => setClinicName(e.target.value)}
        />
        <textarea
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[120px] resize-y"
          placeholder="Descreva sua clínica: especialidades, diferenciais, serviços oferecidos, público-alvo..."
          value={clinicAbout}
          onChange={(e) => setClinicAbout(e.target.value)}
        />
      </div>

      {/* AI Config */}
      <div className="elevated-card rounded-xl p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Brain className="h-5 w-5 text-primary" />
          <div>
            <h3 className="font-semibold text-foreground">Inteligência Artificial</h3>
            <p className="text-sm text-muted-foreground">Provedor de IA para análises e geração de mensagens</p>
          </div>
        </div>

        <div className="space-y-3">
          <label className="flex items-start gap-4 p-4 rounded-xl border-2 border-primary bg-primary/5 cursor-default">
            <input type="radio" name="provider" value="lovable" checked readOnly className="mt-1" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">Lovable AI</span>
                <span className="text-[10px] font-medium bg-primary/15 text-primary px-2 py-0.5 rounded-full">Recomendado</span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">IA integrada — sem necessidade de API key.</p>
            </div>
            <Check className="h-5 w-5 text-primary mt-0.5" />
          </label>
        </div>

        <div className="bg-accent/30 rounded-lg p-4 border border-primary/20">
          <div className="flex items-start gap-2">
            <Zap className="h-4 w-4 text-primary mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">Lovable AI ativo</p>
              <p className="text-xs text-muted-foreground mt-1">
                A IA está configurada e pronta para uso. As análises e mensagens serão geradas automaticamente ao abrir cada paciente no CRM.
              </p>
            </div>
          </div>
        </div>

        <Button onClick={handleSave}>
          <Check className="h-4 w-4 mr-2" />
          Salvar Configurações
        </Button>
      </div>
    </div>
  );
}
