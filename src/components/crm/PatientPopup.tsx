import { useState, useEffect } from "react";
import { Brain, MessageCircle, Copy, Check, Loader2, Phone, Mail, Cake, RefreshCcw, Pencil } from "lucide-react";
import { PatientStatus, STATUS_COLUMNS } from "@/types/patient";
import { DbPatient, usePatients } from "@/hooks/usePatients";
import { analyzePatientDb, generateAiMessageDb } from "@/lib/aiService";
import { ClassificationBadge, StatusBadge } from "@/components/shared/StatusBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import AddPatientDialog from "./AddPatientDialog";

interface PatientPopupProps {
  patient: DbPatient | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export default function PatientPopup({ patient, open, onOpenChange, onUpdate }: PatientPopupProps) {
  const { updatePatient } = usePatients();
  const [analysis, setAnalysis] = useState("");
  const [message, setMessage] = useState("");
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  useEffect(() => {
    if (patient && open) {
      setAnalysis("");
      setMessage("");
      setCopied(false);
      setNotes(patient.notes || "");
      runAnalysis();
      runMessage();
    }
  }, [patient?.id, open]);

  const runAnalysis = async () => {
    if (!patient) return;
    setLoadingAnalysis(true);
    try {
      const result = await analyzePatientDb(patient);
      setAnalysis(result);
    } catch {
      setAnalysis("Erro ao gerar análise.");
    }
    setLoadingAnalysis(false);
  };

  const runMessage = async () => {
    if (!patient) return;
    setLoadingMessage(true);
    try {
      const result = await generateAiMessageDb(patient);
      setMessage(result);
    } catch {
      setMessage("Erro ao gerar mensagem.");
    }
    setLoadingMessage(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    toast.success("Mensagem copiada!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
    if (!patient?.phone) return;
    const phone = patient.phone.replace(/\D/g, "");
    const url = `https://wa.me/55${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const handleStatusChange = async (status: PatientStatus) => {
    if (!patient) return;
    await updatePatient(patient.id, { status });
    onUpdate();
    toast.success(`Status atualizado para "${STATUS_COLUMNS.find((c) => c.key === status)?.label}"`);
  };

  const handleSaveNotes = async () => {
    if (!patient) return;
    await updatePatient(patient.id, { notes });
    onUpdate();
    setEditingNotes(false);
    toast.success("Observações salvas");
  };

  const handleEditDone = () => {
    setEditDialogOpen(false);
    onUpdate();
  };

  if (!patient) return null;

  const daysSince = Math.floor(
    (Date.now() - new Date(patient.last_visit_date).getTime()) / (1000 * 60 * 60 * 24)
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-lg font-bold text-primary">
                {patient.name.charAt(0)}
              </div>
              <div className="flex-1">
                <span className="text-xl">{patient.name}</span>
                <div className="flex items-center gap-2 mt-1">
                  <StatusBadge status={patient.status as PatientStatus} />
                  {patient.classification && <ClassificationBadge classification={patient.classification as any} />}
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(true)}>
                <Pencil className="h-3.5 w-3.5 mr-1" />
                Editar
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 py-3 border-b border-border/50">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="h-3.5 w-3.5" />
              {patient.phone || "Sem telefone"}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-3.5 w-3.5" />
              {patient.email || "Sem email"}
            </div>
            {patient.birthday && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Cake className="h-3.5 w-3.5" />
                {new Date(patient.birthday).toLocaleDateString("pt-BR")}
              </div>
            )}
            <div className="text-sm text-muted-foreground">
              📋 {patient.last_procedure} • {daysSince} dias atrás
            </div>
          </div>

          <div className="flex items-center gap-3 py-2">
            <span className="text-sm font-medium text-foreground">Mover para:</span>
            <Select value={patient.status} onValueChange={(v) => handleStatusChange(v as PatientStatus)}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_COLUMNS.map((s) => (
                  <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" />
                Análise IA
              </h3>
              <Button variant="ghost" size="sm" onClick={runAnalysis} disabled={loadingAnalysis}>
                <RefreshCcw className={`h-3.5 w-3.5 mr-1 ${loadingAnalysis ? "animate-spin" : ""}`} />
                Reanalisar
              </Button>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 border border-border/50 min-h-[80px]">
              {loadingAnalysis ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Analisando com IA...</span>
                </div>
              ) : (
                <p className="text-sm text-foreground whitespace-pre-wrap">{analysis}</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-primary" />
                Mensagem de Reativação
              </h3>
              <Button variant="ghost" size="sm" onClick={runMessage} disabled={loadingMessage}>
                <RefreshCcw className={`h-3.5 w-3.5 mr-1 ${loadingMessage ? "animate-spin" : ""}`} />
                Regenerar
              </Button>
            </div>
            <div className="bg-accent/30 rounded-lg p-4 border border-primary/20 min-h-[60px]">
              {loadingMessage ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Gerando mensagem...</span>
                </div>
              ) : (
                <p className="text-sm text-foreground">{message}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleCopy} disabled={!message || loadingMessage}>
                {copied ? <Check className="h-3.5 w-3.5 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                {copied ? "Copiado!" : "Copiar"}
              </Button>
              {patient.phone && (
                <Button size="sm" onClick={handleWhatsApp} disabled={!message || loadingMessage} className="bg-success hover:bg-success/90">
                  <MessageCircle className="h-3.5 w-3.5 mr-1" />
                  Enviar WhatsApp
                </Button>
              )}
              {patient.phone && (
                <Button size="sm" variant="outline" asChild>
                  <a href={`tel:${patient.phone}`}><Phone className="h-3.5 w-3.5 mr-1" />Ligar</a>
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-border/50">
            <h3 className="font-semibold text-foreground text-sm">Observações</h3>
            {editingNotes ? (
              <div className="flex gap-2">
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Adicionar observações..." />
                <Button size="sm" onClick={handleSaveNotes}>Salvar</Button>
              </div>
            ) : (
              <p
                className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors p-2 rounded-lg hover:bg-muted/50"
                onClick={() => setEditingNotes(true)}
              >
                {patient.notes || "Clique para adicionar observações..."}
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AddPatientDialog
        onAdded={handleEditDone}
        editPatient={patient}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
      />
    </>
  );
}
