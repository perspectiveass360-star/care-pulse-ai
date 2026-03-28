import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Trophy, Medal, Star, Target, TrendingUp, Users } from "lucide-react";

interface RankingUser {
  user_id: string;
  full_name: string;
  avatar_url: string;
  total_conversions: number;
  total_attended: number;
  conversion_rate: number;
}

export default function Ranking() {
  const { clinicId } = useAuth();
  const [ranking, setRanking] = useState<RankingUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clinicId) return;
    loadRanking();
  }, [clinicId]);

  const loadRanking = async () => {
    setLoading(true);

    // Get all profiles in the clinic
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .eq("clinic_id", clinicId);

    if (!profiles) { setLoading(false); return; }

    // Get conversion counts per user
    const { data: conversions } = await supabase
      .from("patient_conversions")
      .select("user_id")
      .eq("clinic_id", clinicId!);

    // Get assigned patients per user
    const { data: patients } = await supabase
      .from("patients")
      .select("assigned_to, status")
      .eq("clinic_id", clinicId!);

    const rankingMap: Record<string, RankingUser> = {};
    profiles.forEach((p: any) => {
      rankingMap[p.id] = {
        user_id: p.id,
        full_name: p.full_name || "Usuário",
        avatar_url: p.avatar_url || "",
        total_conversions: 0,
        total_attended: 0,
        conversion_rate: 0,
      };
    });

    // Count conversions
    conversions?.forEach((c: any) => {
      if (rankingMap[c.user_id]) {
        rankingMap[c.user_id].total_conversions++;
      }
    });

    // Count attended patients
    patients?.forEach((p: any) => {
      if (p.assigned_to && rankingMap[p.assigned_to]) {
        rankingMap[p.assigned_to].total_attended++;
      }
    });

    // Calculate rates
    Object.values(rankingMap).forEach((r) => {
      r.conversion_rate = r.total_attended > 0
        ? Math.round((r.total_conversions / r.total_attended) * 100)
        : 0;
    });

    const sorted = Object.values(rankingMap).sort(
      (a, b) => b.total_conversions - a.total_conversions || b.total_attended - a.total_attended
    );

    setRanking(sorted);
    setLoading(false);
  };

  const getMedalIcon = (index: number) => {
    if (index === 0) return <Trophy className="h-6 w-6 text-yellow-400" />;
    if (index === 1) return <Medal className="h-6 w-6 text-gray-300" />;
    if (index === 2) return <Medal className="h-6 w-6 text-amber-600" />;
    return <Star className="h-5 w-5 text-muted-foreground/40" />;
  };

  const getMedalBg = (index: number) => {
    if (index === 0) return "from-yellow-500/20 via-yellow-400/10 to-transparent border-yellow-500/30";
    if (index === 1) return "from-gray-300/20 via-gray-200/10 to-transparent border-gray-300/30";
    if (index === 2) return "from-amber-600/20 via-amber-500/10 to-transparent border-amber-500/30";
    return "from-transparent to-transparent border-border/50";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const top3 = ranking.slice(0, 3);
  const rest = ranking.slice(3);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-foreground flex items-center justify-center gap-3">
          <Trophy className="h-8 w-8 text-yellow-400" />
          Ranking de Vendas
        </h1>
        <p className="text-muted-foreground mt-2">
          Desempenho dos membros da equipe em conversões de pacientes
        </p>
      </div>

      {/* Podium - Top 3 */}
      {top3.length > 0 && (
        <div className="flex items-end justify-center gap-4 pt-8">
          {/* 2nd Place */}
          {top3[1] && (
            <div className="flex flex-col items-center w-48">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gray-200 to-gray-400 flex items-center justify-center text-2xl font-bold text-white mb-3 ring-4 ring-gray-300/50 shadow-lg">
                {top3[1].avatar_url ? (
                  <img src={top3[1].avatar_url} className="w-full h-full rounded-full object-cover" />
                ) : (
                  top3[1].full_name.charAt(0)
                )}
              </div>
              <Medal className="h-6 w-6 text-gray-300 mb-1" />
              <p className="font-semibold text-foreground text-sm text-center">{top3[1].full_name}</p>
              <div className="flex items-center gap-1 mt-1">
                <Target className="h-3.5 w-3.5 text-primary" />
                <span className="text-sm font-bold text-primary">{top3[1].total_conversions}</span>
              </div>
              <div className="bg-gray-200/50 rounded-t-xl w-full h-24 mt-3 flex items-center justify-center">
                <span className="text-3xl font-bold text-gray-400">2</span>
              </div>
            </div>
          )}

          {/* 1st Place */}
          {top3[0] && (
            <div className="flex flex-col items-center w-56">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 flex items-center justify-center text-3xl font-bold text-white mb-3 ring-4 ring-yellow-400/50 shadow-xl animate-pulse-slow">
                {top3[0].avatar_url ? (
                  <img src={top3[0].avatar_url} className="w-full h-full rounded-full object-cover" />
                ) : (
                  top3[0].full_name.charAt(0)
                )}
              </div>
              <Trophy className="h-7 w-7 text-yellow-400 mb-1" />
              <p className="font-bold text-foreground text-center">{top3[0].full_name}</p>
              <div className="flex items-center gap-1 mt-1">
                <Target className="h-4 w-4 text-primary" />
                <span className="text-lg font-bold text-primary">{top3[0].total_conversions}</span>
              </div>
              <div className="bg-yellow-400/20 rounded-t-xl w-full h-32 mt-3 flex items-center justify-center border border-yellow-400/30">
                <span className="text-4xl font-bold text-yellow-500">1</span>
              </div>
            </div>
          )}

          {/* 3rd Place */}
          {top3[2] && (
            <div className="flex flex-col items-center w-48">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-2xl font-bold text-white mb-3 ring-4 ring-amber-500/50 shadow-lg">
                {top3[2].avatar_url ? (
                  <img src={top3[2].avatar_url} className="w-full h-full rounded-full object-cover" />
                ) : (
                  top3[2].full_name.charAt(0)
                )}
              </div>
              <Medal className="h-6 w-6 text-amber-600 mb-1" />
              <p className="font-semibold text-foreground text-sm text-center">{top3[2].full_name}</p>
              <div className="flex items-center gap-1 mt-1">
                <Target className="h-3.5 w-3.5 text-primary" />
                <span className="text-sm font-bold text-primary">{top3[2].total_conversions}</span>
              </div>
              <div className="bg-amber-500/20 rounded-t-xl w-full h-16 mt-3 flex items-center justify-center">
                <span className="text-3xl font-bold text-amber-600">3</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="elevated-card rounded-xl p-5 text-center">
          <Users className="h-6 w-6 text-primary mx-auto mb-2" />
          <p className="text-2xl font-bold text-foreground">{ranking.length}</p>
          <p className="text-sm text-muted-foreground">Membros da Equipe</p>
        </div>
        <div className="elevated-card rounded-xl p-5 text-center">
          <Target className="h-6 w-6 text-success mx-auto mb-2" />
          <p className="text-2xl font-bold text-foreground">
            {ranking.reduce((sum, r) => sum + r.total_conversions, 0)}
          </p>
          <p className="text-sm text-muted-foreground">Total Conversões</p>
        </div>
        <div className="elevated-card rounded-xl p-5 text-center">
          <TrendingUp className="h-6 w-6 text-warning mx-auto mb-2" />
          <p className="text-2xl font-bold text-foreground">
            {ranking.length > 0
              ? Math.round(ranking.reduce((sum, r) => sum + r.conversion_rate, 0) / ranking.length)
              : 0}%
          </p>
          <p className="text-sm text-muted-foreground">Taxa Média de Conversão</p>
        </div>
      </div>

      {/* Full List */}
      <div className="elevated-card rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border/50 bg-muted/30">
          <h3 className="font-semibold text-foreground">Ranking Completo</h3>
        </div>
        <div className="divide-y divide-border/30">
          {ranking.map((user, index) => (
            <div
              key={user.user_id}
              className={`flex items-center gap-4 px-6 py-4 bg-gradient-to-r ${getMedalBg(index)} transition-colors hover:bg-muted/20`}
            >
              <div className="w-8 text-center">
                {getMedalIcon(index)}
              </div>
              <span className="text-lg font-bold text-muted-foreground w-8">
                {index + 1}
              </span>
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                {user.avatar_url ? (
                  <img src={user.avatar_url} className="w-full h-full rounded-full object-cover" />
                ) : (
                  user.full_name.charAt(0)
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate">{user.full_name}</p>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div className="text-center">
                  <p className="font-bold text-foreground">{user.total_attended}</p>
                  <p className="text-xs text-muted-foreground">Atendidos</p>
                </div>
                <div className="text-center">
                  <p className="font-bold text-success">{user.total_conversions}</p>
                  <p className="text-xs text-muted-foreground">Conversões</p>
                </div>
                <div className="text-center min-w-[60px]">
                  <div className="flex items-center gap-1">
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden w-12">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${user.conversion_rate}%` }}
                      />
                    </div>
                    <span className="font-bold text-foreground">{user.conversion_rate}%</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Taxa</p>
                </div>
              </div>
            </div>
          ))}
          {ranking.length === 0 && (
            <div className="px-6 py-12 text-center text-muted-foreground">
              <Trophy className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p>Nenhum membro no ranking ainda.</p>
              <p className="text-sm mt-1">Converta pacientes para aparecer aqui!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
