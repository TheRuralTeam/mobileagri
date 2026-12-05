# AgriLink mobile — inventário técnico da Fase 0

## Âmbito e limites da evidência

Inventário estático do repositório Expo / React Native e das migrations locais. Não foram lidos `.env`, contactado Supabase remoto, executadas migrações ou testada uma sessão autenticada. As tabelas e políticas descritas abaixo são as que aparecem no código local; não se presume que o conjunto de migrations seja a definição completa da base remota.

O worktree já continha alterações de navegação, branding, papéis, telas e dependências antes desta fase. Estas alterações foram preservadas. A Fase 0 não modificou lógica da aplicação.

## Risco de segurança a validar

**Potencial alto, não confirmado:** a tela de mensagens carrega mensagens por `conversation_id` e actualiza estado de leitura por IDs, sem uma verificação local de participação. A autorização efectiva depende de RLS no servidor. As migrations locais disponíveis não contêm a definição-base das tabelas/policies `conversations` e `messages`; portanto, não é possível concluir que exista exposição indevida. Evidência: `src/app/messages.tsx` (leituras/envios em torno das linhas 132–160 e 299–315); ausência de migrations-base no diretório local.

**Não foi confirmado risco crítico de segurança.** O achado requer validação das policies no ambiente de pré-visualização antes de qualquer alteração. As migrations encontradas aplicam RLS, por exemplo, a anúncios, Pontos Verdes, conexões e entidades de rastreamento de frete.

## 1. Mapa de rotas e acesso

Há **34 páginas/rotas Expo Router**, excluindo layouts. Os oito ficheiros sob `src/app/(tabs)` são wrappers que encaminham para telas em `src/screens`; não são oito implementações duplicadas. `src/app/_layout.tsx` e `src/app/(tabs)/_layout.tsx` são layouts, não páginas. Só `/product/[id]`, `/profile/[id]` e `/rastreamento/[id]` são segmentos dinâmicos. `/messages` usa parâmetro de query `id`, não uma rota `/messages/[id]`.

“Sem guard explícito” significa que não foi encontrado `RoleGuard`, `FreightAccessGuard` nem `AdminOnly` na tela; não prova acesso autorizado aos dados. O filtro global de visitante também não substitui RLS.

