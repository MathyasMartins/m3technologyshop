# M³ Technology — loja virtual

- `frontend/` — React + Vite (site da loja e painel `/admin`). Publicado na **Vercel**.
- `backend/` — Node.js + Express + Prisma (API). Publicado no **Render** via `render.yaml`.
- Banco PostgreSQL no **Neon**. Pagamentos pelo **Mercado Pago** (Checkout Transparente, API de Orders): cartão de crédito, débito e PIX.

## Variáveis de ambiente

**Render (API)** — veja `backend/.env.example`

| Variável | Obrigatória | Valor |
|---|---|---|
| `DATABASE_URL` | sim | URL do Neon **sem pooling**, terminando em `&connect_timeout=15` |
| `FRONTEND_URL` | sim | URL do site, sem `/` no final (várias separadas por vírgula) |
| `JWT_SECRET` | sim | gerado pelo Render (mínimo 32 caracteres) |
| `MERCADOPAGO_ACCESS_TOKEN` | sim | Access Token da aplicação |
| `MERCADOPAGO_WEBHOOK_SECRET` | sim | assinatura secreta do webhook |
| `SHIPPING_FLAT_AMOUNT` | não | frete fixo por pedido em reais (padrão `0` = grátis) |
| `MERCADOPAGO_STATEMENT_DESCRIPTOR` | não | texto na fatura do cartão |

**Vercel (site)** — veja `frontend/.env.example`: `VITE_API_URL` e `VITE_MERCADOPAGO_PUBLIC_KEY`. Após alterar, faça *Redeploy*.

## Webhook do Mercado Pago

Em *Suas integrações → aplicação → Webhooks*, cadastre `https://<api>.onrender.com/webhooks/mercado-pago` com o evento **Order** e copie a assinatura secreta para `MERCADOPAGO_WEBHOOK_SECRET`. Faça isso no modo de teste e, depois, de novo no modo produção.

## Primeiro administrador

1. Crie sua conta normalmente pelo site (tela *Entrar → Criar conta*).
2. Na pasta `backend`, com `DATABASE_URL` no `.env`, rode `npm run admin:promote -- seu@email.com`.
   (Alternativa: no Neon, *Tables → User*, mude `role` para `ADMIN`.)
3. Saia e entre de novo no site: aparece o menu **Administração** (`/admin`) para cadastrar produtos e gerenciar pedidos.

## Testar pagamentos (credenciais de teste)

Use os cartões de teste do Mercado Pago; o **nome do titular** define o resultado: `APRO` aprovado, `OTHE` recusado, `CONT` pendente (CPF `12345678909`). Para PIX em teste, use o e-mail de um usuário de teste (`@testuser.com`).

## Desenvolvimento local

```bash
cd backend && cp .env.example .env   # preencha
npx pnpm@10.4.1 install && npm run db:push && npm run dev
cd ../frontend && cp .env.example .env
npx pnpm@10.4.1 install && npm run dev
```

O banco é atualizado com `prisma db push` a cada deploy; mudanças no schema que apagariam dados fazem o deploy falhar de propósito.
