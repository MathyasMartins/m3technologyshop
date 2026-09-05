# Direção visual — M³ Technology Store

## Abordagens consideradas

### Tema: Tech Editorial Claro

Uma loja de tecnologia com fundos claros, tipografia editorial e acentos ciano precisos, equilibrando credibilidade corporativa com energia de inovação.

**Probability:** 0.07

### Tema: Control Room Neon

Uma experiência mais imersiva, com superfícies escuras, brilho ciano e linguagem visual inspirada em consoles técnicos e interfaces de monitoramento.

**Probability:** 0.04

### Tema: Oficina Modular

Uma direção funcional e tátil, baseada em blocos modulares, linhas técnicas e sinalização visual de bancada, com destaque para organização e eficiência.

**Probability:** 0.08

## Abordagem escolhida: Tech Editorial Claro

### Design Movement

**Swiss International Style reinterpretado para comércio digital B2B**, combinando composição editorial assimétrica, grids rigorosos, contraste tipográfico e sinalização técnica discreta.

### Core Principles

1. **Clareza operacional:** o catálogo, o preço, o estoque e o próximo passo devem ser identificados rapidamente.
2. **Contraste controlado:** áreas de navegação e identidade usam azul petróleo profundo; áreas de decisão e leitura permanecem claras e arejadas.
3. **Precisão tecnológica:** ciano aparece como sinal de estado, ação e foco, nunca como preenchimento decorativo excessivo.
4. **Confiança de compra:** cartões, tabelas e checkout têm hierarquia calma, bordas finas, sombras suaves e feedback explícito.

### Color Philosophy

O azul petróleo `#033b52` representa conhecimento técnico e estabilidade. O ciano `#00d2ff` é reservado para pontos de energia: estado ativo, links importantes, foco e ações primárias. O fundo `#f8fafc` evita fadiga visual durante pesquisa e comparação. Branco puro sustenta os cards como superfícies de trabalho, enquanto `#0f172a` garante leitura de alto contraste.

### Layout Paradigm

A composição parte de uma **coluna de navegação fixa e um canvas editorial assimétrico**. A home alterna uma faixa hero com texto ancorado à esquerda e uma área de produtos com filtros laterais em desktop. O conteúdo não fica preso em um único bloco central; ele se expande em trilhas horizontais, painéis laterais e seções com respiro.

### Signature Elements

A interface usará filetes ciano de 2px para indicar seleção e foco, micro-rótulos em caixa alta com tracking técnico e pequenos marcadores de status em formato de ponto. A marca terá um monograma `M³` geométrico como símbolo visual, separado do nome tipográfico.

### Interaction Philosophy

Cada interação deve confirmar uma decisão. Botões respondem com compressão sutil, cards de produto elevam-se poucos pixels, filtros atualizam sem perder o contexto e estados de carregamento preservam a estrutura da tela. O carrinho permanece acessível sem interromper a pesquisa.

### Animation

Entradas de página usam opacidade e deslocamento vertical curto, com duração entre 180ms e 260ms. Cards entram em cascata com intervalos de 40ms. Hover usa apenas transform e sombra. O painel lateral do carrinho nasce de sua borda de origem. Todas as animações não essenciais serão desativadas em `prefers-reduced-motion: reduce`.

### Typography System

A família de display será **Space Grotesk**, usada em títulos, preços e grandes números. O corpo será **DM Sans**, escolhido pela leitura confortável em interfaces. Labels técnicos usam DM Sans semibold, caixa alta e tracking de `0.12em`. A hierarquia privilegia títulos fortes à esquerda, subtítulos compactos e preços com grande contraste.

### Brand Essence

**A vitrine técnica para quem compra tecnologia com critério, velocidade e segurança — sem ruído visual.**

Personalidade: **precisa, confiável, progressiva**.

### Brand Voice

Headlines são diretas e informativas. CTAs usam verbos de ação concretos. Microcopy explica o que acontece e evita urgência artificial.

> “Tecnologia pronta para entrar em operação.”

> “Compare especificações. Escolha com segurança.”

### Wordmark & Logo

O símbolo será um monograma geométrico `M³`: três hastes verticais conectadas por uma diagonal ascendente, com o expoente como bloco superior separado. O wordmark combina “M³” em Space Grotesk semibold com “TECHNOLOGY” em DM Sans monoespaçado visual, criando uma assinatura corporativa sem depender de texto em uma fonte padrão isolada.

### Signature Brand Color

**Ciano M³ `#00d2ff`** — usado como uma linha de energia que conecta navegação, estados ativos e ações de compra.

## Style Decisions

- A presença global da marca exige o monograma geométrico `M³` e o wordmark `TECHNOLOGY` como âncora de navegação, inclusive no header das páginas de compra.
- O ciano `#00d2ff` é reservado a ações primárias, estados ativos, foco, marcadores de estoque e tags técnicas; não será usado como preenchimento decorativo amplo.
- Todo card de produto deve priorizar, nessa ordem, categoria, nome, prova operacional/estoque, preço e ação de compra.
- Imagens de geração que retornarem placeholder de falha não devem aparecer no produto final; a interface usa imagens editoriais estáveis até que os assets proprietários estejam prontos.
