---
name: BrainRats
description: Sistema visual Placar de Acompanhamento & Treino para constância social de estudos em programação (web e PWA).
colors:
  accent-orange: "#d23f10"
  accent-orange-hover: "#a62f09"
  brand-orange: "#f4511e"
  accent-soft: "#ff8a65"
  shell-navy: "#111827"
  shell-raised: "#1b2333"
  canvas-cream: "#fff5ec"
  card-paper: "#ffffff"
  well-cream: "#fffaf5"
  well-hover: "#f2e5d7"
  border-lane: "#dfcfbf"
  border-lane-soft: "#e8dbcd"
  border-lane-strong: "#b8a28c"
  ink-primary: "#111827"
  ink-3: "#374151"
  ink-secondary: "#4b5563"
  ink-muted: "#6b6560"
  dark-canvas: "#090d14"
  dark-well: "#101723"
  dark-card: "#172030"
  dark-hover: "#243146"
  dark-border-lane: "#2a3547"
  dark-ink-primary: "#e7eaf0"
  dark-ink-strong: "#f3f4f7"
  success: "#10b981"
  gold: "#fbbf24"
  grape: "#7c3aed"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0em"
  score:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
    fontFeature: '"tnum" 1'
    fontVariation: '"wdth" 72'
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.05em"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  card: "20px"
  sheet: "24px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent-orange}"
    textColor: "#ffffff"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-orange-hover}"
  button-secondary:
    backgroundColor: "{colors.card-paper}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.title}"
    rounded: "{rounded.sm}"
    padding: "6px 12px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.well-hover}"
  button-dark:
    backgroundColor: "{colors.ink-primary}"
    textColor: "#ffffff"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "44px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "44px"
  field:
    backgroundColor: "{colors.well-cream}"
    textColor: "{colors.ink-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
    height: "44px"
  chip-category:
    backgroundColor: "{colors.well-cream}"
    textColor: "{colors.ink-3}"
    rounded: "{rounded.full}"
    padding: "2px 12px 2px 2px"
    height: "36px"
  chip-category-active:
    backgroundColor: "{colors.ink-primary}"
    textColor: "{colors.canvas-cream}"
    rounded: "{rounded.full}"
    padding: "2px 12px 2px 2px"
    height: "36px"
  card:
    backgroundColor: "{colors.card-paper}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "16px"
  well:
    backgroundColor: "{colors.well-cream}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "14px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "#cbd5e1"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
    height: "48px"
  nav-item-active:
    backgroundColor: "{colors.accent-orange}"
    textColor: "#ffffff"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
    height: "48px"
---

# Design System: BrainRats

## Overview

**Creative North Star: "Placar de Acompanhamento & Treino"**

O sistema visual do BrainRats trata a constância de estudos em programação como um placar de acompanhamento limpo e legível à primeira vista: uma casca escura fixa ancora a navegação enquanto a área de trabalho alterna entre papel creme quente no tema claro e ardósia profunda no tema escuro, preservando contraste WCAG 2.1 AA em cada superfície. A hierarquia privilegia registro sem fricção acima da dobra tanto no navegador desktop quanto no PWA móvel — o cabeçalho do desafio traz ações rápidas integradas ao título, o formulário de check-in pede apenas frente e título com detalhes recolhidos por padrão, e o bento de métricas coloca meta diária, ofensiva e calendário semanal lado a lado sem caixas redundantes.

As superfícies seguem um tom direto, técnico e encorajador, rejeitando ornamentos ruidosos ou prova social fabricada: não há gradientes decorativos, listras de fundo, halos com `blur-*`, sombras coloridas nem categorias em arco-íris. Toda a copy visível e os rótulos permanecem em Português do Brasil (PT-BR), e a cor entra apenas onde carrega significado operacional — laranja para a ação principal e dias cumpridos, esmeralda para metas batidas e presença ao vivo, ouro para liderança e ofensiva, e roxo exclusivo para o mecanismo de *Rest Day*.