| Rota | Guard/papéis evidenciados | Entrada identificada | Observação |
|---|---|---|---|
| `/` | Sem guard de papel | Entrada da app → `/onboarding` | Redirecionador. `src/app/index.tsx:4–5`. |
| `/onboarding` | Sem guard de papel; decide conforme sessão | `/` → `/home` ou `/login` | Entrada inicial. `src/app/onboarding.tsx:25, 53–54`. |
| `/login` | Sem guard de papel | Onboarding, guards e links de autenticação | Inclui acesso a registo e recuperação. `src/app/login.tsx:143, 224–225, 325`. |
| `/register` | Sem guard de papel | Login → registo/OTP | `src/app/register.tsx:328–329, 791–795`. |
| `/verify-otp` | Sem guard de papel | Registo → OTP | `src/app/register.tsx:328–329`; `src/app/verify-otp.tsx:69, 229`. |
| `/forgot-password` | Sem guard de papel | Login → recuperação | `src/app/login.tsx:325`. |
| `/reset-password` | Sem guard de papel | Entrada por recuperação/deep link não comprovada | Há retornos para login/home. `src/app/reset-password.tsx:154, 166`. |
| `/auth/callback` | Sem guard de papel | Callback; origem externa/deep link não identificada | Não classificada como órfã porque o callback pode ser externo. `src/app/auth/callback.tsx:22, 31`. |
| `/home` | Visitante permitido; motorista segue para `/entregas` | Aba de comprador, agricultor, agente e visitante | Implementação em `src/screens/home.tsx`; não há `src/app/home.tsx`. `src/screens/home.tsx:241`. |
| `/mapa` | Visitante permitido; sem guard de papel | Aba comprador, agente e visitante; links de mapa | Wrapper de `src/screens/mapa.tsx`. |
| `/historicopagamentos` | Sem `RoleGuard`; aba comprador, agricultor e motorista | Aba e retornos de compra | Conteúdo varia por papel; uma rota compartilhada. |
| `/profile` | Sem `RoleGuard`; aba dos quatro papéis autenticados | Aba, entregas e fallback do perfil público | Distinta do perfil público `/profile/[id]`. |
| `/search` | Visitante permitido; aba do agricultor; sem guard de papel próprio | Aba do agricultor e Home | Esconder uma aba não bloqueia a rota diretamente. |
| `/entregas` | `RoleGuard`: motorista | Aba/ação central do motorista; redirecionamento a partir de Home | Implementação em `src/screens/entregas.tsx:1117–1119`. |
| `/rastreamentos` | `FreightAccessGuard`: motorista, comprador, agricultor e administrador | Aba do motorista e perfil | Agente não consta na lista do guard. |
| `/green-points` | Sem `RoleGuard`; aba do agente; visitante permitido pelo filtro global | Aba do agente e atalho administrativo | A UI não equivale a permissão: SQL local restringe gestão de pontos a admins. |
| `/product/[id]` | Visitante permitido; sem `RoleGuard` | Cartões, mapa e perfil público | Detalhe dinâmico; contacto não aparece ao visitante. `src/app/product/[id].tsx:45, 49, 154`. |
| `/profile/[id]` | Sem `RoleGuard`; visitante bloqueado pelo filtro global | Pesquisa, conexões e perfis | Rota pública dinâmica com comportamento inconsistente para visitante. |
| `/rastreamento/[id]` | `FreightAccessGuard`: motorista, comprador, agricultor e admin | Cargas e lista de rastreamentos | Detalhe dinâmico, confirmações no mesmo ecrã. |
| `/fichas-recebimento` | `RoleGuard`: comprador | Ação central do comprador | Fluxo de criação não é uma aba. |
| `/publicar-produto` | `RoleGuard`: agricultor e agente | Ação central e mapa | Formulário de publicação, separado do detalhe público. |
| `/conversations` | Sem guard de papel; exige sessão dentro da página | Home e atalhos comuns | Lista/criação de conversas. `src/app/conversations.tsx:98, 229, 358`. |
| `/messages` | Sem guard de papel; exige sessão dentro da página | Conversas e perfis | Conversa por parâmetro query `id`. |
| `/notifications` | Sem guard de papel explícito; dados dependem de utilizador | Home e perfil | Fora das abas. |
| `/seguranca` | Sem guard de papel; redireciona sem sessão | Perfil | Liga a documentos legais. |
| `/dashboard` | `AdminOnly` | Perfil/Home administrativos | Não confundir agente com administrador. |
| `/agrilink-ads` | `AdminOnly` | Dashboard e perfil | Área de anúncios administrativos. |
| `/cookies` | Sem guard explícito | Segurança | Página legal partilhada. |
| `/politica-logistica` | Sem guard explícito | Segurança | Página legal partilhada. |
| `/politica-pedidos` | Sem guard explícito | Segurança | Página legal partilhada. |
| `/politica-qualidade` | Sem guard explícito | Segurança | Página legal partilhada. |
| `/privacidade` | Sem guard explícito | Login, registo e Segurança | Página legal partilhada. |
| `/termos` | Sem guard explícito | Login, registo e Segurança | Página legal partilhada. |
| `/uso-aceitavel` | Sem guard explícito | Segurança | Página legal partilhada. |

Referências centrais: `src/app/_layout.tsx:30–47, 61–79`; `src/app/(tabs)/_layout.tsx:10–52`; `src/config/roleAccess.ts:30–89`; `src/components/RoleGuard.tsx:15–49`; `src/components/FreightAccessGuard.tsx:7–30`.

**Abas por papel:** comprador — `/home`, `/mapa`, `/historicopagamentos`, `/profile`; agricultor — `/home`, `/search`, `/historicopagamentos`, `/profile`; motorista — `/entregas`, `/rastreamentos`, `/historicopagamentos`, `/profile`; agente — `/green-points`, `/home`, `/mapa`, `/profile`; visitante — `/home`, `/mapa`. Acções centrais: ficha do comprador, publicar produto para agricultor/agente, cargas para motorista, criar conta para visitante.

