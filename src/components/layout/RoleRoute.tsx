import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

interface RoleRouteProps {
  children: React.ReactNode;
  allowed: ("admin" | "user" | "ranking")[];
}

export default function RoleRoute({ children, allowed }: RoleRouteProps) {
  const { role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!role || !allowed.includes(role)) {
    // Ranking users go to ranking, others go to dashboard
    if (role === "ranking") return <Navigate to="/ranking" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