**Key Characteristics:**
- Casca fixa + área de trabalho adaptável: navegação lateral e barra móvel permanecem em navy profundo nos dois temas; cards, formulários, placar e Hero adaptam-se entre claro e escuro com suporte a `env(safe-area-inset-*)` no PWA.
- Placar condensado tabular: numerais comparáveis de pontos, ofensiva, teto diário e tempo de foco usam `Archivo` condensada com algarismos tabulares, mantendo colunas e placares alinhados sob atualização dinâmica.
- Cinco frentes 100% neutras: **LeetCode**, **Projeto**, **Livros**, **ESW** e **Dados** compartilham superfícies neutras diferenciadas por ícone fixo e rótulo em PT-BR, com inversão de alto contraste quando selecionadas.
- Densidade operacional sem ruído: bordas nítidas de 1px separam papel (`.card`) de poços internos (`.well`), evitando aninhamento excessivo e mantendo leitura e envio rápidos em desktop e celular.

## Colors

A paleta combina uma base neutra quente (tema claro) ou ardósia escalonada (tema escuro) com uma única família de acento quente e três cores semânticas de domínio que não competem entre si.

### Primary
- **Laranja de Ação** (`accent-orange`): Cor primária de ação em botões principais (`.btn-primary`), item ativo da sidebar, dia cumprido no `WeekCalendar`, barra de progresso e badge `você` no placar. Garante contraste de `4.71:1` com texto branco.
- **Laranja Chama** (`brand-orange`) e **Laranja Suave** (`accent-soft`): Reservados para foco por teclado (`outline`), brilho do logotipo na casca escura, chama da ofensiva, estado ativo na barra móvel e marcador do dia atual. Nunca substituem `accent-orange` como fundo de texto branco.

### Secondary
- **Verde Meta** (`success`): Indica meta diária batida, progresso concluído no `ChallengeHero`, presença em estudo ao vivo (`.pill-success`) e feedback de publicação ou conexão ativa.
- **Ouro Pódio** (`gold`): Marca o 1º lugar no pódio e placar, ícone e contagem de ofensiva atual e barra da meta coletiva semanal.
- **Roxo Descanso** (`grape`): Cor exclusiva da mecânica de *Rest Day* — botões de descanso, célula descansada no `WeekCalendar`, aviso inline `tone="rest"` e contagem semanal de descansos.
- **Estados de Moderação e Erro** (`danger` / `warning`): Tokens semânticos vermelhos e âmbar (invertidos em `[data-theme="dark"]` via variáveis `--color-red-*` e `--color-amber-*`) usados somente em denúncias, alertas de invalidação, remoção de check-in e erros de validação.

### Neutral
- **Casca Navy** (`shell-navy` / `shell-raised`): Superfície escura persistente da barra lateral desktop (`AppShell`), barra inferior móvel e painel de marca no login, fixa nos dois temas.
- **Creme Quente** (`canvas-cream`): Fundo de página acolhedor no tema claro, reduzindo o ofuscamento do branco puro em sessões longas de estudo.
- **Papel Elevado** (`card-paper`) e **Poço Recuado** (`well-cream`): Dois degraus de superfície no claro; `.card` sustenta módulos principais e `.well` recua campos, métricas internas e blocos secundários, com `well-hover` para resposta tátil.
- **Ardósia Noturna** (`dark-canvas` / `dark-well` / `dark-card` / `dark-hover`): Escada de quatro degraus de luminância no tema escuro (`#090d14` < `#101723` < `#111827` < `#172030`) que mantém separação legível de painéis durante uso noturno.
- **Fios e Tintas** (`border-lane-soft` / `border-lane` / `border-lane-strong` e `ink-primary` / `ink-3` / `ink-secondary` / `ink-muted`): Hierarquia de traços de `1px` e textos calibrados para manter contraste mínimo `>= 4.5:1` em texto normal e `>= 3.0:1` em bordas de controle.

