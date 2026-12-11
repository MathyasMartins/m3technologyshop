// Documentos jurídicos da loja. Dados da empresa e do encarregado vêm de @/legal/config.
// Textos base escritos a partir da LGPD (Lei 13.709/2018), do CDC (Lei 8.078/1990), do Decreto 7.962/2013,
// do Marco Civil da Internet (Lei 12.965/2014) e das Resoluções CD/ANPD 2/2022, 15/2024, 18/2024 e 19/2024.
// Não substituem a revisão de um(a) advogado(a).
import { Link } from "react-router-dom";
import { LEGAL } from "@/legal/config";

const { company, privacy } = LEGAL;

function LegalDoc({ eyebrow, title, accent, children }: { eyebrow: string; title: string; accent: string; children: React.ReactNode }) {
  return (
    <section className="page-section legal-doc">
      <div className="page-header compact">
        <div>
          <p className="eyebrow">M³ / {eyebrow}</p>
          <h1>
            {title} <span>{accent}</span>
          </h1>
        </div>
        <small className="muted">
          Versão {LEGAL.version} · atualizada em {LEGAL.updatedAt}
        </small>
      </div>
      <div className="legal-body">{children}</div>
    </section>
  );
}

function CompanyBlock() {
  return (
    <ul>
      <li>
        <strong>{company.legalName}</strong> ({company.tradeName}), CNPJ {company.cnpj}
      </li>
      <li>Endereço: {company.address}</li>
      <li>
        Atendimento: {company.email} · {company.phone} · {company.supportHours}
      </li>
    </ul>
  );
}

