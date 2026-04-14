import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchMyProfile } from "@/lib/supabase/fetch-my-profile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, TrendingUp, Clock, CheckCircle2, XCircle } from "lucide-react";
import { format, subDays, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";

export default async function RelatoriosPage() {
  const supabase = await createClient();
  const profile = await fetchMyProfile(supabase);
  if (!profile) {
    redirect("/login?redirect=/admin/relatorios");
  }

  const schoolId = profile.school_id;
  const today = startOfDay(new Date()).toISOString();
  const sevenDaysAgo = subDays(new Date(), 7).toISOString();

  const [
    { data: ticketsByQueue },
    { data: ticketsByType },
    { data: ticketsByDay },
    { data: recentSkipped },
  ] = await Promise.all([
    // Tickets by queue today
    supabase
      .from("painel_tickets")
      .select("queue_id, status, queue:painel_queues(name, prefix)")
      .eq("school_id", schoolId)
      .gte("created_at", today),

    // Tickets by type last 7 days
    supabase
      .from("painel_tickets")
      .select("type, status")
      .eq("school_id", schoolId)
      .gte("created_at", sevenDaysAgo),

    // Tickets per day last 7 days
    supabase
      .from("painel_tickets")
      .select("created_at, status")
      .eq("school_id", schoolId)
      .gte("created_at", sevenDaysAgo)
      .order("created_at"),

    // Recently skipped tickets
    supabase
      .from("painel_tickets")
      .select("ticket_code, queue:painel_queues(name), created_at")
      .eq("school_id", schoolId)
      .eq("status", "skipped")
      .gte("created_at", today)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  // Process tickets by queue
  const queueMap: Record<string, { name: string; prefix: string; total: number; done: number; waiting: number }> = {};
  ticketsByQueue?.forEach((t) => {
    const queue = t.queue as unknown as { name: string; prefix: string };
    if (!queue) return;
    if (!queueMap[t.queue_id]) {
      queueMap[t.queue_id] = { name: queue.name, prefix: queue.prefix, total: 0, done: 0, waiting: 0 };
    }
    queueMap[t.queue_id].total++;
    if (t.status === "done") queueMap[t.queue_id].done++;
    if (t.status === "waiting") queueMap[t.queue_id].waiting++;
  });

  // Process by type
  const typeMap: Record<string, { total: number; done: number }> = {
    normal: { total: 0, done: 0 },
    priority: { total: 0, done: 0 },
  };
  ticketsByType?.forEach((t) => {
    if (!typeMap[t.type]) return;
    typeMap[t.type].total++;
    if (t.status === "done") typeMap[t.type].done++;
  });

  // Process by day
  const dayMap: Record<string, { total: number; done: number }> = {};
  ticketsByDay?.forEach((t) => {
    const day = format(new Date(t.created_at), "dd/MM", { locale: ptBR });
    if (!dayMap[day]) dayMap[day] = { total: 0, done: 0 };
    dayMap[day].total++;
    if (t.status === "done") dayMap[day].done++;
  });

  const dayEntries = Object.entries(dayMap).slice(-7);
  const maxDayTotal = Math.max(...dayEntries.map(([, v]) => v.total), 1);

  const TYPE_LABELS: Record<string, string> = {
    normal: "Normal",
    priority: "Prioritário",
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-6 h-6" />
          Relatórios
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Dados de hoje e dos últimos 7 dias
        </p>
      </div>

      {/* Volume por dia */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Volume por dia (últimos 7 dias)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dayEntries.length === 0 ? (
            <p className="text-slate-400 text-sm">Sem dados ainda.</p>
          ) : (
            <div className="flex items-end gap-3 h-40">
              {dayEntries.map(([day, val]) => (
                <div key={day} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-slate-600 text-xs font-bold">{val.total}</span>
                  <div className="w-full relative flex flex-col justify-end" style={{ height: "100px" }}>
                    <div
                      className="w-full bg-blue-500 rounded-t-md transition-all"
                      style={{ height: `${(val.total / maxDayTotal) * 100}%`, minHeight: "4px" }}
                    />
                  </div>
                  <span className="text-slate-400 text-xs">{day}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Por fila hoje */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Por fila (hoje)</CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(queueMap).length === 0 ? (
              <p className="text-slate-400 text-sm">Sem senhas geradas hoje.</p>
            ) : (
              <div className="space-y-4">
                {Object.entries(queueMap).map(([, q]) => (
                  <div key={q.name}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-blue-100 rounded-md flex items-center justify-center">
                          <span className="text-blue-700 font-bold text-xs">{q.prefix}</span>
                        </div>
                        <span className="text-slate-700 font-medium text-sm">{q.name}</span>
                      </div>
                      <div className="flex gap-2 text-xs">
                        <Badge variant="secondary">{q.total} total</Badge>
                        <Badge variant="default">{q.done} atendidos</Badge>
                      </div>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${q.total > 0 ? (q.done / q.total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Por tipo */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Por tipo (últimos 7 dias)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(typeMap).map(([type, data]) => (
                <div key={type} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${
                      type === "normal" ? "bg-blue-500" :
                      type === "priority" ? "bg-amber-500" : "bg-emerald-500"
                    }`} />
                    <span className="text-slate-700 text-sm">{TYPE_LABELS[type]}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-slate-500 text-sm">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      {data.done}
                    </div>
                    <div className="flex items-center gap-1 text-slate-500 text-sm">
                      <Clock className="w-3 h-3 text-amber-500" />
                      {data.total - data.done}
                    </div>
                    <Badge variant="secondary">{data.total}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ausentes hoje */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <XCircle className="w-4 h-4 text-amber-500" />
            Senhas não atendidas hoje (ausentes)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!recentSkipped?.length ? (
            <p className="text-slate-400 text-sm">Nenhuma senha marcada como ausente hoje.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {recentSkipped.map((t) => {
                const queue = t.queue as unknown as { name: string } | null;
                return (
                  <div key={String(t.ticket_code)} className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <span className="font-bold text-amber-700">{t.ticket_code}</span>
                    <span className="text-amber-600 text-xs">{queue?.name}</span>
                    <span className="text-amber-400 text-xs">
                      {format(new Date(t.created_at), "HH:mm")}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

