# RentFlow

Plataforma integrada para gestão, microgestão, controlo financeiro e protecção de negócios de aluguer de viaturas.

## M1 — Fundação e RentFlow Core

A aplicação usa Next.js App Router, Supabase Auth com sessões SSR via `@supabase/ssr`, PostgreSQL e RLS.

### Configuração local

1. Copie `.env.example` para `.env.local`.
2. Confirme `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no projecto Supabase RentFlow.
3. Instale dependências de forma reproduzível com `npm ci`.
4. Execute `npm run dev`.

A chave publishable/anon pode ser usada no browser em conjunto com RLS. Nunca colocar chaves secret ou service_role em variáveis `NEXT_PUBLIC_*`.

### Rotas principais

- `/login` — início de sessão.
- `/signup` — criação de conta com confirmação por email.
- `/forgot-password` e `/reset-password` — recuperação de acesso.
- `/app` — workspace autenticado e registo/consulta de negócios.
- `/preview` — protótipo conceptual, com dados fictícios.
- `/api/core/businesses` — API tenant-aware de negócios.
- `/api/core/profile` — consulta e actualização do perfil.

### Base de dados

As migrations em `supabase/migrations` definem identidade, memberships, negócios, configurações, auditoria, RLS e criação transaccional de negócios. A migration `rentflow_core_audit_triggers` acrescenta auditoria automática às alterações de negócio e configuração.

### Estado

A integração de Auth e workspace está em implementação no M1. A pré-visualização não representa funcionalidades operacionais de frota, reservas, contratos ou pagamentos.