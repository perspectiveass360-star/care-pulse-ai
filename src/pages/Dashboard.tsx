import { useEffect, useState } from "react";
import { Users, UserCheck, UserX, RefreshCcw, TrendingUp, Cake } from "lucide-react";
import { usePatients, DbPatient } from "@/hooks/usePatients";
import StatCard from "@/components/shared/StatCard";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Link } from "react-router-dom";

const CLASSIFICATION_COLORS = ["hsl(0, 72%, 55%)", "hsl(38, 92%, 50%)", "hsl(205, 85%, 55%)"];
const STATUS_COLORS = ["hsl(205, 85%, 55%)", "hsl(38, 92%, 50%)", "hsl(174, 52%, 45%)", "hsl(152, 55%, 48%)", "hsl(0, 72%, 55%)"];

function getBirthdaysThisWeek(patients: DbPatient[]) {
  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return patients.filter((p) => {
    if (!p.birthday) return false;
    const bday = new Date(p.birthday);
    const thisYearBday = new Date(now.getFullYear(), bday.getMonth(), bday.getDate());
    return thisYearBday >= now && thisYearBday <= weekFromNow;
  });
}

export default function Dashboard() {
  const { patients, loading } = usePatients();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const now = Date.now();
  const activeThreshold = 90 * 24 * 60 * 60 * 1000;
  const active = patients.filter((p) => now - new Date(p.last_visit_date).getTime() <= activeThreshold);
  const inactive = patients.filter((p) => now - new Date(p.last_visit_date).getTime() > activeThreshold);
  const converted = patients.filter((p) => p.status === "convertido");
  const conversionRate = patients.length > 0 ? Math.round((converted.length / patients.length) * 100) : 0;

  const byClassification = { quente: 0, morno: 0, frio: 0 };
  patients.forEach((p) => {
    const c = (p.classification || "frio") as keyof typeof byClassification;
    if (byClassification[c] !== undefined) byClassification[c]++;
  });

  const byStatus: Record<string, number> = { novo: 0, em_contato: 0, agendado: 0, convertido: 0, perdido: 0 };
  patients.forEach((p) => { if (byStatus[p.status] !== undefined) byStatus[p.status]++; });

  const classificationData = [
    { name: "Quente", value: byClassification.quente },
    { name: "Morno", value: byClassification.morno },
    { name: "Frio", value: byClassification.frio },
  ];

  const statusData = Object.entries(byStatus).map(([key, value]) => ({
    name: key === "em_contato" ? "Em contato" : key.charAt(0).toUpperCase() + key.slice(1),
    total: value,
  }));

  const birthdaysThisWeek = getBirthdaysThisWeek(patients);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Visão geral da sua clínica</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Total Pacientes" value={patients.length} icon={Users} />
        <StatCard title="Ativos" value={active.length} icon={UserCheck} accentColor="bg-success/10 text-success" />
        <StatCard title="Inativos" value={inactive.length} icon={UserX} accentColor="bg-destructive/10 text-destructive" />
        <StatCard title="Reativação" value={inactive.length} icon={RefreshCcw} accentColor="bg-warning/10 text-warning" />
        <StatCard title="Conversão" value={`${conversionRate}%`} icon={TrendingUp} accentColor="bg-primary/10 text-primary" />
      </div>

      {birthdaysThisWeek.length > 0 && (
        <div className="elevated-card rounded-xl p-5">
          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <Cake className="h-4 w-4 text-warning" />
            Aniversariantes da semana
          </h3>
          <div className="flex flex-wrap gap-3">
            {birthdaysThisWeek.map((p) => (
              <Link
                key={p.id}
                to="/crm"
                className="flex items-center gap-2 bg-warning/10 px-3 py-2 rounded-lg hover:bg-warning/20 transition-colors"
              >
                <span className="text-lg">🎂</span>
                <div>
                  <p className="text-sm font-medium text-foreground">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.birthday && new Date(p.birthday).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="elevated-card rounded-xl p-6">
          <h3 className="font-semibold text-foreground mb-4">Classificação de Pacientes</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={classificationData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value">
                {classificationData.map((_, i) => (
                  <Cell key={i} fill={CLASSIFICATION_COLORS[i]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-2">
            {classificationData.map((item, i) => (
              <div key={item.name} className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: CLASSIFICATION_COLORS[i] }} />
                <span className="text-muted-foreground">{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="elevated-card rounded-xl p-6">
          <h3 className="font-semibold text-foreground mb-4">Pipeline por Status</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 91%)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(215, 12%, 55%)" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(215, 12%, 55%)" />
              <Tooltip />
              <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                {statusData.map((_, i) => (
                  <Cell key={i} fill={STATUS_COLORS[i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
