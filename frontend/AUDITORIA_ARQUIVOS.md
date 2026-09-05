# Auditoria de rastreamento do frontend

## Resultado

A auditoria do frontend foi concluída no projeto `/home/ubuntu/m3-technology-storefront`. Não foram encontrados imports locais quebrados nem módulos internos pendentes para a compilação atual.

## Mapa principal

| Referência | Arquivo resolvido | Exports ou responsabilidade |
|---|---|---|
| `@/stores/cart` | `client/src/stores/cart.ts` | `CartLine`, `useCart`, `cartCount`, `cartTotal` |
| `@/lib/api` | `client/src/lib/api.ts` | cliente HTTP, `tokenStore`, métodos de catálogo, auth, pedidos, reviews e pagamento |
| `@/lib/utils` | `client/src/lib/utils.ts` | utilitários visuais |
| `@/hooks/useComposition` | `client/src/hooks/useComposition.ts` | hook de composição |
| `@/hooks/useMobile` | `client/src/hooks/useMobile.tsx` | detecção mobile |
| `@/hooks/usePersistFn` | `client/src/hooks/usePersistFn.ts` | referência persistente para callbacks |
| `@/components/ui/*` | `client/src/components/ui/` | primitives UI usados pelos componentes existentes |
| `./App` | `client/src/App.tsx` | shell, rotas e páginas do storefront |

## Rotas e componentes

As rotas declaradas em `App.tsx` possuem componentes correspondentes para login, visão geral, catálogo, detalhe de produto, carrinho, checkout, contato, conta e inspeção de pedido.

## Chamadas de API

As chamadas utilizadas pelo App (`getProducts`, `getProduct`, `login`, `register`, `processPayment`, `getOrders`, `getOrder`, `sendContact`, `getReviews` e `createReview`) estão exportadas pelo objeto `api` em `client/src/lib/api.ts`.

## Validação

`pnpm run check` e `pnpm run build` concluíram com sucesso. O único aviso é o tamanho de um chunk JavaScript acima de 500 kB; ele não representa arquivo ausente ou erro de resolução.