// ---------------------------------------------------------------- Política de Privacidade
export function PrivacyPolicy() {
  return (
    <LegalDoc eyebrow="privacidade" title="Política de" accent="Privacidade.">
      <p>
        Esta política explica quais dados pessoais a {company.tradeName} trata quando você usa a loja, para quê, com quem eles são compartilhados, por
        quanto tempo ficam guardados e como você exerce seus direitos, conforme a Lei Geral de Proteção de Dados Pessoais (LGPD — Lei nº 13.709/2018).
      </p>

      <h2>1. Quem é o controlador dos seus dados</h2>
      <CompanyBlock />

      <h2>2. Encarregado (canal de privacidade)</h2>
      <p>
        Para qualquer assunto sobre dados pessoais, fale com <strong>{privacy.dpoName}</strong> pelo e-mail <strong>{privacy.dpoEmail}</strong>. O
        encarregado é o canal de comunicação entre a loja, você e a Agência Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>3. Quais dados tratamos</h2>
      <ul>
        <li>
          <strong>Cadastro:</strong> nome, e-mail e telefone (opcional). A senha nunca é guardada em texto: armazenamos apenas um resumo criptográfico
          irreversível (hash).
        </li>
        <li>
          <strong>Entrega:</strong> endereços cadastrados (destinatário, CEP, rua, número, complemento, bairro, cidade e UF).
        </li>
        <li>
          <strong>Pedidos:</strong> produtos, valores, frete escolhido, situação do pagamento e da entrega, e uma cópia do endereço de entrega do pedido.
        </li>
        <li>
          <strong>Pagamento:</strong> processado pelo Mercado Pago. Os dados do cartão são digitados no formulário do próprio Mercado Pago e não passam
          nem ficam guardados nos nossos servidores. Recebemos apenas o resultado da transação (situação, meio de pagamento, parcelas). O CPF, quando
          você o informa no pagamento, é repassado ao Mercado Pago e pode constar no retorno da transação.
        </li>
        <li>
          <strong>Atendimento e avaliações:</strong> mensagens enviadas pelo formulário de contato e avaliações de produtos. Seu nome cadastrado aparece
          publicamente junto da avaliação que você publicar.
        </li>
        <li>
          <strong>Registros técnicos:</strong> endereço IP e data e hora de acesso, usados para segurança (por exemplo, limitar tentativas de login) e,
          quando exigido, guardados pelo prazo do art. 15 do Marco Civil da Internet.
        </li>
        <li>
          <strong>Aceite dos termos:</strong> a versão destes documentos aceita no cadastro e a data do aceite.
        </li>
      </ul>
      <p>Não tratamos dados pessoais sensíveis (como saúde, biometria ou religião) e não fazemos decisões automatizadas sobre você.</p>

      <h2>4. Para que usamos e com qual base legal</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Finalidade</th>
              <th>Base legal (LGPD)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Criar e manter sua conta; processar pedidos, pagamento e entrega; atendimento</td>
              <td>Execução de contrato (art. 7º, V)</td>
            </tr>
            <tr>
              <td>E-mails sobre a conta: confirmação de e-mail, redefinição de senha e avisos de segurança</td>
              <td>Execução de contrato (art. 7º, V) e legítimo interesse em proteger sua conta (art. 7º, IX)</td>
            </tr>
            <tr>
              <td>Segurança da loja e prevenção a fraudes (inclusive a análise antifraude do Mercado Pago)</td>
              <td>Legítimo interesse (art. 7º, IX, e art. 10)</td>
            </tr>
            <tr>
              <td>Guarda de pedidos e documentos fiscais; registros de acesso</td>
              <td>Cumprimento de obrigação legal ou regulatória (art. 7º, II)</td>
            </tr>
            <tr>
              <td>Publicação da sua avaliação de produto</td>
              <td>Consentimento, dado ao enviar a avaliação (art. 7º, I)</td>
            </tr>
            <tr>
              <td>Defesa em processos judiciais, administrativos ou arbitrais</td>
              <td>Exercício regular de direitos (art. 7º, VI)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>Não enviamos e-mails de marketing. Se um dia passarmos a enviar, isso só acontecerá com o seu consentimento, que poderá ser retirado a qualquer momento.</p>

      <h2>5. Com quem compartilhamos</h2>
      <p>Compartilhamos apenas o necessário para cada finalidade, com fornecedores que tratam os dados em nosso nome ou para concluir o seu pedido:</p>
      <ul>
        <li>
          <strong>Mercado Pago</strong> — pagamento (cartão e PIX) e prevenção a fraudes.
        </li>
        <li>
          <strong>Melhor Envio e transportadoras</strong> — cálculo do frete (usa apenas os CEPs e as medidas dos pacotes) e, no envio, os dados de
          entrega necessários para a etiqueta.
        </li>
        <li>
          <strong>Brevo</strong> — envio dos e-mails da conta (nome e e-mail).
        </li>
        <li>
          <strong>Render, Neon e Vercel</strong> — hospedagem do site, do servidor e do banco de dados.
        </li>
        <li>
          <strong>ViaCEP</strong> — ao digitar o CEP no cadastro de endereço, seu navegador consulta esse serviço para preencher a rua e a cidade.
        </li>
        <li>
          <strong>Autoridades</strong> — quando houver obrigação legal ou ordem judicial.
        </li>
      </ul>
      <p>Não vendemos nem alugamos dados pessoais.</p>

      <h2>6. Transferência internacional</h2>
      <p>
        Alguns fornecedores guardam ou processam dados fora do Brasil: Render, Neon e Vercel (Estados Unidos) e Brevo (União Europeia). Essas
        transferências se apoiam nos mecanismos do art. 33 da LGPD, como cláusulas contratuais com os fornecedores, observada a Resolução CD/ANPD nº
        19/2024. Você pode pedir mais informações sobre elas ao encarregado.
      </p>

      <h2>7. Por quanto tempo guardamos</h2>
      <ul>
        <li>
          <strong>Conta e endereços:</strong> enquanto a conta existir. Ao excluir a conta, o cadastro é anonimizado e os endereços são apagados na hora.
        </li>
        <li>
          <strong>Pedidos e registros de pagamento:</strong> pelo prazo exigido pela legislação fiscal e de defesa do consumidor (em regra, 5 anos), mesmo
          depois da exclusão da conta, sem ligação com o seu cadastro (art. 16, I, da LGPD).
        </li>
        <li>
          <strong>Registros de acesso:</strong> 6 meses (art. 15 do Marco Civil da Internet).
        </li>
        <li>
          <strong>Links enviados por e-mail:</strong> o de confirmação de e-mail vale por 24 horas e o de redefinição de senha por 1 hora; ambos só
          funcionam uma vez.
        </li>
      </ul>

      <h2>8. Seus direitos</h2>
      <p>Pelo art. 18 da LGPD, você pode, a qualquer momento e sem custo:</p>
      <ul>
        <li>confirmar se tratamos seus dados e acessá-los;</li>
        <li>corrigir dados incompletos, inexatos ou desatualizados;</li>
        <li>pedir a anonimização, o bloqueio ou a eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a lei;</li>
        <li>pedir a portabilidade dos dados;</li>
        <li>pedir a eliminação dos dados tratados com o seu consentimento e revogar o consentimento;</li>
        <li>saber com quais entidades públicas e privadas compartilhamos seus dados;</li>
        <li>ser informado sobre a possibilidade de não consentir e as consequências da negativa.</li>
      </ul>
      <p>
        <strong>Como exercer:</strong> em <Link to="/conta">Minha conta → Privacidade e dados</Link> você corrige seus dados, baixa uma cópia completa
        deles e exclui a conta, na hora. Para os demais pedidos, escreva para {privacy.dpoEmail}. Confirmamos a existência e o acesso aos dados de forma
        simplificada imediatamente, ou por declaração completa em até 15 dias (art. 19). Você também pode peticionar à ANPD e aos órgãos de defesa do
        consumidor.
      </p>

      <h2>9. Segurança</h2>
      <p>
        Usamos conexão criptografada (HTTPS), senhas guardadas apenas como hash, acesso restrito ao painel administrativo, links de uso único com prazo e
        encerramento de todas as sessões ao trocar a senha. Se ocorrer um incidente de segurança que possa trazer risco ou dano relevante, comunicaremos
        a ANPD e as pessoas afetadas em até 3 dias úteis, conforme a Resolução CD/ANPD nº 15/2024.
      </p>

      <h2>10. Cookies e armazenamento no navegador</h2>
      <p>
        A loja não usa cookies de publicidade nem de análise de audiência. Guardamos no armazenamento local do seu navegador apenas o que é estritamente
        necessário para o site funcionar: a sessão de login e o carrinho. Você pode apagá-los saindo da conta ou limpando os dados do site no navegador.
        O formulário de pagamento do Mercado Pago, carregado no checkout, pode usar cookies e identificadores próprios para segurança e prevenção a
        fraudes, sob a política de privacidade do Mercado Pago.
      </p>

      <h2>11. Crianças e adolescentes</h2>
      <p>A loja não é direcionada a crianças e adolescentes. Compras e cadastros devem ser feitos por maiores de 18 anos.</p>

      <h2>12. Alterações desta política</h2>
      <p>
        Quando esta política mudar, a nova versão será publicada nesta página com a data de atualização. A versão aceita por você no cadastro fica
        registrada.
      </p>
    </LegalDoc>
  );
}

