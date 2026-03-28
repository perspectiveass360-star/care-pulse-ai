import { useEffect, useState } from "react";
import { RefreshCcw, Copy, Check, MessageCircle, Phone } from "lucide-react";
import { getReactivationList, generateReactivationList, markReactivationContacted, getPatients } from "@/lib/patientStore";
import { ReactivationItem, Patient } from "@/types/patient";
import { ClassificationBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function Reactivation() {
  const [items, setItems] = useState<ReactivationItem[]>([]);
  const [patients, setPatients] = useState<Record<string, Patient>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const list = getReactivationList();
    setItems(list);
    const pMap: Record<string, Patient> = {};
    getPatients().forEach((p) => (pMap[p.id] = p));
    setPatients(pMap);
  };

  const handleRegenerate = () => {
    generateReactivationList();
    loadData();
    toast.success("Lista de reativação atualizada!");
  };

  const handleCopy = (id: string, msg: string) => {
    navigator.clipboard.writeText(msg);
    setCopiedId(id);
    toast.success("Mensagem copiada!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleMarkContacted = (id: string) => {
    markReactivationContacted(id);
    loadData();
    toast.success("Marcado como contatado");
  };

  const pending = items.filter((i) => !i.contacted);
  const contacted = items.filter((i) => i.contacted);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reativação de Pacientes</h1>
          <p className="text-muted-foreground mt-1">SDR inteligente — {pending.length} pacientes para contatar</p>
        </div>
        <Button onClick={handleRegenerate}>
          <RefreshCcw className="h-4 w-4 mr-2" />Gerar Lista
        </Button>
      </div>

      {pending.length === 0 && (
        <div className="elevated-card rounded-xl p-12 text-center">
          <RefreshCcw className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold text-foreground mb-2">Nenhuma reativação pendente</h3>
          <p className="text-muted-foreground text-sm mb-4">Clique em "Gerar Lista" para analisar pacientes inativos</p>
        </div>
      )}

      <div className="space-y-3">
        {pending.map((item) => {
          const patient = patients[item.patientId];
          if (!patient) return null;
          return (
            <div key={item.id} className="elevated-card rounded-xl p-5 animate-slide-in">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-foreground">{patient.name}</h3>
                    {patient.classification && <ClassificationBadge classification={patient.classification} />}
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                      Score: {item.priority}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{item.reason}</p>
                  <div className="bg-muted/50 rounded-lg p-3 border border-border/50">
                    <p className="text-xs text-muted-foreground mb-1 font-medium">Mensagem sugerida:</p>
                    <p className="text-sm text-foreground">{item.suggestedMessage}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={() => handleCopy(item.id, item.suggestedMessage)}>
                  {copiedId === item.id ? <Check className="h-3.5 w-3.5 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                  Copiar
                </Button>
                {patient.phone && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={`https://wa.me/55${patient.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-3.5 w-3.5 mr-1" />WhatsApp
                    </a>
                  </Button>
                )}
                {patient.phone && (
                  <Button size="sm" variant="outline" asChild>
                    <a href={`tel:${patient.phone}`}><Phone className="h-3.5 w-3.5 mr-1" />Ligar</a>
                  </Button>
                )}
                <Button size="sm" onClick={() => handleMarkContacted(item.id)}>
                  <Check className="h-3.5 w-3.5 mr-1" />Contatado
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {contacted.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-3">Já contatados ({contacted.length})</h3>
          <div className="space-y-2">
            {contacted.map((item) => {
              const patient = patients[item.patientId];
              if (!patient) return null;
              return (
                <div key={item.id} className="glass-card rounded-lg p-4 opacity-60">
                  <div className="flex items-center gap-3">
                    <Check className="h-4 w-4 text-success" />
                    <span className="text-sm font-medium text-foreground">{patient.name}</span>
                    <span className="text-xs text-muted-foreground">{patient.lastProcedure}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
