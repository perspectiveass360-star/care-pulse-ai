import { Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Upload, Kanban, Settings, LogOut, Trophy, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import logo from "@/assets/logo.png";

export default function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, isAdmin, isRanking, profile } = useAuth();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth", { replace: true });
  };

  const mainNavItems = [
    { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard", roles: ["admin", "user"] },
    { to: "/import", icon: Upload, label: "Importar CSV", roles: ["admin", "user"] },
    { to: "/crm", icon: Kanban, label: "CRM", roles: ["admin", "user"] },
    { to: "/ranking", icon: Trophy, label: "Ranking", roles: ["admin", "user", "ranking"] },
  ];

  const filteredNav = mainNavItems.filter((item) => role && item.roles.includes(role));

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 bg-sidebar border-r border-sidebar-border flex flex-col">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-sidebar-border">
        <img src={logo} alt="MedPulse CRM" width={36} height={36} />
        <div>
          <h1 className="text-lg font-bold text-sidebar-primary-foreground">MedPulse</h1>
          <p className="text-xs text-sidebar-foreground/60">CRM Inteligente</p>
        </div>
      </div>

      {/* User Info */}
      <div className="px-4 py-3 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center text-xs font-bold text-sidebar-primary">
            {profile?.full_name?.charAt(0) || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">
              {profile?.full_name || "Usuário"}
            </p>
            <p className="text-[10px] text-sidebar-foreground/50 capitalize">{role || "..."}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {filteredNav.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                active
                  ? "bg-sidebar-accent text-sidebar-primary"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-4 space-y-1">
        {isAdmin && (
          <>
            <Link
              to="/team"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                location.pathname === "/team"
                  ? "bg-sidebar-accent text-sidebar-primary font-medium"
                  : "text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
            >
              <Users className="h-5 w-5" />
              Equipe
            </Link>
            <Link
              to="/settings"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                location.pathname === "/settings"
                  ? "bg-sidebar-accent text-sidebar-primary font-medium"
                  : "text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
            >
              <Settings className="h-5 w-5" />
              Configurações
            </Link>
          </>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-destructive/70 hover:bg-destructive/10 hover:text-destructive transition-colors w-full"
        >
          <LogOut className="h-5 w-5" />
          Sair
        </button>
      </div>
    </aside>
  );
}
