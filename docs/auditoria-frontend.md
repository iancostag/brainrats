# Auditoria Técnica de UI/Frontend — BrainRats

**Data:** 2026-12-05  
**Referências:** [DESIGN.md](../DESIGN.md), [PRODUCT.md](../PRODUCT.md) e [globals.css](../frontend/src/app/globals.css)

> **Nota operacional:** O binário do launcher `impeccable` (`detect` / `audit-storage`) não estava instalado neste ambiente; esta auditoria foi executada por análise estática do código-fonte, cálculo programático de contraste WCAG 2.1 e inspeção dos artefatos de build de produção.

---

## Audit Health Score

| # | Dimensão | Nota | Achado Principal |
|---|---|---|---|
| 1 | Accessibility | 3/4 | Contraste de bordas em controles (`.field`, `.btn-secondary`) abaixo de `3.0:1` em repouso e alvos `< 24px`/`44px` em `ConsistencyHeatmap` e filtros móveis |
| 2 | Performance | 4/4 | Bundle dividido (`SmartMarkdownContent`, `next/dynamic`), `/logo-icon.jpg` em `3.7 KB` e zero refetches em reações; restam `mascot.png` (`122 KB`) e waterfall de `fetchMyBadges` |
| 3 | Theming | 3/4 | Hexes fixos no pódio (`scoreboard.tsx`), `tap-highlight` legado (`rgba(217, 78, 40, 0.14)`) e ausência de preferência manual de tema em `offline.html` |
| 4 | Responsive Design | 3/4 | `.diary-summary-card` força 3 colunas dentro da coluna de `~432px` em `lg` (`1024px`) e controles de filtro/seletor ficam em `36px` no celular |
| 5 | Implementation Integrity | 4/4 | Sistema coeso (*Placar de Acompanhamento & Treino*), sem cards aninhados ou menus recortados; `ChallengeWrappedModal` usa sufixo `*Modal` sendo painel inline |
| **Total** | | **17/20** | **Good (address weak dimensions)** |

---

## Implementation Integrity Verdict

**PASS.** A implementação expressa fielmente a identidade *Placar de Acompanhamento & Treino* definida em [DESIGN.md](../DESIGN.md) e as restrições do [PRODUCT.md](../PRODUCT.md): cinco categorias neutras diferenciadas por ícone e rótulo em PT-BR ([categories.ts](../frontend/src/lib/categories.ts)), `grape` restrito a *Rest Days*, `.font-score` tabular aplicado apenas a placares e metas, contraste de texto WCAG AA validado em claro e escuro, zero prova social fabricada e overlays `ActionMenu` livres de recorte por `overflow-hidden`.

---

## Executive Summary

- **Audit Health Score:** **17/20** (*Good*)
- **Total de achados:** **10** (**0 P0**, **2 P1**, **5 P2**, **3 P3**)
- **Principais prioridades:**
  1. Elevar o contraste de bordas em repouso de campos e botões secundários para atingir `>= 3.0:1` (WCAG 1.4.11) em `:root` e `[data-theme="dark"]`.
  2. Ajustar alvos de toque abaixo de `24×24px` (botão `"Limpar"` e células de `20×20px` no `ConsistencyHeatmap`) e controles de `36px` no mobile (`CategoryFilter`, `ChallengeSwitcher`).
  3. Trocar o breakpoint de viewport de `.diary-summary-card` para container query ou `xl`, evitando compressão em `1024px`.
- **Próximos passos recomendados:** aplicar `$impeccable harden`, `$impeccable adapt`, `$impeccable optimize` e encerrar com `$impeccable polish`.

---

## Detailed Findings by Severity