// ---------------------------------------------------------------- Termos de Uso
export function TermsOfUse() {
  return (
    <LegalDoc eyebrow="termos" title="Termos de" accent="Uso.">
      <p>
        Estes termos regem o uso da loja on-line {company.tradeName} e as compras feitas nela. Ao criar uma conta, você declara que leu e aceita estes
        termos e a <Link to="/privacidade">Política de Privacidade</Link>. Nada aqui afasta os direitos garantidos pelo Código de Defesa do Consumidor.
      </p>

      <h2>1. Quem vende</h2>
      <CompanyBlock />

      <h2>2. Cadastro</h2>
      <ul>
        <li>O cadastro é pessoal e deve ser feito por maiores de 18 anos, com dados verdadeiros.</li>
        <li>Você é responsável por manter sua senha em sigilo. Se suspeitar de uso indevido, troque a senha e avise o atendimento.</li>
        <li>Para finalizar compras é preciso confirmar o e-mail, pelo link que enviamos após o cadastro.</li>
      </ul>

      <h2>3. Produtos, preços e frete</h2>
      <ul>
        <li>As características essenciais de cada produto estão na página dele. As fotos são ilustrativas.</li>
        <li>Os preços estão em reais e valem para compras pela loja on-line.</li>
        <li>O valor e o prazo do frete aparecem, separados do valor dos produtos, antes do pagamento.</li>
        <li>A venda depende da disponibilidade em estoque no momento da confirmação do pagamento.</li>
      </ul>

      <h2>4. Pedido e pagamento</h2>
      <ul>
        <li>Antes de pagar, você vê o resumo do pedido (produtos, quantidades, frete e total) e pode corrigir o carrinho e o endereço.</li>
        <li>O pagamento é feito por cartão de crédito, cartão de débito ou PIX, processado pelo Mercado Pago.</li>
        <li>O pedido é confirmado quando o pagamento é aprovado. O PIX tem prazo para pagamento; se ele expirar, o pedido é cancelado.</li>
        <li>Você acompanha a situação do pedido em Minha conta, onde o resumo do pedido fica disponível para consulta.</li>
      </ul>

      <h2>5. Entrega</h2>
      <ul>
        <li>O prazo de entrega informado no checkout é estimado pela transportadora e começa a contar após a aprovação do pagamento.</li>
        <li>Confira o endereço antes de pagar. Se houver tentativa de entrega sem sucesso, entraremos em contato para combinar uma solução.</li>
      </ul>

      <h2>6. Direito de arrependimento</h2>
      <p>
        Você pode desistir da compra em até 7 dias corridos a partir do recebimento do produto, sem precisar justificar (art. 49 do CDC). Os valores pagos,
        inclusive o frete, são devolvidos integralmente. Veja como fazer na <Link to="/trocas-e-devolucoes">Política de Trocas e Devoluções</Link>.
      </p>

      <h2>7. Garantia</h2>
      <p>
        Todos os produtos têm a garantia legal de 90 dias para produtos duráveis (art. 26, II, do CDC), além da garantia do fabricante quando houver. Em
        caso de defeito, veja a <Link to="/trocas-e-devolucoes">Política de Trocas e Devoluções</Link>.
      </p>

      <h2>8. Atendimento</h2>
      <p>
        Dúvidas, reclamações, cancelamentos e pedidos de arrependimento podem ser feitos pelo <Link to="/contato">formulário de contato</Link> ou por{" "}
        {company.email}. Confirmamos o recebimento imediatamente e respondemos em até 5 dias (Decreto nº 7.962/2013, art. 4º).
      </p>

      <h2>9. Avaliações</h2>
      <p>
        Só quem comprou e recebeu o produto pode avaliá-lo. Avaliações com conteúdo ofensivo, ilegal, dados pessoais de terceiros ou propaganda podem
        ser removidas.
      </p>

      <h2>10. Propriedade intelectual</h2>
      <p>A marca, o layout e os textos da loja pertencem à {company.tradeName} ou a seus licenciantes. Marcas de produtos pertencem aos seus fabricantes.</p>

      <h2>11. Alterações e legislação</h2>
      <p>
        Estes termos podem ser atualizados; a versão vigente fica nesta página com a data de atualização, e a compra segue os termos vigentes na data do
        pedido. Aplica-se a lei brasileira. Fica garantido ao consumidor o foro do seu domicílio (art. 101, I, do CDC).
      </p>
    </LegalDoc>
  );
}

