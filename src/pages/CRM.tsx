import { useEffect, useState, useCallback } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { PatientStatus, STATUS_COLUMNS } from "@/types/patient";
import { usePatients, DbPatient } from "@/hooks/usePatients";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { ClassificationBadge } from "@/components/shared/StatusBadge";
import { toast } from "sonner";
import PatientPopup from "@/components/crm/PatientPopup";
import AddPatientDialog from "@/components/crm/AddPatientDialog";

export default function CRM() {
  const { patients, loading, fetchPatients, updatePatient: dbUpdatePatient } = usePatients();
  const { clinicId, session } = useAuth();
  const [selectedPatient, setSelectedPatient] = useState<DbPatient | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);

  const columns = STATUS_COLUMNS.map((col) => ({
    ...col,
    patients: patients.filter((p) => p.status === col.key),
  }));

  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const { draggableId, destination } = result;
    const newStatus = destination.droppableId as PatientStatus;
    const patient = patients.find((p) => p.id === draggableId);
    if (!patient || patient.status === newStatus) return;

    await dbUpdatePatient(draggableId, { status: newStatus });

    // Track conversion
    if (newStatus === "convertido" && patient.status !== "convertido" && clinicId && session?.user) {
      await supabase.from("patient_conversions").insert({
        clinic_id: clinicId,
        user_id: session.user.id,
        patient_id: draggableId,
      } as any);
    }

    const col = STATUS_COLUMNS.find((c) => c.key === newStatus);
    toast.success(`${patient.name} movido para "${col?.label}"`);
  };

  const handlePatientClick = (patient: DbPatient) => {
    setSelectedPatient(patient);
    setPopupOpen(true);
  };

  const handlePatientUpdate = async () => {
    await fetchPatients();
    if (selectedPatient) {
      // Refresh selected patient from new data
    }
  };

  const columnColors: Record<PatientStatus, string> = {
    novo: "border-t-info",
    em_contato: "border-t-warning",
    agendado: "border-t-primary",
    convertido: "border-t-success",
    perdido: "border-t-destructive",
  };

  const columnBgColors: Record<PatientStatus, string> = {
    novo: "bg-info/5",
    em_contato: "bg-warning/5",
    agendado: "bg-primary/5",
    convertido: "bg-success/5",
    perdido: "bg-destructive/5",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in h-[calc(100vh-4rem)]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">CRM de Reativação</h1>
          <p className="text-muted-foreground mt-1">
            Arraste os pacientes entre as colunas • Clique para abrir detalhes e análise IA
          </p>
        </div>
        <AddPatientDialog onAdded={fetchPatients} />
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4 h-[calc(100%-5rem)]">
          {columns.map((col) => (
            <div key={col.key} className="flex-shrink-0 w-64">
              <div className={`rounded-xl border-t-4 ${columnColors[col.key]} elevated-card h-full flex flex-col`}>
                <div className={`px-4 py-3 ${columnBgColors[col.key]} rounded-t-xl border-b border-border/30`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-foreground">{col.label}</h3>
                    <span className="text-xs font-medium bg-background px-2 py-0.5 rounded-full text-muted-foreground">
                      {col.patients.length}
                    </span>
                  </div>
                </div>

                <Droppable droppableId={col.key}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex-1 p-2 space-y-2 overflow-y-auto min-h-[200px] transition-colors rounded-b-xl ${
                        snapshot.isDraggingOver ? "bg-primary/5" : ""
                      }`}
                    >
                      {col.patients.map((patient, index) => (
                        <Draggable key={patient.id} draggableId={patient.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              onClick={() => handlePatientClick(patient)}
                              className={`bg-card rounded-lg p-3 border border-border/50 cursor-pointer hover:shadow-md transition-all ${
                                snapshot.isDragging ? "shadow-lg ring-2 ring-primary/30 rotate-2" : ""
                              }`}
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary">
                                    {patient.name.charAt(0)}
                                  </div>
                                  <p className="text-sm font-medium text-foreground leading-tight">{patient.name}</p>
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground mb-2 line-clamp-1">{patient.last_procedure}</p>
                              <div className="flex items-center justify-between">
                                {patient.classification && (
                                  <ClassificationBadge classification={patient.classification as any} />
                                )}
                                <span className="text-[10px] text-muted-foreground">
                                  Score: {patient.priority_score || 0}
                                </span>
                              </div>
                              {patient.birthday && (() => {
                                const bday = new Date(patient.birthday);
                                const now = new Date();
                                const thisYearBday = new Date(now.getFullYear(), bday.getMonth(), bday.getDate());
                                const daysUntil = Math.ceil((thisYearBday.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                                if (daysUntil >= 0 && daysUntil <= 7) {
                                  return (
                                    <div className="mt-2 text-[10px] text-warning font-medium bg-warning/10 px-2 py-0.5 rounded-full text-center">
                                      🎂 {daysUntil === 0 ? "Aniversário hoje!" : `Aniversário em ${daysUntil} dias`}
                                    </div>
                                  );
                                }
                                return null;
                              })()}
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            </div>
          ))}
        </div>
      </DragDropContext>

      <PatientPopup
        patient={selectedPatient}
        open={popupOpen}
        onOpenChange={setPopupOpen}
        onUpdate={handlePatientUpdate}
      />
    </div>
  );
}
