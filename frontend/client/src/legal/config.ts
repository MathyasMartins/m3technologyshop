/**
 * Dados jurídicos da loja — ÚNICO lugar para preencher.
 * Usados na Política de Privacidade, nos Termos de Uso, na Política de Trocas e no rodapé do site.
 *
 * 1. Troque todos os campos entre [COLCHETES] pelos dados reais.
 * 2. Peça a revisão dos três documentos por um(a) advogado(a) antes de publicar.
 * 3. Sempre que mudar o TEXTO dos documentos, atualize `version` e `updatedAt`:
 *    a versão aceita por cada cliente no cadastro fica gravada no banco (prova do aceite).
 */
export const LEGAL = {
  version: "2026-12-11",
  updatedAt: "11 de dezembro de 2026",

  // Identificação do fornecedor (Decreto nº 7.962/2013, art. 2º, I e II)
  company: {
    tradeName: "M³ Technology",
    legalName: "Limitada",
    cnpj: "",
    address: "Rua Antonino Freire 2949, Irapuá II, 64800640,Floriano,PI,Brasil",
    email: "m3technology.br@gmail.com",
    phone: "99 984365064",
    supportHours: "Segunda a sexta, das 8h às 18h (exceto feriados)",
  },


  
  // Encarregado pelo tratamento de dados pessoais (LGPD art. 41; Resolução CD/ANPD nº 18/2024).
  // Agente de pequeno porte dispensado de indicar encarregado (Resolução CD/ANPD nº 2/2022) deve
  // ainda assim manter um canal de comunicação: nesse caso, use o nome do responsável e o e-mail do canal.
  privacy: {
    dpoName: "Assistente Pessoal de Privacidade (APP)",
    dpoEmail: "m3technology.br@gmail.com",
  },
} as const;