### Named Rules
**The Grape-Only-Rest Rule.** O tom `grape` pertence exclusivamente a estados e ações de *Rest Day*; conquistas, tags de revisão espaçada e categorias de estudo nunca usam roxo.

**The Neutral-Lane Rule.** As cinco categorias de estudo (**LeetCode**, **Projeto**, **Livros**, **ESW**, **Dados**) usam apenas superfícies neutras (`well`, `card`, `border-lane`) e trocam para inversão sólida (`ink-primary` sobre `canvas-cream` no claro; `dark-ink-strong` sobre `dark-canvas` no escuro) com ícone `Check` quando selecionadas.

## Typography

**Display Font:** Archivo (variável com eixo `wdth`, fallback `ui-sans-serif, system-ui, sans-serif`)
**Body Font:** Archivo (fallback `ui-sans-serif, system-ui, sans-serif`)
**Label/Mono Font:** JetBrains Mono (pesos `400`, `500`, `700`, fallback `ui-monospace, SFMono-Regular, monospace`)

**Character:** Geométrica firme e utilitária para leitura contínua em formulários e diários, combinada com numerais estreitos e tabulares para placares esportivos e metadados técnicos monoespaçados.

### Hierarchy
- **Display** (`800`, `2rem` em `sm+` / `1.5rem` no mobile e `PageHeader`, `line-height: 1.25`, `letter-spacing: -0.025em`): Títulos de desafio (`#hero-title`) e cabeçalhos de página interna.
- **Headline** (`800`, `1rem–1.125rem`, `line-height: 1.25`): Títulos de seção (`.section-title`) em formulários, feed e placares.
- **Title** (`700`, `0.875rem`, `line-height: 1.4`): Rótulos de botões primários, itens de navegação e cabeçalhos compactos de cards.
- **Score** (`800`, `1.25rem–1.875rem`, `line-height: 1`, `font-variation-settings: "wdth" 72`, `tabular-nums`, `letter-spacing: 0.01em`): Classe `.font-score` exclusiva para numerais comparáveis de destaque em placares, ofensiva, meta do dia, timer de foco e calendário semanal.
- **Body** (`400`, `0.875rem`, `line-height: 1.5`): Descrições de check-ins em Markdown, comentários, avisos e campos de entrada (`1rem` no input principal de check-in para evitar zoom automático no iOS).
- **Label** (`700`, `0.6875rem`, `letter-spacing: 0.05em`, uppercase em `.eyebrow`): Rótulos de métricas, códigos de convite, `@usernames`, datas de estudo e fusos horários em `JetBrains Mono`.

### Named Rules
**The Condensed-Score Rule.** A classe `.font-score` (`wdth: 72`, `tabular-nums`) aplica-se somente a numerais comparáveis de destaque; metadados e chips de `11px–12px` mantêm largura normal para preservar legibilidade.

## Layout

A estrutura espacial separa navegação persistente e área de trabalho rolável em largura máxima de `76rem` (`1216px`):
- **Desktop (`lg` `1024px+` e `xl` `1280px+`):** Sidebar fixa em `shell-navy` à esquerda — trilho compacto de `88px` (`5.5rem`) em `lg` com ofensiva resumida e barra completa de `256px` (`16rem`) em `xl` com marca e tira semanal. Na aba Início, o `ChallengeHero` ocupa a largura total acima de uma grade de duas colunas (coluna principal flexível + coluna lateral de `320px` em `lg` e `352px` em `xl`) onde o compositor de check-in e o feed ficam à esquerda e o `Scoreboard` + `Milestones` à direita.
- **Mobile (`< 1024px`):** A primeira dobra prioriza o `ChallengeHero` enxuto e o formulário de check-in logo abaixo; o calendário semanal e a faixa de meta coletiva/presença descem para o contexto móvel após o formulário. A navegação fixa na base tem 5 abas (`Início`, `Diário`, `Ranking`, `Desafios`, `Conectar`) com altura mínima de `64px` e respiro seguro inferior (`env(safe-area-inset-bottom)`), enquanto `Configurações` fica acessível pelo menu do perfil no cabeçalho adesivo (`env(safe-area-inset-top)`).
- **Diário:** Grade bento de duas colunas em `lg+` (coluna principal `1.35fr` para resumo unificado + filtros e coluna lateral `26.5rem–29rem` para o mapa de constância de 16 semanas).
- **Ritmo de espaçamento:** Múltiplos de `4px` e `8px` (`8px` entre ações e chips, `16px` interno de formulários e cartões compactos, `20px–24px` entre blocos da grade e `16px–20px` de preenchimento nos cartões).

