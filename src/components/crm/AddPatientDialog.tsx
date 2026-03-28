import { useState, useEffect } from "react";
import { Plus, Pencil } from "lucide-react";
import { PatientStatus, PaymentType } from "@/types/patient";
import { usePatients, DbPatient } from "@/hooks/usePatients";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

interface AddPatientDialogProps {
  onAdded: () => void;
  editPatient?: DbPatient | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const emptyForm = {
  name: "", email: "", phone: "", birthday: "",
  last_procedure: "", last_visit_date: "",
  payment_type: "particular",
  notes: "", status: "novo",
};

export default function AddPatientDialog({ onAdded, editPatient, open: controlledOpen, onOpenChange }: AddPatientDialogProps) {
  const { addPatient, updatePatient } = usePatients();
  const { session } = useAuth();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (editPatient && open) {
      setForm({
        name: editPatient.name,
        email: editPatient.email || "",
        phone: editPatient.phone || "",
        birthday: editPatient.birthday || "",
        last_procedure: editPatient.last_procedure,
        last_visit_date: editPatient.last_visit_date,
        payment_type: editPatient.payment_type,
        notes: editPatient.notes,
        status: editPatient.status,
      });
    } else if (!editPatient && open) {
      setForm(emptyForm);
    }
  }, [editPatient, open]);

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error("Nome é obrigatório"); return; }
    if (!form.last_visit_date) { toast.error("Data da última visita é obrigatória"); return; }

    if (editPatient) {
      await updatePatient(editPatient.id, form);
      toast.success("Paciente atualizado!");
    } else {
      await addPatient({
        ...form,
        assigned_to: session?.user?.id || null,
      });
      toast.success("Paciente adicionado!");
    }
    setForm(emptyForm);
    setOpen(false);
    onAdded();
  };

  const isEdit = !!editPatient;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isEdit && (
        <DialogTrigger asChild>
          <Button size="sm">
            <Plus className="h-4 w-4 mr-1" />
            Novo Paciente
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar Paciente" : "Adicionar Paciente"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Input placeholder="Nome completo *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input placeholder="Telefone (com DDD)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Aniversário</label>
              <Input type="date" value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Última visita *</label>
              <Input type="date" value={form.last_visit_date} onChange={(e) => setForm({ ...form, last_visit_date: e.target.value })} />
            </div>
          </div>
          <Input placeholder="Último procedimento" value={form.last_procedure} onChange={(e) => setForm({ ...form, last_procedure: e.target.value })} />
          <Select value={form.payment_type} onValueChange={(v) => setForm({ ...form, payment_type: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="particular">Particular</SelectItem>
              <SelectItem value="convenio">Convênio</SelectItem>
            </SelectContent>
          </Select>
          <Input placeholder="Observações" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <Button onClick={handleSave}>{isEdit ? "Salvar Alterações" : "Salvar Paciente"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
