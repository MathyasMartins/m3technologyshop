# M³ Technology — loja virtual

- `frontend/` — React + Vite (site da loja e painel `/admin`). Publicado na **Vercel**.
- `backend/` — Node.js + Express + Prisma (API). Publicado no **Render** via `render.yaml`.
- Banco PostgreSQL no **Neon**. Pagamentos pelo **Mercado Pago** (Checkout Transparente, API de Orders): cartão de crédito, débito e PIX.
- E-mails da conta pelo **Brevo**, frete pelo **Melhor Envio**, imagens no **Cloudinary**.

## Variáveis de ambiente

**Render (API)** — veja `backend/.env.example`

| Variável | Obrigatória | Valor |
|---|---|---|
| `DATABASE_URL` | sim | URL do Neon **sem pooling**, terminando em `&connect_timeout=15` |
| `FRONTEND_URL` | sim | URL do site, sem `/` no final (várias separadas por vírgula) |
| `JWT_SECRET` | sim | gerado pelo Render (mínimo 32 caracteres) |
| `MERCADOPAGO_ACCESS_TOKEN` | sim | Access Token da aplicação |
| `MERCADOPAGO_WEBHOOK_SECRET` | sim | assinatura secreta do webhook |
| `MERCADOPAGO_STATEMENT_DESCRIPTOR` | não | texto na fatura do cartão |
| `BREVO_API_KEY` | sim* | chave da API do Brevo (*sem ela, confirmação de e-mail e recuperação de senha não funcionam) |
| `EMAIL_FROM` | com Brevo | remetente **verificado** no Brevo (ex.: `nao-responda@seudominio.com.br`) |
| `EMAIL_FROM_NAME` / `EMAIL_REPLY_TO` | não | nome do remetente (padrão "M³ Technology") / e-mail para respostas |
| `MELHORENVIO_TOKEN` | não | token do Melhor Envio. Sem ele, vale `SHIPPING_FLAT_AMOUNT` |
| `MELHORENVIO_USER_AGENT` | com Melhor Envio | `Nome da aplicação (email de contato técnico)` — exigência do Melhor Envio |
| `SHIPPING_ORIGIN_CEP` | com Melhor Envio | CEP de onde os pedidos são despachados |
| `MELHORENVIO_ENV` | não | `sandbox` para usar o ambiente de testes |
| `SHIPPING_FLAT_AMOUNT` | não | frete fixo em reais enquanto não houver Melhor Envio (padrão `0` = grátis) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | para upload | credenciais do Cloudinary (*Settings → API Keys*) |
| `CLOUDINARY_FOLDER` | não | pasta das imagens (padrão `m3-technology/produtos`) |

> As variáveis novas estão no `render.yaml`, mas em um Blueprint já criado o Render não as pede sozinho: cadastre-as em *Environment* do serviço. O `NODE_ENV=production` é definido no comando de start.

**Vercel (site)** — veja `frontend/.env.example`: `VITE_API_URL` e `VITE_MERCADOPAGO_PUBLIC_KEY`. Após alterar, faça *Redeploy*.

## Webhook do Mercado Pago

Em *Suas integrações → aplicação → Webhooks*, cadastre `https://<api>.onrender.com/webhooks/mercado-pago` com o evento **Order** e copie a assinatura secreta para `MERCADOPAGO_WEBHOOK_SECRET`. Faça isso no modo de teste e, depois, de novo no modo produção.

## E-mails (Brevo)

1. Crie a conta em brevo.com e, em *Senders, Domains & Dedicated IPs*, cadastre e verifique o remetente. Autentique o domínio (registros DNS DKIM/DMARC) para os e-mails não caírem no spam.
2. Em *SMTP & API → API Keys*, gere a chave e coloque em `BREVO_API_KEY`.

E-mails enviados (classe `EmailService`, em `backend/src/services/email.service.ts`): confirmação de e-mail no cadastro (link válido por 24 h), redefinição de senha (1 h, uso único), aviso de senha alterada e confirmação de exclusão de conta. Os links apontam para a **primeira** URL de `FRONTEND_URL`. O cliente só finaliza compras depois de confirmar o e-mail. Trocar ou redefinir a senha encerra todas as sessões abertas.

## Frete (Melhor Envio)

1. No painel do Melhor Envio, gere um token com permissão de **cotação de frete** (*Integrações → Permissões de acesso*). Para testar, use uma conta em sandbox.melhorenvio.com.br e `MELHORENVIO_ENV=sandbox`.
2. Defina `MELHORENVIO_TOKEN`, `MELHORENVIO_USER_AGENT` e `SHIPPING_ORIGIN_CEP`.
3. Em `/admin`, preencha **peso e medidas da embalagem** de cada produto. Produto sem medidas bloqueia a cotação (o log do Render indica o SKU).
4. As transportadoras oferecidas são as habilitadas no seu painel do Melhor Envio. O token expira: se o log mostrar "token do Melhor Envio inválido ou expirado", gere outro.

O frete é recalculado no servidor no momento da compra e o pedido guarda a opção escolhida (transportadora, serviço e prazo), exibida no `/admin` para a compra da etiqueta.

## Imagens (Cloudinary)

Com as variáveis `CLOUDINARY_*` definidas, o formulário de produto do `/admin` envia as imagens **direto do navegador** para o Cloudinary: a API apenas assina o envio, e o segredo nunca sai do servidor. As imagens são entregues otimizadas (`f_auto,q_auto` → WebP/AVIF, com largura limitada) pela CDN do Cloudinary.

## LGPD e documentos da loja

- Páginas `/privacidade`, `/termos` e `/trocas-e-devolucoes`, mais o rodapé com a identificação da empresa (Decreto 7.962/2013).
- **Preencha tudo em `frontend/client/src/legal/config.ts`** (campos entre colchetes: razão social, CNPJ, endereço, contatos e encarregado) e **peça a revisão de um(a) advogado(a)**. Ao mudar o texto dos documentos, atualize `version` e `updatedAt` nesse arquivo: a versão aceita por cada cliente fica gravada no cadastro.
- Em *Minha conta → Privacidade e dados*, o cliente corrige os dados, baixa uma cópia (JSON), troca a senha e exclui a conta. A exclusão anonimiza o cadastro e apaga endereços, avaliações e mensagens. Os pedidos ficam guardados pela obrigação fiscal, e a exclusão é bloqueada enquanto houver pedido em andamento.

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
