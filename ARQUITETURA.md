# ETAPA 1 — Arquitetura proposta do e-commerce

## 1. Visão geral

O projeto será organizado como um monorepo simples, com backend e frontend independentes. O backend ficará responsável por autenticação, regras de negócio, acesso ao PostgreSQL via Prisma, integração server-side com o Mercado Pago e recebimento do webhook. O frontend consumirá exclusivamente a API REST e jamais terá acesso a credenciais privadas, ao banco ou à lógica de cálculo do pedido.

A aplicação poderá ser publicada em um subdomínio próprio, por exemplo `loja.exemplo.com`, enquanto o site principal de serviços continuará separado. Essa separação reduz acoplamento entre as duas experiências e permite evoluir o e-commerce sem alterar o site institucional.

## 2. Estrutura raiz

```text
 ecommerce/
 ├── backend/
 │   ├── prisma/
 │   │   ├── schema.prisma
 │   │   ├── migrations/
 │   │   └── seed.ts
 │   ├── src/
 │   │   ├── config/
 │   │   ├── controllers/
 │   │   ├── middlewares/
 │   │   ├── routes/
 │   │   ├── services/
 │   │   ├── repositories/
 │   │   ├── validators/
 │   │   ├── lib/
 │   │   ├── types/
 │   │   ├── app.ts
 │   │   └── server.ts
 │   ├── tests/
 │   ├── .env.example
 │   ├── package.json
 │   └── tsconfig.json
 ├── frontend/
 │   ├── public/
 │   ├── src/
 │   │   ├── assets/
 │   │   ├── components/
 │   │   ├── contexts/
 │   │   ├── hooks/
 │   │   ├── layouts/
 │   │   ├── pages/
 │   │   ├── routes/
 │   │   ├── services/
 │   │   ├── stores/
 │   │   ├── types/
 │   │   ├── utils/
 │   │   ├── App.tsx
 │   │   ├── main.tsx
 │   │   └── index.css
 │   ├── .env.example
 │   ├── package.json
 │   └── vite.config.ts
 ├── package.json
 └── README.md
```

## 3. Backend

| Diretório/arquivo | Responsabilidade prevista |
|---|---|
| `prisma/schema.prisma` | Fonte da modelagem relacional, tipos, índices, restrições e relações. |
| `prisma/migrations/` | Histórico versionado das alterações aplicadas ao PostgreSQL. |
| `prisma/seed.ts` | Dados iniciais, como administrador, categorias e produtos de demonstração. Nunca deverá conter senhas reais. |
| `src/config/` | Leitura e validação das variáveis de ambiente, configuração CORS, limites e ambiente de execução. |
| `src/lib/prisma.ts` | Instância única do `PrismaClient`, com ciclo de vida controlado. |
| `src/lib/mercado-pago.ts` | Cliente server-side do Mercado Pago; o access token nunca será enviado ao frontend. |
| `src/controllers/` | Adaptadores HTTP: recebem requisições, chamam serviços e formatam respostas. |
| `src/routes/` | Registro das rotas REST e aplicação de middlewares por domínio. |
| `src/services/` | Regras de negócio: autenticação, catálogo, pedidos, pagamentos, avaliações e contato. |
| `src/repositories/` | Consultas persistentes isoladas, evitando espalhar Prisma por controllers. |
| `src/validators/` | Schemas de entrada, usando uma biblioteca como Zod, incluindo validação de IDs, quantidades, e-mail e paginação. |
| `src/middlewares/` | JWT, autorização de admin, tratamento de erros, rate limiting, CORS, sanitização e correlação de requisições. |
| `src/types/` | Tipos de Request autenticado, respostas e contratos internos. |
| `tests/` | Testes unitários e de integração para autenticação, cálculo server-side, concorrência de estoque e webhook idempotente. |

### 3.1. Domínios previstos para as rotas

```text
src/routes/
 ├── auth.routes.ts
 ├── products.routes.ts
 ├── categories.routes.ts
 ├── reviews.routes.ts
 ├── contact.routes.ts
 ├── orders.routes.ts
 ├── payments.routes.ts
 ├── webhooks.routes.ts
 └── admin.routes.ts
```

A rota crítica `POST /process_payment` será implementada em `payments.routes.ts`, mas a lógica ficará em `payment.service.ts`. O controller não calculará valores. O serviço deverá buscar os produtos pelo ID no PostgreSQL, validar estoque, montar um snapshot dos itens e calcular subtotal e total com valores provenientes exclusivamente do banco.

O webhook ficará em `webhooks.routes.ts` e delegará o processamento para um serviço transacional. O modelo `Payment` foi incluído no schema para registrar o identificador do Mercado Pago, a chave de idempotência, o status, a resposta bruta e o momento de processamento. Isso permite rejeitar reprocessamentos e auditar mudanças sem confiar no payload recebido pelo navegador.

