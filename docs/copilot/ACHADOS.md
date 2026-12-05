# AgriLink — achados técnicos

Achados da descoberta estática. “Potencial” ou “por confirmar” não significa vulnerabilidade ou falha reproduzida; consultar o inventário para contexto e referências.

| Gravidade | Achado | Evidência / limite | Estado |
|---|---|---|---|
| Potencial alto | Mensagens são consultadas/actualizadas por ID sem validação local de participante. A protecção depende de RLS. | `src/app/messages.tsx`; migrations locais não incluem as policies-base de `conversations`/`messages`. | Requer validação das policies em ambiente de pré-visualização; não confirmado como vulnerabilidade. |
| Média | O perfil usa `peer_user_id` ao procurar/criar conversas; o envio espera `participant_id`. | `src/screens/profile.tsx:790–805`; `src/app/messages.tsx:42, 299–315`. | Confirmar com esquema e dados de teste. |
| Média | O fluxo visível de pedido permite aceitar/rejeitar, sem contraproposta; o motorista aceita a carga directamente, sem proposta de frete visível. | `src/screens/profile.tsx:766–778`; `src/screens/entregas.tsx:471–491`. | Lacuna da jornada actual; não altera lógica financeira nesta fase. |
| Média | Não foi identificada uma negociação partilhada com eventos que ligue produto, frete, pagamentos, entrega e agente. | Migrations e telas locais consultadas. | Descoberta estática; confirmar esquema completo antes de propor novas entidades. |
| Média | `/profile/[id]` é perfil público, mas não consta das rotas permitidas ao visitante no filtro global. | `src/app/_layout.tsx:30–47`. | Confirmar UX pretendida. |
| Média | A aba Pontos Verdes é atribuída ao agente, enquanto as policies locais restringem gestão de pontos a administradores. | `src/config/roleAccess.ts:62–70`; `20261008182000_green_points.sql:72–90`. | Verificar o modo de leitura pretendido para agente. |
| Baixa/média | Os tokens de tema divergem dos valores no tema legado e em paletas locais. | `src/theme/tokens.json`; `src/constants/theme.ts`; `src/components/PaymentSheet.tsx`. | Candidato à Fase 1. |
| Baixa/média | `Toolbar.tsx` e `BottomToolbar.tsx` não têm montagem identificada; o layout de abas monta `RoleTabBar`. | Pesquisa estática de usos. | Não remover sem nova confirmação de usos. |
| Lacuna de evidência | Policies RLS core, esquema remoto, push notifications e comportamento de produção não são verificáveis apenas com o repositório local. | Migrations presentes não incluem esquema-base de várias tabelas. | Validar em ambiente local/branch autorizado; não aceder à produção. |

Referências detalhadas e mapa de páginas: [`00-INVENTARIO.md`](./00-INVENTARIO.md).