**Páginas possivelmente sem uso/duplicadas:** `Toolbar.tsx` e `BottomToolbar.tsx` não têm montagem identificada; o layout de abas monta `RoleTabBar`. `/messages` e `/conversations` têm sobreposição funcional, embora sejam rotas distintas. Wrappers `(tabs)` e telas `src/screens` representam reutilização intencional, não duplicação comprovada. `reset-password` e `auth/callback` podem ser entradas externas, pelo que não foram classificados como órfãos.

## 2. Matriz de papéis: estado actual e alvo do prompt

O papel é normalizado para `comprador`, `agricultor`, `agente` ou `motorista`, pesquisando campos de `users`/`profiles` e metadados. O administrador é uma capacidade separada (`AdminOnly`/`isAgrilinkAdmin`), não um papel normal. Evidência: `src/constants/roleActions.ts:4–57`; `src/context/RoleContext.tsx:50–92`.

| Papel | O que existe hoje | Alvo descrito no prompt mestre |
|---|---|---|
| Comprador | Mercado/pesquisa, ficha de recebimento, histórico/pagamento, sourcing e confirmação de recepção no rastreamento. | Compras com cronologia, propostas e conversa partilhada; fichas compatíveis com a publicação; acompanhamento de frete e recepção. |
| Produtor (`agricultor`) | Publicação/gestão de produto, resposta a pedidos e contacto com comprador; figura como fornecedor no frete. | Negociação com aceitar/contrapropor/recusar, vendas, logística e acompanhamento do ciclo até entrega/libertação. |
| Motorista | Lista de cargas, aceitação sujeita a capacidade, avanço de estado, localização e rastreamento; histórico usado como ganhos. | Cargas elegíveis em lista/mapa, propostas de frete, convite/notificação, entregas em curso e ganhos. |
| Agente | Aba Pontos Verdes, mercado/mapa e possibilidade de publicar produto; falta painel claro de produtores e acompanhamento. | Registo/acompanhamento de produtores, publicação em nome deles com consentimento, ofertas trazidas, visitas e comissões. |
| Visitante | Mercado, mapa e detalhes de produto; rotas restantes passam por filtro global/autenticação. | Explorar mercado/mapa e detalhes; ações autenticadas conduzem a login. |
| Administrador | Dashboard e anúncios protegidos por `AdminOnly`; não é equivalente a agente. | Manter controlo administrativo separado da matriz de navegação por papel. |

Os alvos acima são requisitos do prompt, não prova de funcionalidades existentes ou regras de negócio aprovadas. A matriz actual em `docs/ROLE_MATRIX.md` detalha abas, acções e decisões ainda pendentes.

## 3. Mapa de dados e operações observadas

### Entidades e fluxos no cliente

| Ecrã/área | Entidades/RPCs observadas e operação |
|---|---|
| Publicar produto / pesquisa / Home | `products`, `product_likes`, `product_comments`, `users`; publicação e catálogo em `src/app/publicar-produto.tsx`, `src/screens/search.tsx:296`, `src/screens/home.tsx`. |
| Fichas de recebimento | Insere em `fichas_recebimento`; chama Edge Function `verify-product-ficha` para cada ID. `src/app/fichas-recebimento.tsx:235–264`. |
| Perfil / pedidos | Lê `fichas_recebimento`, `pre_orders`, `sourcing_requests`; aceita/rejeita pré-pedidos; cria sourcing e chama `create_admin_notifications`. `src/screens/profile.tsx:415, 444, 475, 766, 776, 818–827`. |
| Mensagens | `conversations` e `messages`; lista/cria conversas, lê/envia mensagens e marca como lidas. `src/app/conversations.tsx:78–82, 195–218`; `src/app/messages.tsx:132–160, 299–315`. |
| Notificações | `notifications`; lê por utilizador, recebe inserts realtime, marca uma/todas como lidas e elimina por ID. `src/app/notifications.tsx:513–520, 610–620, 666–766`. |
| Cabeçalho/Home | Consulta notificações e conversas para contadores, além de produtos, ligações e likes; abre `/notifications` e `/conversations`. `src/screens/home.tsx:335, 353, 392, 406, 455, 698, 713`. |
| Pagamentos | `payment_providers`, `payment_intents`; `create-order-payment`, consulta de intent e `watchPayment` em `src/lib/payments.ts:47, 62, 84, 89`; usado por `PaymentSheet`. |
| Histórico | Comprador: `orders`/`pre_orders`; agricultor/agente: produtos, pedidos e `commissions`; motorista: `freight_loads`/`delivery_tracking`; todas as áreas podem consultar `wallets`, `transactions` e `payment_intents`. `src/screens/historicopagamentos.tsx:177–228`. |
| Frete/rastreamento | `freight_loads`, `freight_tracking_locations`, `freight_load_events`, `freight_settlements`; RPCs `accept_freight_load`, `advance_freight_load`, `update_freight_tracking_location`, `confirm_freight_handover`, `confirm_freight_receipt`. Lista em `src/screens/entregas.tsx:222–255, 471–491`; detalhe `src/app/rastreamento/[id].tsx:91–94`. |
| Pontos Verdes | `green_points`, `green_point_products`, `green_point_orders`, `green_point_order_items`; RPCs `create_green_point_order`, `update_green_point_order_status`. `src/screens/green-points.tsx:166–203, 373, 453–479`. |
| Administração | `users`, `products`, encomendas, pagamentos, fretes, notificações e pedidos de Pontos Verdes; `src/app/dashboard.tsx:192–246`. |
| Outras entidades identificadas | `profiles`, `user_connections`, `agrilink_ads`, `agrilink_ad_ratings`; `validate_agent_code`, `get_agent_referral_stats`, `create_admin_notifications`. |

