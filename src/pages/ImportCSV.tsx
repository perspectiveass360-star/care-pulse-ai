import { useState, useRef } from "react";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { usePatients, DbPatient } from "@/hooks/usePatients";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ImportCSV() {
  const { importCSV } = usePatients();
  const [imported, setImported] = useState<DbPatient[]>([]);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const processFile = async (file: File) => {
    if (!file.name.endsWith(".csv")) {
      setError("Apenas arquivos CSV são aceitos");
      return;
    }
    setError("");
    setLoading(true);
    const text = await file.text();
    const result = await importCSV(text);
    if (result.length === 0) {
      setError("Nenhum paciente encontrado no arquivo. Verifique o formato.");
    } else {
      setImported(result);
      toast.success(`${result.length} pacientes importados com sucesso!`);
    }
    setLoading(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Importar CSV</h1>
        <p className="text-muted-foreground mt-1">Importe sua base de pacientes via arquivo CSV</p>
      </div>

      <div
        className={`elevated-card rounded-xl p-12 text-center border-2 border-dashed transition-colors cursor-pointer ${
          dragOver ? "border-primary bg-primary/5" : "border-border"
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])} />
        <Upload className="h-12 w-12 text-muted-foreground/40 mx-auto mb-4" />
        <h3 className="font-semibold text-foreground mb-2">
          {loading ? "Importando..." : "Arraste seu arquivo CSV aqui"}
        </h3>
        <p className="text-sm text-muted-foreground mb-4">ou clique para selecionar</p>
        <Button variant="outline" disabled={loading}>Selecionar Arquivo</Button>
      </div>

      <div className="elevated-card rounded-xl p-5">
        <h3 className="font-medium text-foreground mb-3 flex items-center gap-2">
          <FileText className="h-4 w-4" />Formato esperado do CSV
        </h3>
        <code className="text-xs text-muted-foreground bg-muted p-3 rounded-lg block overflow-x-auto">
          nome,email,telefone,procedimento,ultima_visita,pagamento,observacoes,data_nascimento<br />
          Maria Silva,maria@email.com,(11)99999-1234,Limpeza dental,2025-01-15,particular,Paciente regular,1985-04-15
        </code>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-destructive bg-destructive/10 p-3 rounded-lg">
          <AlertCircle className="h-4 w-4" /><span className="text-sm">{error}</span>
        </div>
      )}

      {imported.length > 0 && (
        <div className="elevated-card rounded-xl p-5">
          <div className="flex items-center gap-2 text-success mb-4">
            <CheckCircle className="h-5 w-5" />
            <h3 className="font-semibold">{imported.length} pacientes importados</h3>
          </div>
          <div className="space-y-2">
            {imported.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                <span className="text-sm font-medium text-foreground">{p.name}</span>
                <span className="text-xs text-muted-foreground">{p.last_procedure}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