## Elevation & Depth

O sistema adota elevação híbrida que combina sombra sutil no claro com progressão tonal e bordas nítidas no escuro:
- No **tema claro**, cartões principais recebem uma sombra quente discreta para se destacar do fundo creme, enquanto poços internos permanecem completamente planos dentro do cartão.
- No **tema escuro**, sombras difusas de cartões são zeradas (`0 0 0 0 transparent`) e a hierarquia nasce da escada tonal (`dark-canvas` → `dark-well` → `shell-navy` → `dark-card`) somada a bordas de `1px`.
- Apenas o `ChallengeHero` e menus flutuantes recebem elevação estrutural (`raised`).

### Shadow Vocabulary
- **card-light** (`box-shadow: 0 1px 2px rgb(17 24 39 / 0.04), 0 8px 24px -14px rgb(120 53 15 / 0.18)`): Elevação padrão de cartões no tema claro (desativada no tema escuro).
- **raised-light** (`box-shadow: 0 12px 32px -12px rgb(17 24 39 / 0.28)`): Destaque estrutural para `ChallengeHero` e menus sobrepostos no tema claro.
- **raised-dark** (`box-shadow: 0 12px 32px -12px rgb(0 0 0 / 0.6)`): Destaque estrutural para `ChallengeHero` e menus sobrepostos no tema escuro.
- **focus-ring** (`outline: 2px solid #f4511e; outline-offset: 2px`): Anel de foco por teclado em botões, links, abas e controles nativos.
- **field-focus** (`outline: 3px solid rgb(244 81 30 / 0.28)`): Halo de foco em campos de entrada combinado com borda `brand-orange` e transição de fundo para papel elevado.

### Named Rules
**The Tonal-Ladder Rule.** No tema escuro, nenhum `.card` usa sombra difusa para se destacar; a separação entre `dark-canvas`, `dark-well` e `dark-card` vem da progressão de luminância combinada a bordas de `1px`.

**The Single-Boundary Rule.** Sub-blocos `.well` dentro de `.card` usam borda sutil (`border-lane-soft`) sem sombra própria, nunca criando um terceiro nível de container com borda interna.

## Shapes

A geometria combina cantos firmemente arredondados com traços contínuos de `1px` para separar zonas operacionais sem aparência de vidro ou cartão frouxo:
- **Controles e campos:** Botões padrão, campos de texto e trilhos segmentados usam cantos médios (`12px`), enquanto botões compactos, presets do timer e itens de menu usam curvas suaves (`8px`).
- **Containers e painéis:** Cartões principais, `ChallengeHero` e diálogos em desktop usam cantos amplos (`20px`); blocos de destaque interno (ícone de cabeçalho, estado vazio, gaveta de detalhes do check-in e bloco de ofensiva da sidebar) usam `16px`.
- **Bottom sheets móveis:** Em telas menores que `640px`, diálogos modais ancoram na base com cantos superiores pronunciados (`24px`) sobre backdrop escuro translúcido (`60%` de opacidade com `2px` de desfoque).
- **Pílulas e faixas deslizantes:** Chips de categoria, avatares, badges de pontos e barras de progresso são pílulas completas (`9999px`). Listas horizontais no mobile ocultam a barra de rolagem nativa e aplicam máscara de desvanecimento na borda direita (`20px`) como pista visual de continuação.

## Components

