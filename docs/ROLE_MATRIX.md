# AgriLink — matriz de papéis e navegação

## Fonte do papel

O papel já existe no produto. `RoleContext` procura um valor reconhecido nas linhas do utilizador em `users` e `profiles`, por `id` ou `user_id`, testando os campos `user_type`, `role`, `user_role`, `type` e `account_type`. Se não encontrar um papel válido na linha, usa os metadados existentes de autenticação (`user_metadata`). O valor é normalizado por `normalizeRole`.

Papéis normalizados existentes: `comprador`, `agricultor`, `agente` e `motorista`. A forma `agente` e o alias inglês `agent` já são reconhecidos; não foi criada uma nova fonte de papel. O nome de apresentação pode ser «Produtor», mas o valor persistido atual é `agricultor`.

`dashboard` e `agrilink-ads` são áreas administrativas protegidas por `isAgrilinkAdmin`/`AdminOnly`, uma capacidade separada do papel normal. Esta proteção e a autorização do servidor não devem ser removidas nem substituídas pela matriz de navegação.

## Abas implementadas a partir das rotas atuais

O grupo Expo Router `(tabs)` contém as rotas principais e mantém os mesmos caminhos públicos. `src/config/roleAccess.ts` seleciona até quatro abas e uma ação central por papel; destinos fora da seleção ficam ocultos da barra sem substituir as guardas de acesso existentes.

| Utilizador | Abas (rota existente) | Ação central | Ajuste/assunção a validar |
|---|---|---|---|
| Comprador | Mercado (`/home`), Mapa (`/mapa`), Compras (`/historicopagamentos`), Perfil (`/profile`) | Nova ficha (`/fichas-recebimento`) | O histórico atual cobre compras/pagamentos; não há ecrã de compras separado. |
| Produtor (`agricultor`) | Início (`/home`), Mercado (`/search`), Histórico/Vendas (`/historicopagamentos`), Perfil (`/profile`) | Publicar produto (`/publicar-produto`) | Não existe um ecrã dedicado a vendas; o histórico atual é a aproximação disponível. A página inicial atual é o mercado, não um painel de produção. |
| Motorista | Cargas (`/entregas`), Entregas (`/rastreamentos`), Ganhos/Histórico (`/historicopagamentos`), Perfil (`/profile`) | Cargas (`/entregas`) | Não existe rota separada para «aceitar carga/propor frete»; a ação abre a lista atual de cargas. |
| Agente | Pontos (`/green-points`), Início (`/home`), Mapa (`/mapa`), Perfil (`/profile`) | Registar produto (`/publicar-produto`) | Não existe diretório de produtores nem painel de agente. `/dashboard` é exclusivamente administrativo e não deve ser aberto a agentes sem decisão explícita do produto. |
| Visitante | Mercado (`/home`), Mapa (`/mapa`) | Criar conta | Pesquisa e detalhe de produto continuam acessíveis por rotas existentes; ações autenticadas devem convidar a iniciar sessão. |

## Destinos fora da barra

- Comuns a utilizadores autenticados: Mensagens (`/messages`, `/conversations`), Notificações (`/notifications`), Segurança (`/seguranca`) e os documentos legais.
- Fluxos/detalhes: produto (`/product/[id]`), perfil público (`/profile/[id]`), publicação, ficha de recebimento, pagamento, mapa/seleção de localização e detalhe de rastreamento.
- A barra deve desaparecer nos fluxos e detalhes. Os caminhos públicos atuais devem continuar válidos, mesmo quando forem encaminhados pelo grupo de abas.
- Visitante: apenas Mercado e Mapa; detalhe de produto permanece parte da navegação do mercado.
- O cabeçalho das abas mostra atalhos de Mensagens e Notificações; os contadores usam `conversations.unread_count` e notificações com `read = false`.

## Acesso existente que deve ser preservado

| Ecrã | Regra identificada no código |
|---|---|
| `/publicar-produto` | `RoleGuard`: `agricultor` e `agente`. |
| `/fichas-recebimento` | `RoleGuard`: `comprador`. |
| `/entregas` | `RoleGuard`: `motorista`. |
| `/rastreamentos` e `/rastreamento/[id]` | `FreightAccessGuard`: motorista, comprador, agricultor ou administrador. |
| `/dashboard` e `/agrilink-ads` | `AdminOnly`; não confundir agente com administrador. |

A matriz da interface só serve para navegação/experiência e não é autorização de dados. RLS e RPC permanecem inalterados.

## Decisões em falta

1. Criar ou não ecrãs reais de «Vendas», «Produtores» e «Ganhos»; as rotas atuais não cobrem integralmente estes destinos.
2. Confirmar se `green-points` é realmente uma aba adequada ao agente.
3. Decidir se o motorista deve ter uma ação central diferente de abrir `/entregas`.
4. Confirmar se o perfil de produtor deve ser apresentado como «Produtor» sem alterar o valor persistido `agricultor`.