## 4. Frontend

| Diretório/arquivo | Responsabilidade prevista |
|---|---|
| `src/pages/` | Páginas associadas às rotas: vitrine, produto, contato, login, cadastro, checkout, pedidos e área administrativa. |
| `src/components/` | Componentes reutilizáveis, como card de produto, galeria, seletor de quantidade, estrelas, header e feedback de carregamento. |
| `src/layouts/` | Layout público da loja, layout autenticado do cliente e layout administrativo. |
| `src/routes/` | Configuração do React Router, proteção de rotas privadas e controle de acesso administrativo. |
| `src/services/api.ts` | Cliente HTTP centralizado para a API REST, com tratamento de token e erros. |
| `src/contexts/` | Contextos globais, como autenticação e preferências da loja. |
| `src/stores/` | Estado do carrinho e outros estados locais globais; Zustand é recomendado para o carrinho. |
| `src/hooks/` | Hooks de catálogo, autenticação, checkout e pedidos. |
| `src/types/` | Tipos TypeScript equivalentes aos contratos públicos da API. |
| `src/utils/` | Formatação de moeda, endereço, status e validações de apresentação. |

### 4.1. Páginas previstas

```text
src/pages/
 ├── Home/
 ├── ProductDetails/
 ├── Search/
 ├── Contact/
 ├── Login/
 ├── Register/
 ├── Cart/
 ├── Checkout/
 ├── Account/
 │   ├── Profile/
 │   ├── Addresses/
 │   └── Orders/
 ├── OrderDetails/
 └── Admin/
     ├── Products/
     ├── Categories/
     ├── Orders/
     ├── Reviews/
     └── ContactMessages/
```

O carrinho armazenará somente identificadores de produto e quantidades, podendo manter dados de exibição em cache. No checkout, o Payment Brick fornecerá o token e demais dados necessários ao pagamento; o frontend enviará esse payload juntamente com os IDs e quantidades para o backend. O preço mostrado na interface será informativo: a fonte autoritativa será sempre a consulta transacional no servidor.

## 5. Decisões de modelagem

O schema contempla as entidades solicitadas e algumas estruturas auxiliares necessárias para operação real. `ProductImage` suporta múltiplas imagens; `ProductCategory` implementa a relação muitos-para-muitos; `Address` separa endereços reutilizáveis do cliente; e `Payment` fornece rastreabilidade e idempotência para o Mercado Pago.

O `OrderItem` mantém nome, SKU, preço unitário e total da linha como snapshot. Assim, o histórico permanece correto mesmo que o produto seja renomeado ou tenha seu preço alterado posteriormente. O pedido também armazena `shippingAddressSnapshot`, pois um endereço cadastrado pode ser editado depois da compra.

A regra de que `Review.rating` deve estar entre 1 e 5 será aplicada pelo validator e pelo service. Como uma restrição `CHECK` é específica do banco e não é expressa diretamente no schema Prisma de forma portátil, ela deverá ser adicionada em uma migration SQL na etapa de migração/implantação. O mesmo princípio vale para regras adicionais de estoque que exigirem garantias condicionais.

## 6. Segurança considerada desde a modelagem

A senha será armazenada apenas em `passwordHash`, nunca em texto puro. O campo de papel (`role`) permitirá autorização de administrador no backend, sem confiar em flags recebidas do frontend. Dados sensíveis de pagamento não serão persistidos além do necessário para auditoria e reconciliação; especialmente, não serão armazenados número completo do cartão, código de segurança ou credenciais privadas do Mercado Pago.

A baixa de estoque deverá ocorrer dentro de transação, com verificação de disponibilidade e atualização condicional. O webhook deverá ser idempotente por `providerPaymentId` e/ou `idempotencyKey`, e mudanças de status deverão respeitar uma máquina de estados para evitar que uma notificação atrasada reabra ou aprove indevidamente um pedido cancelado.

## 7. Arquivos de ambiente previstos

```text
# backend/.env.example
DATABASE_URL="postgresql://usuario:senha@localhost:5432/ecommerce?schema=public"
JWT_SECRET="substituir-por-segredo-forte"
JWT_EXPIRES_IN="15m"
MERCADOPAGO_ACCESS_TOKEN="server-side-only"
MERCADOPAGO_WEBHOOK_SECRET="server-side-only"
FRONTEND_URL="https://loja.exemplo.com"
PORT="3333"

# frontend/.env.example
VITE_API_URL="https://api.exemplo.com"
VITE_MERCADOPAGO_PUBLIC_KEY="public-key-do-mercado-pago"
```

A chave pública pode ser exposta ao frontend conforme a integração do Payment Brick, mas o access token e o segredo de validação do webhook permanecerão exclusivamente no backend.
