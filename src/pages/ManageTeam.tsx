import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { UserPlus, Shield, Users, Trash2, Crown, Eye } from "lucide-react";

type AppRole = "admin" | "user" | "ranking";

interface TeamMember {
  user_id: string;
  full_name: string;
  role: AppRole;
}

export default function ManageTeam() {
  const { clinicId, isAdmin } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<AppRole>("user");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clinicId) return;
    loadMembers();
  }, [clinicId]);

  const loadMembers = async () => {
    setLoading(true);
    const { data: roles } = await supabase
      .from("user_roles")
      .select("user_id, role")
      .eq("clinic_id", clinicId!);

    if (!roles) { setLoading(false); return; }

    const userIds = roles.map((r: any) => r.user_id);
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", userIds);

    const memberList: TeamMember[] = roles.map((r: any) => {
      const profile = profiles?.find((p: any) => p.id === r.user_id);
      return {
        user_id: r.user_id,
        full_name: (profile as any)?.full_name || "Usuário",
        role: r.role as AppRole,
      };
    });

    setMembers(memberList);
    setLoading(false);
  };

  const handleChangeRole = async (userId: string, newRole: AppRole) => {
    const { error } = await supabase
      .from("user_roles")
      .update({ role: newRole })
      .eq("user_id", userId)
      .eq("clinic_id", clinicId!);

    if (error) {
      toast.error("Erro ao alterar papel");
      return;
    }
    toast.success("Papel atualizado!");
    loadMembers();
  };

  const handleRemoveMember = async (userId: string) => {
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", userId)
      .eq("clinic_id", clinicId!);

    if (error) {
      toast.error("Erro ao remover membro");
      return;
    }
    toast.success("Membro removido!");
    loadMembers();
  };

  const roleLabels: Record<AppRole, { label: string; icon: any; color: string }> = {
    admin: { label: "Administrador", icon: Crown, color: "text-warning" },
    user: { label: "Usuário", icon: Shield, color: "text-primary" },
    ranking: { label: "Ranking", icon: Eye, color: "text-info" },
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-[60vh] text-muted-foreground">
        <p>Apenas administradores podem gerenciar a equipe.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Users className="h-6 w-6" />
          Gerenciar Equipe
        </h1>
        <p className="text-muted-foreground mt-1">
          Gerencie os membros e níveis de acesso da clínica
        </p>
      </div>

      {/* Role descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="elevated-card rounded-xl p-4">
          <Crown className="h-5 w-5 text-warning mb-2" />
          <h4 className="font-semibold text-foreground text-sm">Administrador</h4>
          <p className="text-xs text-muted-foreground mt-1">
            Acesso total: CRM, importação, configurações e gerenciamento de equipe
          </p>
        </div>
        <div className="elevated-card rounded-xl p-4">
          <Shield className="h-5 w-5 text-primary mb-2" />
          <h4 className="font-semibold text-foreground text-sm">Usuário</h4>
          <p className="text-xs text-muted-foreground mt-1">
            CRM, importação de contatos e análises IA. Sem acesso a configurações
          </p>
        </div>
        <div className="elevated-card rounded-xl p-4">
          <Eye className="h-5 w-5 text-info mb-2" />
          <h4 className="font-semibold text-foreground text-sm">Ranking</h4>
          <p className="text-xs text-muted-foreground mt-1">
            Apenas visualização do dashboard gamificado de ranking
          </p>
        </div>
      </div>

      {/* Members List */}
      <div className="elevated-card rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border/50">
          <h3 className="font-semibold text-foreground">Membros ({members.length})</h3>
        </div>

        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : (
          <div className="divide-y divide-border/30">
            {members.map((member) => {
              const roleInfo = roleLabels[member.role];
              const RoleIcon = roleInfo.icon;
              return (
                <div key={member.user_id} className="flex items-center gap-4 px-6 py-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                    {member.full_name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{member.full_name}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <RoleIcon className={`h-3.5 w-3.5 ${roleInfo.color}`} />
                      <span className="text-xs text-muted-foreground">{roleInfo.label}</span>
                    </div>
                  </div>
                  <Select
                    value={member.role}
                    onValueChange={(v) => handleChangeRole(member.user_id, v as AppRole)}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Administrador</SelectItem>
                      <SelectItem value="user">Usuário</SelectItem>
                      <SelectItem value="ranking">Ranking</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive/60 hover:text-destructive"
                    onClick={() => handleRemoveMember(member.user_id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="elevated-card rounded-xl p-5">
        <p className="text-sm text-muted-foreground">
          💡 Para adicionar novos membros, peça para eles se cadastrarem no sistema.
          Depois, altere o papel deles aqui. Novos usuários são automaticamente criados como administradores
          de uma nova clínica. Para adicioná-los à sua clínica, entre em contato com o suporte.
        </p>
      </div>
    </div>
  );
}
