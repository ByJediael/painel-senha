# Painel de Senha — Secretaria Escolar

Sistema moderno de gerenciamento de filas para secretarias escolares. Desenvolvido com Next.js 15, Supabase e Tailwind CSS.

## Telas

| Rota | Dispositivo | Descrição |
|------|-------------|-----------|
| `/totem` | Tablet na entrada | Aluno retira a senha |
| `/painel` | TV no corredor | Exibe senha chamada em tempo real |
| `/atendente` | PC do funcionário | Chama próxima senha |
| `/admin` | PC da coordenação | Configurações e relatórios |

## Setup em 5 minutos

### 1. Crie uma conta no Supabase
Acesse [supabase.com](https://supabase.com) e crie um projeto gratuito.

### 2. Execute o schema
No painel do Supabase, vá em **SQL Editor** e execute o conteúdo de:
```
supabase/migrations/001_initial_schema.sql
```

### 3. Configure as variáveis de ambiente
Copie `.env.local.example` para `.env.local` e preencha:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
NEXT_PUBLIC_SCHOOL_SLUG=demo
```

As chaves estão em: Supabase → Settings → API

### 4. Crie o primeiro admin
No Supabase → Authentication → Users → Invite user (ou Add user), crie um usuário.

Depois no SQL Editor, execute:
```sql
INSERT INTO public.profiles (id, school_id, full_name, role)
VALUES (
  'UUID_DO_USUARIO_CRIADO',
  (SELECT id FROM public.schools WHERE slug = 'demo'),
  'Seu Nome',
  'admin'
);
```

### 5. Instale e rode localmente
```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`

## Deploy na Vercel (gratuito)

1. Suba o código para o GitHub
2. Acesse [vercel.com](https://vercel.com) → New Project → importe o repositório
3. Adicione as variáveis de ambiente (mesmas do `.env.local`)
4. Deploy automático!

## Stack

- **Next.js 15** — App Router, Server Actions
- **Supabase** — PostgreSQL + Realtime + Auth
- **Tailwind CSS + shadcn/ui** — UI moderna
- **Vercel** — Hospedagem gratuita

## Funcionalidades

- Múltiplas filas configuráveis (Matrícula, Documentos, Informações, etc.)
- Tipos de atendimento: Normal, Prioridade e Idoso (60+)
- Painel TV com animação e voz (Web Speech API)
- Atualização em tempo real via Supabase Realtime (WebSocket)
- Dashboard com estatísticas do dia
- Relatórios dos últimos 7 dias
- Gestão de guichês e atendentes
- Multi-guichê simultâneo