### Buttons
Botões táteis com altura mínima de toque de `44px` no mobile (`36px` permitida na variante compacta em desktop) e micro-compressão (`scale(0.98)`) ao pressionar (desativada quando o usuário prefere movimento reduzido).
- **Shape:** Cantos médios (`12px` no padrão; `8px` na variante compacta).
- **Primary:** Fundo `accent-orange` com texto branco (`#ffffff`), preenchimento `8px 16px`, hover `accent-orange-hover` com anel externo `2px` em `brand-orange` a `40%`. Usado na ação principal de cada tela (Publicar check-in, Entrar, Salvar).
- **Secondary:** Fundo `card-paper` com borda `1px` em `border-lane` e texto `ink-primary`, hover em `well-hover` com borda `border-lane-strong`.
- **Variantes de apoio:** Botão escuro (`action` para alternar painéis do Diário), botão fantasma (hover `well-hover`), botão de casca (borda translúcida branca sobre fundo navy) e variantes semânticas de perigo e alerta (moderação e exclusão).

### Chips
Pílulas informativas e de seleção sempre acompanhadas de ícone ou rótulo textual — nunca diferenciadas apenas por cor.
- **Style:** Borda `1px` em `border-lane` (ou `border-lane-soft` em metadados), fundo `well-cream` ou `card-paper`, ícone da categoria à esquerda e texto de `12px` (peso `600`) em PT-BR.
- **State:** Chips selecionados invertem para `ink-primary` com texto `canvas-cream` e trocam o ícone da categoria por marca de verificação (`Check`); presença ao vivo usa pílula esmeralda (`success`) e denúncias usam chip vermelho semântico.

### Cards / Containers
Superfícies de papel estruturadas por bordas limpas de `1px`.
- **Corner Style:** `20px` em cartões principais; `12px` em poços internos (`well`).
- **Background:** `card-paper` no claro e `dark-card` no escuro para cartões principais; `well-cream` no claro e `dark-well` no escuro para poços internos.
- **Shadow Strategy:** `card-light` apenas no tema claro; plano no tema escuro.
- **Border:** Traço contínuo de `1px` em `border-lane-soft` (reforçado com `border-lane-strong` nos poços internos do `ChallengeHero` no tema claro).
- **Internal Padding:** `16px` a `20px` em formulários, feed e placar; `14px` em poços internos.

### Inputs / Fields
Campos com altura confortável de `44px` (`48px` no título principal de check-in) e elevação sutil de superfície ao receber foco.
- **Style:** Borda `1px` em `border-lane`, fundo `well-cream` (ou `card-paper` quando aninhado em um poço), raio `12px`, texto de `14px` (`16px` no título do check-in) e placeholder em `ink-muted`.
- **Focus:** Borda desloca para `brand-orange`, fundo passa para `card-paper` e surge halo translúcido de `3px` (`rgb(244 81 30 / 0.28)`).
- **Controles segmentados:** Trilho em poço interno com cantos `12px` e opções internas (`8px`, `36px` de altura) com estado ativo em `accent-orange` (ordenação do placar) ou `ink-primary` (dificuldade LeetCode).

### Navigation
Casca navy fixa nos dois temas com resposta responsiva de três estágios e suporte a deep-linking por parâmetro de aba (`?tab=`).
- **Sidebar desktop (`lg` / `xl`):** Fundo `shell-navy`, itens de `48px` de altura mínima com `12px` de raio; estado ativo em `accent-orange` sólido com texto branco e hover em `shell-raised`. Inclui bloco de ofensiva com tira semanal na base.
- **Mobile (`< lg`):** Cabeçalho adesivo no fundo do tema (`canvas-cream` / `dark-canvas`) com marca compacta, seletor de tema e menu do perfil; barra inferior fixa em `shell-navy` com 5 abas, barra indicadora superior em `brand-orange` e pílula de realce em `accent-orange` translúcido (`25%`).
- **Atalhos e movimento:** Link "Pular para o conteúdo", atalhos de teclado `Alt+N` (focar check-in) e `Alt+/` / `Ctrl+K` (buscar no diário), e transições de entrada curtas (`rise-in` `280ms`, `stamp` `360ms`, `reveal` `200ms` em `cubic-bezier(0.16, 1, 0.3, 1)`).

