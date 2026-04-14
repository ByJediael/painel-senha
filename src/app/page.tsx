import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Monitor, Ticket, Users, LayoutDashboard } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-6">
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center mb-6">
          <BrandLogo height={56} className="max-h-14" />
        </div>
        <h1 className="text-4xl font-bold text-white mb-3">Painel de Senha</h1>
        <p className="text-blue-300 text-lg">Sistema de gerenciamento de filas para secretaria escolar</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
        <Link href="/totem" className="group">
          <div className="bg-white/10 hover:bg-white/20 border border-white/20 hover:border-blue-400/50 rounded-2xl p-6 text-center transition-all duration-200 cursor-pointer">
            <Ticket className="w-8 h-8 text-blue-300 mx-auto mb-3" />
            <h2 className="text-white font-semibold text-lg">Totem</h2>
            <p className="text-blue-300 text-sm mt-1">Retirar senha</p>
          </div>
        </Link>

        <Link href="/painel" className="group">
          <div className="bg-white/10 hover:bg-white/20 border border-white/20 hover:border-blue-400/50 rounded-2xl p-6 text-center transition-all duration-200 cursor-pointer">
            <Monitor className="w-8 h-8 text-blue-300 mx-auto mb-3" />
            <h2 className="text-white font-semibold text-lg">Painel TV</h2>
            <p className="text-blue-300 text-sm mt-1">Exibição de senhas</p>
          </div>
        </Link>

        <Link href="/atendente" className="group">
          <div className="bg-white/10 hover:bg-white/20 border border-white/20 hover:border-blue-400/50 rounded-2xl p-6 text-center transition-all duration-200 cursor-pointer">
            <Users className="w-8 h-8 text-blue-300 mx-auto mb-3" />
            <h2 className="text-white font-semibold text-lg">Atendente</h2>
            <p className="text-blue-300 text-sm mt-1">Chamar senhas</p>
          </div>
        </Link>

        <Link href="/admin" className="group">
          <div className="bg-white/10 hover:bg-white/20 border border-white/20 hover:border-blue-400/50 rounded-2xl p-6 text-center transition-all duration-200 cursor-pointer">
            <LayoutDashboard className="w-8 h-8 text-blue-300 mx-auto mb-3" />
            <h2 className="text-white font-semibold text-lg">Admin</h2>
            <p className="text-blue-300 text-sm mt-1">Configurações</p>
          </div>
        </Link>
      </div>

      <p className="text-white/30 text-sm mt-12">
        Secretaria Escolar · Sistema de Filas
      </p>
    </main>
  );
}

