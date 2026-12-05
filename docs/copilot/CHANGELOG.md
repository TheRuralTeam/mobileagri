# Changelog do trabalho Copilot

## Fase 0 — descoberta

- **O que mudou:** adicionados o prompt mestre persistente, as instruções permanentes do repositório, o inventário estático de rotas/dados/UI/jornadas e o registo de achados.
- **Porquê:** estabelecer fontes de verdade e evidências antes de alterar fluxos de negócio, segurança ou UI.
- **Ficheiros:** `.github/copilot-instructions.md`, `docs/copilot/PROMPT_MESTRE.md`, `docs/copilot/00-INVENTARIO.md`, `docs/copilot/ACHADOS.md`.
- **Como verificar:** confirmar as rotas contra `src/app`, as RPCs/policies contra `supabase/migrations` e as referências indicadas no inventário. Nenhuma chamada ao Supabase remoto foi feita.
- **Validação:** `git diff --check`; não se aplicam testes de código a esta fase documental. A validação do esquema/RLS core permanece pendente.

## Fase 1 — fundação do sistema visual (em curso)

- **O que mudou:** criado `src/theme/tokens.ts` como fachada TypeScript dos tokens JSON; normalizados os nomes `sprout`, `amber` e `amberText`; removidos tokens de elevação/sombra e cores não aprovadas sem uso. As primitivas partilhadas deixaram de desenhar bordas/sombras em cartões, botões, chips, cabeçalho e barra de abas. `Button` ganhou variante de texto e estado de carregamento; `TextField` fica sem borda em repouso e usa anel primário de 2 px em foco. `DESIGN_TOKENS.md` foi alinhado às regras de sem bordas/sombras e pares de contraste.
- **Ficheiros:** tokens e tema, `Primitives`, `TextField`, `ui.tsx`, `RoleTabBar`, `ProductCard`, `Icon`, `RoleActionButton`, `roleActions`, layouts e documentação dos tokens.
- **Validação parcial:** ESLint nos ficheiros tocados passou; `git diff --check` passou. `npm run typecheck` continua a falhar por erros noutras telas da migração do SDK 58; não há erros no conjunto de ficheiros desta alteração.
- **Em falta para concluir a fase:** migração de estilos e cores em todas as telas; a busca actual ainda encontra 362 ocorrências de bordas/sombras, 574 cores hexadecimais e 531 declarações numéricas de `fontSize` com até dois dígitos em TSX (inclui valores ≥12; não é uma contagem de violações do limite mínimo). A Fase 1 não está concluída.