### [P1] Contraste de bordas de inputs e botões secundários abaixo de 3.0:1 em repouso
- **Location:** [globals.css](../frontend/src/app/globals.css#L73-L75), [globals.css](../frontend/src/app/globals.css#L109-L111), [globals.css](../frontend/src/app/globals.css#L218-L250)
- **Category:** Accessibility
- **Impact:** Campos `.field` (sobre `bg-well` dentro de `bg-card`) e botões `.btn-secondary` usam `--border-lane`: no claro (`#dfcfbf` sobre `#ffffff`) o contraste é **`1.52:1`** e no escuro (`#2a3547` sobre `#172030`) é **`1.32:1`**. Mesmo `--border-lane-strong` atinge apenas **`2.45:1`** (claro) e **`2.76:1`** (escuro). Usuários com baixa visão ou em telas com baixo brilho têm dificuldade para identificar os limites dos campos antes do foco.
- **WCAG/Standard:** WCAG 2.1 SC 1.4.11 (*Non-text Contrast*, mínimo `3.0:1` para limites visuais de controles de interface).
- **Recommendation:** Criar um token dedicado para bordas de controles interativos (ex.: `--border-control`, `>= 3.0:1` contra `--surface-card` e `--surface-well`, como `#947f6b` no claro e `#5d7291` no escuro) aplicado em `.field`, `.btn-secondary`, selects e checkboxes, mantendo `--border-lane-soft` para divisórias decorativas.
- **Suggested command:** `$impeccable harden`

### [P1] Alvos de toque abaixo do mínimo de 24×24px (WCAG 2.5.8) e 44px no mobile
- **Location:** [consistency-heatmap.tsx](../frontend/src/components/consistency-heatmap.tsx#L162), [consistency-heatmap.tsx](../frontend/src/components/consistency-heatmap.tsx#L225), [lane-badge.tsx](../frontend/src/components/lane-badge.tsx#L75), [challenge-switcher.tsx](../frontend/src/components/challenge-switcher.tsx#L32)
- **Category:** Accessibility / Responsive
- **Impact:**
  - O botão `"Limpar"` em [consistency-heatmap.tsx](../frontend/src/components/consistency-heatmap.tsx#L225) tem apenas `py-0.5 px-1.5` (~`22px` de altura), ficando abaixo do piso de `24×24px` (WCAG 2.5.8) e `44px` no mobile.
  - As células interativas do mapa de constância (`h-5 w-5` = `20×20px` com `gap-1` de `4px`) ficam abaixo de `24×24px` e elevam o risco de toques acidentais em telas sensíveis ao toque.
  - Os botões de filtro de `CategoryFilter` (`min-h-9`) e o seletor `ChallengeSwitcher` (`min-h-9`) permanecem em `36px` mesmo em viewports `< 640px`.
- **WCAG/Standard:** WCAG 2.2 SC 2.5.8 (*Target Size Minimum*, `24×24 CSS px`) e diretriz `>= 44px` do [DESIGN.md](../DESIGN.md).
- **Recommendation:** Elevar `"Limpar"`, `CategoryFilter` e `ChallengeSwitcher` para `min-h-11 sm:min-h-9`; no `ConsistencyHeatmap` interativo, usar células de `h-6 w-6` (`24×24px`) ou envolver o botão em área clicável de `24×24px`.
- **Suggested command:** `$impeccable adapt`

### [P2] `.diary-summary-card` comprimido em 3 colunas no breakpoint `lg` (`1024px`)
- **Location:** [globals.css](../frontend/src/app/globals.css#L369-L390)
- **Category:** Responsive
- **Impact:** Em `1024px`, `.diary-bento` divide a largura útil (`872px` após sidebar de `88px` e padding de `64px`) deixando `~432px` para a coluna esquerda. Como `.diary-summary-card` usa `@media (min-width: 640px)` (baseado no viewport), ele força 3 colunas lado a lado (`Registros`, `Pts válidos`, `Por categoria`) dentro de um container de apenas `432px`, espremendo as barras de distribuição por categoria.
- **WCAG/Standard:** Layout responsivo consistente com largura de container.
- **Recommendation:** Aplicar `container-type: inline-size` em `.diary-bento-main` e trocar a regra de 3 colunas de `.diary-summary-card` para `@container (min-width: 520px)` (ou `@media (min-width: 1280px)`), permitindo que `"Por categoria"` ocupe a linha inferior em `1024px`.
- **Suggested command:** `$impeccable adapt`

### [P2] Cores de pódio e `-webkit-tap-highlight-color` fora da camada de tokens
- **Location:** [scoreboard.tsx](../frontend/src/components/scoreboard.tsx#L21-L22), [scoreboard.tsx](../frontend/src/components/scoreboard.tsx#L377-L378), [globals.css](../frontend/src/app/globals.css#L399)
- **Category:** Theming
- **Impact:** Prata (`#cbd5e1`) e bronze (`#b45309`) estão duplicados como hexes literais em `MEDAL_STYLES` e `Podium` (além de `#b45309` colidir visualmente com `--gold-text` no tema claro), e [globals.css](../frontend/src/app/globals.css#L399) ainda usa `rgba(217, 78, 40, 0.14)` de uma paleta terracota antiga no destaque de toque mobile.
- **Recommendation:** Promover `--color-silver` e `--color-bronze` para `@theme` em `globals.css` e atualizar `-webkit-tap-highlight-color` para `rgb(244 81 30 / 0.14)`.
- **Suggested command:** `$impeccable polish`

### [P2] `offline.html` sem indicador `:focus-visible` e sem leitura do tema salvo
- **Location:** [offline.html](../frontend/public/offline.html#L17-L25), [offline.html](../frontend/public/offline.html#L86-L101)
- **Category:** Accessibility / Theming
- **Impact:** Quando o usuário abre o PWA offline após escolher manualmente o tema claro ou escuro nas Configurações (`localStorage.getItem("brainrats_theme")`), a página `offline.html` ignora a preferência salva e o botão `"Tentar novamente"` depende do outline padrão do navegador em vez do anel `#f4511e`.
- **WCAG/Standard:** WCAG 2.1 SC 2.4.7 (*Focus Visible*).
- **Recommendation:** Adicionar `button:focus-visible { outline: 2px solid #f4511e; outline-offset: 2px; }` e espelhar a leitura leve de `brainrats_theme` no `<head>` de `offline.html`.
- **Suggested command:** `$impeccable harden`

### [P2] Waterfall sequencial para carregar conquistas (`fetchMyBadges`)
- **Location:** [dashboard.tsx](../frontend/src/components/dashboard.tsx#L892-L896), [milestones.tsx](../frontend/src/components/milestones.tsx#L19-L32)
- **Category:** Performance
- **Impact:** `Milestones` só é montado depois que `detail` chega (ou seja, após `fetchMe` → `fetchChallenges` → `fetchChallengeDetail`), criando uma cascata de 4 requisições sequenciais antes de iniciar `fetchMyBadges()`.
- **Recommendation:** Disparar `fetchMyBadges()` em paralelo ao carregamento inicial no `Dashboard`, eliminando a espera pelo `detail` do desafio.
- **Suggested command:** `$impeccable optimize`

### [P2] Assets PNG ainda não convertidos/otimizados (`mascot.png` 122 KB e `icon-512.png` 139 KB)
- **Location:** [mascot.png](../frontend/public/mascot.png) (`124.447 bytes`, `480×316`), [icon-512.png](../frontend/public/icon-512.png) (`141.434 bytes`, `512×512`)
- **Category:** Performance
- **Impact:** Em conexões móveis ou desktop lento na tela de login (`lg+`), `mascot.png` consome `122 KB` como PNG 32-bit; `icon-512.png` adiciona `139 KB` no cache do manifesto/instalação PWA.
- **Recommendation:** Servir versão WebP para `DesktopMascot` (preservando fallback caso necessário) ou re-otimizar ambos os PNGs sem perda visível via `pngquant`/`zopflipng`.
- **Suggested command:** `$impeccable optimize`

### [P3] `ChallengeWrappedModal` nomeado como modal sendo seção inline sem `Escape`
- **Location:** [challenge-wrapped-modal.tsx](../frontend/src/components/challenge-wrapped-modal.tsx#L63-L213), [dashboard.tsx](../frontend/src/components/dashboard.tsx#L752-L757)
- **Category:** Implementation Integrity / Accessibility
- **Impact:** Apesar do nome `ChallengeWrappedModal`, o componente renderiza uma `<section className="card">` inline no topo do `Dashboard` (sem `ModalDialog`, nem fechamento via `Escape`), gerando discrepância semântica no código e expectativa inconsistente ao abrir `"Retrospectiva do desafio"` pelo menu `"Mais"`.
- **Recommendation:** Envolver o conteúdo em `ModalDialog` (como `ModerationPanel` e `ChallengeManageModal`) ou renomear o componente para `ChallengeWrappedPanel` se o comportamento inline for intencional.
- **Suggested command:** `$impeccable polish`

### [P3] Cores `slate-*` literais na casca escura e `decoration-red-700/60` sem override dark
- **Location:** [app-shell.tsx](../frontend/src/components/app-shell.tsx#L151), [login-view.tsx](../frontend/src/components/login-view.tsx#L146), [week-calendar.tsx](../frontend/src/components/week-calendar.tsx#L33-L34), [checkin-card.tsx](../frontend/src/components/checkin-card.tsx#L344)
- **Category:** Theming
- **Impact:** Embora o contraste sobre `bg-shell` passe com folga (`slate-300` = `11.95:1`, `slate-400` = `6.92:1`), usar utilitários genéricos `slate-*` espalha a definição da tinta da casca escura por vários arquivos. Em `checkin-card.tsx:344`, `decoration-red-700/60` não possui override em `[data-theme="dark"]` (ao contrário de `red-600` e `red-800`).
- **Recommendation:** Centralizar tokens `--color-shell-ink` / `--color-shell-muted` em `@theme` e trocar `decoration-red-700/60` por `decoration-red-600/70`.
- **Suggested command:** `$impeccable polish`

### [P3] Lista do Diário sem `content-visibility: auto`
- **Location:** [diary-tab.tsx](../frontend/src/components/diary-tab.tsx#L679-L695)
- **Category:** Performance
- **Impact:** Quando o usuário carrega várias páginas do diário pesquisável, todos os `<li>` fora da viewport continuam participando de layout/paint em atualizações de filtro ou edição inline. Como `DiaryTab` não possui `ActionMenu` sobreposto dentro dos itens, `content-visibility: auto` é seguro aqui.
- **Recommendation:** Aplicar `content-visibility: auto; contain-intrinsic-size: auto 140px;` nos itens da lista do Diário após a primeira dobra.
- **Suggested command:** `$impeccable optimize`

---

## Patterns & Systemic Issues

1. **Alvos secundários em `36px` (`min-h-9`) no mobile:** enquanto os botões principais e formulários respeitam `>= 44px` no celular (`min-h-11 sm:min-h-9`), controles auxiliares fora de `.btn-sm` (`CategoryFilter`, `ChallengeSwitcher`, `"Limpar"` do heatmap) ainda usam alturas fixas menores que `44px` em viewports estreitos.
2. **Bordas neutras suaves compartilhadas entre containers e controles:** `--border-lane` foi calibrada para separar superfícies suavemente (`1.32:1`–`1.52:1`), mas também é reutilizada como borda de repouso em inputs e botões secundários, onde WCAG 1.4.11 exige `>= 3.0:1`.

---

## Positive Findings

- **Contraste textual WCAG 2.1 AA sólido em ambos os temas:** todos os tokens de texto medidos superam `4.5:1` (`4.71:1` no botão primário `#ffffff` sobre `#d23f10`, `4.81:1`–`5.18:1` em `accent-text` claro, `7.06:1`–`16.15:1` no tema escuro e `5.10:1`–`11.95:1` sobre `shell-navy`).
- **Acessibilidade estrutural madura:** `ModalDialog` implementa `aria-modal`, focus trap e restauração de foco; `ActionMenu` suporta setas e `Escape`; `ConsistencyHeatmap` oferece navegação por grade 2D (`role="grid"`, setas direcionais e `aria-live`); `prefers-reduced-motion: reduce` remove deslocamentos mantendo `.animate-spin` funcional.
- **Arquitetura de performance bem particionada:** code splitting em rota (`page.tsx`), abas/modais (`dashboard.tsx`) e parser Markdown sob demanda (`SmartMarkdownContent`), `logo-icon.jpg` otimizado para `3.7 KB`, badges em `.webp` (`9.5–13 KB`) e reações sem refetch redundante de placar.
- **Higiene PWA e Safe Areas:** `sw.js` não intercepta `/api/` nem origens externas e `AppShell` / `PwaControls` respeitam `env(safe-area-inset-top)` e `env(safe-area-inset-bottom)`.

---

## Recommended Actions

1. **[P1] `$impeccable harden`**: adicionar token `--border-control` (`>= 3.0:1`) para `.field`, `.btn-secondary` e selects em claro/escuro, e adicionar `:focus-visible` + leitura de `brainrats_theme` em `offline.html`.
2. **[P1] `$impeccable adapt`**: corrigir alvos móveis `< 44px` (`CategoryFilter`, `ChallengeSwitcher`, botão `"Limpar"` e células do `ConsistencyHeatmap` para `>= 24×24px`) e ajustar `.diary-summary-card` para `@container` / `xl` evitando compressão em `1024px`.
3. **[P2] `$impeccable optimize`**: paralelizar `fetchMyBadges()` no `Dashboard`, otimizar `mascot.png`/`icon-512.png` e aplicar `content-visibility: auto` nos itens do Diário.
4. **[P2/P3] `$impeccable polish`**: tokenizar medalhas prata/bronze e tinta da casca escura em `globals.css`, corrigir `tap-highlight` e `decoration-red-600/70`, e alinhar `ChallengeWrappedModal` (como `ModalDialog` ou painel renomeado).
