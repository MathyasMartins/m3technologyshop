# Notas de integração Mercado Pago — ETAPA 2


Consultas realizadas em 02/09/2026 na documentação oficial.


## Webhooks


A documentação brasileira informa que as notificações Webhooks incluem a assinatura secreta no header `x-signature`, no formato com os parâmetros `ts` e `v1`. A autenticidade deve ser conferida comparando a assinatura HMAC calculada no backend com a chave secreta configurada para a aplicação. O processamento deve consultar o recurso de pagamento no Mercado Pago usando o ID recebido, em vez de confiar cegamente no corpo da notificação.


Fonte: https://www.mercadopago.com.br/developers/en/docs/your-integrations/notifications/webhooks


## Checkout Bricks / pagamentos com cartão


A documentação do Payment Brick orienta que os dados coletados no frontend sejam enviados ao endpoint de pagamentos server-sidesim. Também informa que o header `X-Idempotency-Key` é obrigatório para evitar execução duplicada; a chave pode ser um UUID v4.


Fonte: https://www.mercadopago.com.ar/developers/en/docs/checkout-bricks/payment-brick/payment-submission/cards


## Implicações de implementação


O backend deverá validar autenticação e payload, buscar produtos e preços no PostgreSQL, executar o cálculo usando Decimal, criar o pedido e o registro Payment, e só então chamar o SDK do Mercado Pago. O access token permanecerá apenas no backend.


O webhook deverá validar `x-signature`, extrair o identificador do pagamento, consultar o pagamento na API do Mercado Pago, atualizar Payment e Order dentro de transação, e realizar a baixa de estoque somente na transição para APPROVED. Reentregas da mesma notificação não podem causar nova baixa.

