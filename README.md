# CommitIQ (DevFlow Coach)

CommitIQ e uma plataforma de analise de commits e metricas de desenvolvimento, projetada para fornecer insights sobre a fluidez do workflow de engenharia.

## Stack

- **Next.js 16** (App Router)
- **React 19**
- **TypeScript**
- **Tailwind CSS** + **shadcn/ui**
- **Prisma 7**
- **PostgreSQL** ou **Prisma Accelerate / Prisma Postgres**
- **next-auth v4** com login GitHub
- Deploy preferencial em **Vercel**

## Como rodar localmente

1. Instale as dependencias:
   ```bash
   npm install
   ```
2. Crie o arquivo `.env` na raiz com base em `.env.example`:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/commit_iq?schema=public"
   AUTH_SECRET="um_secret_com_boa_entropia"
   AUTH_GITHUB_ID="client_id_do_github_oauth_app"
   AUTH_GITHUB_SECRET="client_secret_do_github_oauth_app"
   ```
3. Gere o Prisma Client:
   ```bash
   npm exec prisma generate
   ```
4. Sincronize o schema com o banco:
   ```bash
   npm exec prisma db push
   ```
5. Inicie o servidor:
   ```bash
   npm run dev
   ```
6. Acesse `http://localhost:3000`.

## Notas de ambiente

- Com **Prisma 7**, a URL do banco fica em `prisma.config.ts`; o `schema.prisma` nao deve mais declarar `datasource.url`.
- O projeto aceita dois formatos de `DATABASE_URL`:
  - `postgresql://` ou `postgres://` para conexao direta via `@prisma/adapter-pg`
  - `prisma://` ou `prisma+postgres://` para Prisma Accelerate / Prisma Postgres
- Se as variaveis `AUTH_GITHUB_ID` e `AUTH_GITHUB_SECRET` nao estiverem definidas, a home continua carregando, mas o login com GitHub fica desabilitado.

## Deploy na Vercel

1. Suba o codigo para o GitHub.
2. Importe o repositorio na [Vercel](https://vercel.com/new).
3. Configure as variaveis de ambiente de producao.
4. Garanta que o build execute `npm exec prisma generate` antes do `next build` se o ambiente nao fizer isso automaticamente.

## Limitacoes do MVP

- A rota `/api/analyze` processa ate `100` commits de forma sincrona.
- Em projetos grandes, o ideal e mover essa analise para background jobs.
