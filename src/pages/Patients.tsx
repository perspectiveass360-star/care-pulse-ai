import { useEffect, useState } from "react";
import { Search, Plus, Phone, Mail, MoreHorizontal } from "lucide-react";
import { Patient, PatientStatus, PaymentType } from "@/types/patient";
import { getPatients, addPatient, updatePatient, deletePatient, seedDemoData } from "@/lib/patientStore";
import { StatusBadge, ClassificationBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

const statusOptions: { value: PatientStatus; label: string }[] = [
  { value: "novo", label: "Novo" },
  { value: "em_contato", label: "Em contato" },
  { value: "agendado", label: "Agendado" },
  { value: "convertido", label: "Convertido" },
  { value: "perdido", label: "Perdido" },
];

export default function Patients() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<Patient | null>(null);

  const [form, setForm] = useState<{
    name: string; email: string; phone: string; lastProcedure: string;
    lastVisitDate: string; paymentType: PaymentType; notes: string; status: PatientStatus;
  }>({
    name: "", email: "", phone: "", lastProcedure: "",
    lastVisitDate: "", paymentType: "particular",
    notes: "", status: "novo",
  });

  useEffect(() => {
    seedDemoData();
    setPatients(getPatients());
  }, []);

  const filtered = patients.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.lastProcedure.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" || p.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const handleSave = () => {
    if (!form.name.trim()) { toast.error("Nome é obrigatório"); return; }
    if (editPatient) {
      updatePatient(editPatient.id, form);
      toast.success("Paciente atualizado!");
    } else {
      addPatient(form);
      toast.success("Paciente adicionado!");
    }
    setPatients(getPatients());
    setDialogOpen(false);
    resetForm();
  };

  const handleEdit = (p: Patient) => {
    setEditPatient(p);
    setForm({ name: p.name, email: p.email || "", phone: p.phone || "", lastProcedure: p.lastProcedure, lastVisitDate: p.lastVisitDate, paymentType: p.paymentType === ("plano_saude" as any) ? "convenio" : p.paymentType as PaymentType, notes: p.notes, status: p.status });
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    deletePatient(id);
    setPatients(getPatients());
    toast.success("Paciente removido");
  };

  const resetForm = () => {
    setEditPatient(null);
    setForm({ name: "", email: "", phone: "", lastProcedure: "", lastVisitDate: "", paymentType: "particular", notes: "", status: "novo" });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pacientes</h1>
          <p className="text-muted-foreground mt-1">{patients.length} pacientes cadastrados</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Novo Paciente</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editPatient ? "Editar Paciente" : "Novo Paciente"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <Input placeholder="Nome completo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <Input placeholder="Telefone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <Input placeholder="Último procedimento" value={form.lastProcedure} onChange={(e) => setForm({ ...form, lastProcedure: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <Input type="date" value={form.lastVisitDate} onChange={(e) => setForm({ ...form, lastVisitDate: e.target.value })} />
                <Select value={form.paymentType} onValueChange={(v: any) => setForm({ ...form, paymentType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="particular">Particular</SelectItem>
                    <SelectItem value="convenio">Convênio</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Select value={form.status} onValueChange={(v: any) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {statusOptions.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input placeholder="Observações" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              <Button onClick={handleSave}>Salvar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-10" placeholder="Buscar pacientes..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {statusOptions.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="elevated-card rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Paciente</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Procedimento</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Última Visita</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Status</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Classificação</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Score</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-foreground text-sm">{p.name}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      {p.phone && <span className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />{p.phone}</span>}
                      {p.email && <span className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" />{p.email}</span>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{p.lastProcedure}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{new Date(p.lastVisitDate).toLocaleDateString("pt-BR")}</td>
                <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                <td className="px-4 py-3">{p.classification && <ClassificationBadge classification={p.classification} />}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${p.priorityScore || 0}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground">{p.priorityScore || 0}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEdit(p)}>Editar</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(p.id)}>Remover</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">Nenhum paciente encontrado</div>
        )}
      </div>
    </div>
  );
}