### Migrations e segurança de dados

Migrations locais encontradas: anúncios e funções admin; Pontos Verdes; imagens de produto/perfil; conexões de utilizadores; frete, rastreamento e settlement; processamento/unidades de produto; localização de Pontos Verdes. Exemplos: `20261008182000_green_points.sql:72–90, 117–191`; `20261012143600_user_connections.sql:1–26`; `20261012150000_freight_tracking_settlement.sql:113–125, 244–294, 406–581`.

As RPCs de frete validam o actor/participante nas transições observadas; as migrations locais concedem execução a autenticados. **Não foi encontrado no conjunto local consultado o esquema-base/policies de várias tabelas core**, incluindo `products`, `pre_orders`, `conversations`, `messages`, `payment_intents` e `fichas_recebimento`. As policies dessas tabelas, constraints e estado real remoto ficam por confirmar. A UI/RoleGuard não substitui autorização RLS/RPC.

## 4. Componentes e consistência UI/UX

**Partilhados encontrados:** `RoleTabBar`, `Icon`, `ProcessingScreen`, `GuestModeCard`, `components/ui/Primitives`, `Text`, `TextField`, `ProductCard`, `PaymentSheet`, `MapPicker`/`MapViewer`, `LegalScreen`, `AgrilinkAdCard`, `UserConnections`/`UserConnectionsSummary`. Exemplos: Home e pesquisa reutilizam `ProductCard`/`PaymentSheet`; mapa e frete partilham componentes de mapa; páginas legais usam `LegalScreen`. `RoleTabBar` é montada em `src/app/(tabs)/_layout.tsx:37`.

**Estilos locais/inconsistências verificadas:**

- `src/theme/tokens.json` usa primary `#08803C` e canvas `#FAF8F3`, mas `src/constants/theme.ts:2, 10–13` mantém `#218B4A` e `#F3F6F2`.
- `PaymentSheet.tsx:39–52` define outra paleta local; várias telas também têm `StyleSheet` e valores próprios.
- A raiz carrega Plus Jakarta Sans (`src/app/_layout.tsx:6–9, 86–93`), mas estilos tipográficos locais continuam nas telas.
- O wrapper `Icon` usa `lucide-react-native` (`src/components/Icon.tsx:79`); há também import directo de Lucide em notificações. A evidência consultada não confirmou uso actual de Ionicons/MaterialCommunityIcons; não se afirma mistura sem prova.
- `docs/DESIGN_TOKENS.md` documenta tokens e pares de contraste, mas também regista borda e elevações/sombras que divergem das regras permanentes fornecidas nesta tarefa. O token `dangerSurface` é identificado nessa documentação como provisório.
- Não foi feita validação visual em dispositivo/browser. Não se afirma que todas as telas falhem ou passem contraste, acessibilidade, movimento reduzido ou os quatro estados.

## 5. Jornadas actuais e pontos em que o ciclo se interrompe

