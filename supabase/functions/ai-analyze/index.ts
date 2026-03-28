import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { patient, action, clinicInfo } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const daysSinceVisit = Math.floor(
      (Date.now() - new Date(patient.lastVisitDate).getTime()) / (1000 * 60 * 60 * 24)
    );

    const clinicContext = clinicInfo?.name || clinicInfo?.about
      ? `\n\nSobre a clínica:\n- Nome: ${clinicInfo.name || "Não informado"}\n- Descrição: ${clinicInfo.about || "Não informada"}`
      : "";

    let systemPrompt = "";
    let userPrompt = "";

    if (action === "analyze") {
      systemPrompt = `Você é um assistente de IA especializado em reativação de pacientes para clínicas médicas. Analise o paciente e forneça insights acionáveis em português do Brasil. Seja direto e prático. Use emojis para facilitar a leitura.${clinicContext}`;
      userPrompt = `Analise este paciente para reativação:
- Nome: ${patient.name}
- Último procedimento: ${patient.lastProcedure}
- Dias sem visita: ${daysSinceVisit}
- Tipo de pagamento: ${patient.paymentType}
- Status atual: ${patient.status}
- Classificação: ${patient.classification || "não classificado"}
- Score de prioridade: ${patient.priorityScore || 0}/100
${patient.birthday ? `- Aniversário: ${patient.birthday}` : ""}
${patient.notes ? `- Observações: ${patient.notes}` : ""}

Forneça: 1) Análise breve do perfil, 2) Nível de urgência de reativação, 3) Melhor canal de contato, 4) Melhor horário/dia sugerido, 5) Dicas específicas para este perfil.`;
    } else if (action === "message") {
      systemPrompt = `Você é um especialista em comunicação para clínicas médicas. Gere mensagens de reativação personalizadas, empáticas e profissionais em português do Brasil. A mensagem deve ser curta (máximo 3 parágrafos), usar tom acolhedor e incluir um call-to-action claro. Não use markdown, apenas texto simples com emojis.${clinicContext}`;
      userPrompt = `Gere uma mensagem de WhatsApp para reativar este paciente:
- Nome: ${patient.name}
- Último procedimento: ${patient.lastProcedure}
- Dias sem visita: ${daysSinceVisit}
- Classificação: ${patient.classification || "frio"}
${patient.birthday ? `- Aniversário: ${patient.birthday}` : ""}

A mensagem deve ser personalizada, empática e ter um convite para agendar.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit excedido. Tente novamente em alguns segundos." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA esgotados." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Erro no serviço de IA" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    return new Response(JSON.stringify({ result: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-analyze error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
