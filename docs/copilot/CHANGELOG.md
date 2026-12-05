# Changelog do trabalho Copilot

## Fase 0 — descoberta

- **O que mudou:** adicionados o prompt mestre persistente, as instruções permanentes do repositório, o inventário estático de rotas/dados/UI/jornadas e o registo de achados.
- **Porquê:** estabelecer fontes de verdade e evidências antes de alterar fluxos de negócio, segurança ou UI.
- **Ficheiros:** `.github/copilot-instructions.md`, `docs/copilot/PROMPT_MESTRE.md`, `docs/copilot/00-INVENTARIO.md`, `docs/copilot/ACHADOS.md`.
- **Como verificar:** confirmar as rotas contra `src/app`, as RPCs/policies contra `supabase/migrations` e as referências indicadas no inventário. Nenhuma chamada ao Supabase remoto foi feita.
- **Validação:** `git diff --check`; não se aplicam testes de código a esta fase documental. A validação do esquema/RLS core permanece pendente.