// ---------------------------------------------------------------- Trocas e devoluções
export function ReturnsPolicy() {
  return (
    <LegalDoc eyebrow="trocas" title="Trocas e" accent="devoluções.">
      <h2>1. Arrependimento (até 7 dias após o recebimento)</h2>
      <ul>
        <li>
          Peça pelo <Link to="/contato">formulário de contato</Link> (assunto "Trocas e devoluções") ou por {company.email}, informando o número do
          pedido. É o mesmo canal on-line em que você comprou.
        </li>
        <li>Confirmamos o recebimento do seu pedido imediatamente e enviamos as instruções de devolução. O envio de volta não tem custo para você.</li>
        <li>Pedimos que o produto volte com os acessórios e manuais que o acompanham.</li>
        <li>
          Reembolso integral, incluindo o frete: no cartão, pedimos o estorno ao Mercado Pago imediatamente (o crédito aparece conforme a data de
          fechamento da fatura); no PIX, devolvemos o valor à conta de origem.
        </li>
      </ul>

      <h2>2. Produto com defeito</h2>
      <ul>
        <li>
          Prazo para reclamar: 90 dias a partir da entrega, para produtos duráveis. Se o defeito só aparecer com o uso (vício oculto), o prazo conta a
          partir de quando ele for percebido (art. 26 do CDC).
        </li>
        <li>
          Temos até 30 dias para resolver. Se não resolvermos, você escolhe entre a troca por outro produto igual, a devolução do valor pago ou o
          abatimento proporcional do preço (art. 18 do CDC).
        </li>
      </ul>

      <h2>3. Produto errado ou danificado na entrega</h2>
      <p>Avise o quanto antes pelo formulário de contato, com fotos da embalagem e do produto. Resolveremos por troca ou reembolso, sem custo para você.</p>

      <h2>4. Contato</h2>
      <CompanyBlock />
    </LegalDoc>
  );
}