**Comprador:** explorar Home/pesquisa → abrir produto → iniciar pedido/ficha ou pagamento → consultar histórico → abrir conversa/rastreamento e confirmar recepção. A ficha e publicação ainda não têm catálogo único demonstrado; não foi observado um processo comum de negociação com contrapropostas.

**Produtor:** publicar produto → receber pedido no perfil → aceitar/rejeitar → contactar comprador → participar no acompanhamento do frete. No fluxo observado, o pedido tem acção directa de aceitar/rejeitar; não há proposta de preço visível no percurso consultado.

**Motorista:** abrir Cargas → ver cargas abertas/próprias → validar capacidade → aceitar carga → avançar estado/partilhar localização → concluir etapas no detalhe de rastreamento. A tela suporta aceitação directa e capacidade; não foi observada ronda de propostas de frete ou notificação de convite integrada à pré-compra.

**Agente:** abrir Pontos Verdes/mercado/mapa → pode publicar produto. Não foi encontrada jornada explícita de registo e consentimento de produtores, acompanhamento das ofertas trazidas e visitas. A tela Pontos Verdes é atribuída ao agente, enquanto as policies SQL locais limitam gestão a administradores.

**Mensagens/notificações:** abrir lista de conversas → abrir conversa por ID → ler/enviar mensagens; notificações são lista accionável/Realtime em nível de inserts, mas não foi demonstrado deep link por evento de negociação. No cliente, `profile.tsx` cria/procura conversa por `peer_user_id`, enquanto `messages.tsx` espera `participant_id`; conversas criadas por esse caminho podem não enviar mensagens (efeito depende do esquema remoto).

**Quebras funcionais observadas/limites:** pedido de produto não expõe contraproposta; motorista não tem proposta de preço visível; não há sala única de negociação evidenciada que ligue produto, frete, pagamento, entrega e agente; ficha/publicação não partilham catálogo identificado. Isso descreve as telas inspecionadas e não exclui lógica fora do repositório.

## 6. Achados priorizados

| Gravidade | Tipo | Achado/evidência | Confiança/limite |
|---|---|---|---|
| Potencial alto | Hipótese de segurança | Consulta/actualização de mensagens por ID sem checagem local de participante. | RLS pode impedir acesso indevido; policies base não estão no conjunto local. Não confirmado como vulnerabilidade. |
| Média | Facto no cliente | Fluxos de conversa usam nomes de campos diferentes: `peer_user_id` em perfil e `participant_id` no envio. | Possível falha de envio; confirmar com esquema/dados de pré-visualização. |
| Média | Facto da jornada inspeccionada | Pedido de produto aceita/rejeita sem contraproposta visível; motorista aceita frete sem proposta de preço visível. | Evidência das telas; não exclui serviço externo. |
| Média | Lacuna funcional | Não foi identificada negociação partilhada e rastreável entre comprador, produtor, motorista e agente. | Não há entidade RPC/evento correspondente nas migrations/telas consultadas; confirmar base completa. |
| Média | Facto de acesso/UI | `/profile/[id]` é perfil público, mas o filtro de visitante do layout raiz não o permite. | Comportamento local estático; avaliar destino pretendido do visitante. |
| Média | Facto de papéis | Agente vê a aba Pontos Verdes, mas as policies locais restringem gestão de pontos a admin. | Pode ser acesso de consulta; validar o que a UI permite na sessão de agente. |
| Baixa/média | Facto visual | Tokens e `constants/theme.ts` divergem em verde/fundo; `PaymentSheet` tem paleta local. | Confirmado em código, impacto visual deve ser validado por tela. |
| Baixa/média | Candidato sem uso | `Toolbar.tsx` e `BottomToolbar.tsx` não têm montagem identificada; a barra activa é `RoleTabBar`. | Pesquisa estática limitada; não remover sem confirmar usages. |
| Lacuna | Não determinável | RLS das tabelas core, notificações push e comportamento real do Supabase. | Exige ambiente local/branch de pré-visualização e dados de teste. |

**Conclusão da Fase 0:** existe base de dados e UI suficiente para produtos, mensagens, notificações, pagamentos, frete e tracking, mas o ciclo de negociação completo não está evidenciado como fluxo único. A revisão do esquema/RLS core e a validação do envio de mensagens são pré-requisitos para mexer nesses fluxos com segurança.
