"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Queue } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { toast } from "sonner";

interface FilasClientProps {
  schoolId: string;
  queues: Queue[];
}

export default function FilasClient({ schoolId, queues: initialQueues }: FilasClientProps) {
  const [queues, setQueues] = useState(initialQueues);
  const [open, setOpen] = useState(false);
  const [editingQueue, setEditingQueue] = useState<Queue | null>(null);
  const [form, setForm] = useState({ name: "", prefix: "", description: "", priority_order: "0" });
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  function openNew() {
    setEditingQueue(null);
    setForm({ name: "", prefix: "", description: "", priority_order: String(queues.length + 1) });
    setOpen(true);
  }

  function openEdit(queue: Queue) {
    setEditingQueue(queue);
    setForm({
      name: queue.name,
      prefix: queue.prefix,
      description: queue.description ?? "",
      priority_order: String(queue.priority_order),
    });
    setOpen(true);
  }

  async function handleSave() {
    if (!form.name || !form.prefix) {
      toast.error("Nome e prefixo são obrigatórios.");
      return;
    }
    setSaving(true);

    if (editingQueue) {
      const res = await fetch("/api/admin/queues", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingQueue.id,
          school_id: schoolId,
          name: form.name,
          prefix: form.prefix,
          description: form.description.trim() || null,
          priority_order: Number(form.priority_order),
        }),
      });
      const json = (await res.json()) as { error?: string; data?: Queue };
      if (!res.ok) {
        toast.error(json.error ?? "Erro ao salvar.");
        setSaving(false);
        return;
      }
      if (json.data) {
        setQueues((prev) =>
          prev.map((q) => (q.id === editingQueue.id ? (json.data as Queue) : q))
        );
      }
      toast.success("Fila atualizada.");
    } else {
      const res = await fetch("/api/admin/queues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school_id: schoolId,
          name: form.name,
          prefix: form.prefix,
          description: form.description.trim() || null,
          priority_order: Number(form.priority_order),
        }),
      });
      const json = (await res.json()) as { error?: string; data?: Queue };
      if (!res.ok) {
        toast.error(json.error ?? "Erro ao criar fila.");
        setSaving(false);
        return;
      }
      if (json.data) setQueues((prev) => [...prev, json.data as Queue]);
      toast.success("Fila criada.");
    }

    setOpen(false);
    setSaving(false);
    router.refresh();
  }

  async function toggleActive(queue: Queue) {
    const res = await fetch("/api/admin/queues", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: queue.id,
        school_id: schoolId,
        is_active: !queue.is_active,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(json.error ?? "Erro ao alterar status.");
      return;
    }
    setQueues((prev) => prev.map((q) => (q.id === queue.id ? { ...q, is_active: !q.is_active } : q)));
    toast.success(`Fila ${queue.is_active ? "desativada" : "ativada"}.`);
  }

  async function deleteQueue(queue: Queue) {
    if (!confirm(`Deletar a fila "${queue.name}"? Isso apagará todas as senhas associadas.`)) return;

    const res = await fetch(
      `/api/admin/queues?id=${encodeURIComponent(queue.id)}&school_id=${encodeURIComponent(schoolId)}`,
      { method: "DELETE" }
    );
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast.error(json.error ?? "Erro ao deletar fila.");
      return;
    }
    setQueues((prev) => prev.filter((q) => q.id !== queue.id));
    toast.success("Fila deletada.");
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Filas de Atendimento</h1>
          <p className="text-slate-500 text-sm mt-1">Gerencie os tipos de atendimento disponíveis</p>
        </div>
        <Button onClick={openNew} className="bg-blue-600 hover:bg-blue-500">
          <Plus className="w-4 h-4 mr-2" />
          Nova Fila
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingQueue ? "Editar Fila" : "Nova Fila"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label>Nome da fila</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ex: Matrícula"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Prefixo</Label>
                  <Input
                    value={form.prefix}
                    onChange={(e) => setForm({ ...form, prefix: e.target.value.toUpperCase().slice(0, 1) })}
                    placeholder="M"
                    maxLength={1}
                    className="text-center font-bold text-lg"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Descrição (opcional)</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descrição exibida no totem"
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label>Ordem de prioridade</Label>
                <Input
                  type="number"
                  value={form.priority_order}
                  onChange={(e) => setForm({ ...form, priority_order: e.target.value })}
                  min={0}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                <Button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-500">
                  {saving ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {queues.map((queue) => (
          <Card key={queue.id} className={queue.is_active ? "" : "opacity-60"}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <span className="text-blue-700 font-black text-lg">{queue.prefix}</span>
                  </div>
                  <div>
                    <CardTitle className="text-base">{queue.name}</CardTitle>
                    <Badge variant={queue.is_active ? "default" : "secondary"} className="text-xs mt-1">
                      {queue.is_active ? "Ativa" : "Inativa"}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {queue.description && (
                <p className="text-slate-500 text-sm mb-4">{queue.description}</p>
              )}
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => openEdit(queue)}>
                  <Pencil className="w-3 h-3 mr-1" /> Editar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => toggleActive(queue)}>
                  {queue.is_active
                    ? <><ToggleRight className="w-3 h-3 mr-1" /> Desativar</>
                    : <><ToggleLeft className="w-3 h-3 mr-1" /> Ativar</>
                  }
                </Button>
                <Button size="sm" variant="ghost" onClick={() => deleteQueue(queue)} className="text-red-500 hover:text-red-700">
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {queues.length === 0 && (
          <div className="col-span-3 text-center py-12 text-slate-400">
            <p>Nenhuma fila cadastrada. Clique em "Nova Fila" para começar.</p>
          </div>
        )}
      </div>
    </div>
  );
}

