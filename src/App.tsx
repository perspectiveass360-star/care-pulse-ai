import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "@/components/layout/ProtectedRoute";
import RoleRoute from "@/components/layout/RoleRoute";
import Auth from "./pages/Auth";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import CRM from "./pages/CRM";
import ImportCSV from "./pages/ImportCSV";
import Settings from "./pages/Settings";
import Ranking from "./pages/Ranking";
import ManageTeam from "./pages/ManageTeam";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<RoleRoute allowed={["admin", "user"]}><Dashboard /></RoleRoute>} />
              <Route path="/crm" element={<RoleRoute allowed={["admin", "user"]}><CRM /></RoleRoute>} />
              <Route path="/import" element={<RoleRoute allowed={["admin", "user"]}><ImportCSV /></RoleRoute>} />
              <Route path="/ranking" element={<Ranking />} />
              <Route path="/settings" element={<RoleRoute allowed={["admin"]}><Settings /></RoleRoute>} />
              <Route path="/team" element={<RoleRoute allowed={["admin"]}><ManageTeam /></RoleRoute>} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