### ChallengeHero Bento
Cabeçalho integrado do desafio ativo dividido em topo limpo (`card-paper` no claro, `dark-well` no escuro) e grade bento de métricas.
- **Topo:** Seletor de desafio ou pílula de status com indicador colorido, metadados em texto discreto (modo, fuso horário, participantes, contagem regressiva de fechamento do dia), título `Display` e faixa de ações secundárias rolável com menu "Mais".
- **Bento (`lg+`):** Três poços lado a lado (`1.35fr` Meta de hoje com barra de progresso e carimbo de ganho, `0.85fr` Ofensiva atual com chama animada, `1.15fr` Calendário semanal), além de faixa inferior opcional para meta coletiva e presença em estudo ao vivo.

### CheckinForm & FocusTimer
Compositor rápido projetado para zero fricção no registro diário.
- **Fluxo imediato:** Seleção de frente por chips neutros, seletor de dificuldade segmentado para LeetCode, campo de título único com atalho `Ctrl+Enter` e botão primário que confirma publicação em estado esmeralda temporário (`1.8s`).
- **Extensões sob demanda:** Botão recolhível para detalhes opcionais (linguagem, livro/páginas, repositório/minutos, Markdown, link e print via upload ou `Ctrl+V`), timer inline de foco (`25 min` / `50 min`) que publica presença ao vivo e preenche a duração ao concluir, aviso de fila offline e exibição das conquistas WebP desbloqueadas.

### Diário Bento & Mapa de Constância
Painel de memória acumulativa que unifica métricas pessoais, filtros e mapa de calor de 16 semanas.
- **Esquerda:** Cartão resumo com total de registros, pontos válidos em escala `score` e barras proporcionais por categoria, seguido do painel de busca e filtros por frente, desafio, origem e período.
- **Direita:** Mapa de constância (`ConsistencyHeatmap`) com células navegáveis por teclado (setas direcionais) em quatro degraus de intensidade de `accent-orange` e borda de seleção em `ink-primary`.

## Do's and Don'ts

### Do:
- **Do** mantenha contraste mínimo WCAG 2.1 AA (`>= 4.5:1` em texto normal, `>= 3.0:1` em texto grande, ícones informativos e bordas de controle) tanto em `:root` quanto em `[data-theme="dark"]`.
- **Do** use `.well` (`border-lane-soft` sem sombra) ou divisórias horizontais de `1px` para organizar sub-blocos dentro de `.card`.
- **Do** reserve `grape` exclusivamente para *Rest Day*, laranja sólido para a ação primária de cada tela e chips neutros com ícone + rótulo em PT-BR para todas as categorias.
- **Do** preserve feedback funcional de carregamento (`.animate-spin`, barras de progresso) ao remover animações de deslocamento em `prefers-reduced-motion: reduce`.
- **Do** garanta áreas de toque confortáveis (`>= 44px` de altura nas ações principais móveis e `>= 24×24px` em controles secundários) e preserve `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` no shell.

### Don't:
- **Don't** aninhe `.card` com borda e sombra dentro de outro `.card`, nem crie um 3º nível de borda interna.
- **Don't** use gradientes decorativos, halos com `blur-*`, listras de fundo ou sombras coloridas em cards, navegação, Hero ou botões.
- **Don't** aplique `.font-score` condensada em metadados ou chips pequenos (`11px–12px`) nem dependa apenas de `title` (hover) para exibir informações essenciais.
- **Don't** deixe elementos interativos abaixo de `24×24px` (ou `44px` de altura nas ações principais móveis) nem oculte pistas visuais de rolagem horizontal em `.no-scrollbar`.
- **Don't** exiba métricas de retenção, depoimentos ou números de uso fabricados em telas vazias ou de apresentação, respeitando a ausência declarada em `PRODUCT.md`.
