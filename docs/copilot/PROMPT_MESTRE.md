# Prompt mestre: transformar a app mobile AgriLink (Copilot em modo agente)

> Cola isto no Copilot (modo agente) dentro do repositório da app mobile, ou guarda em `docs/copilot/PROMPT_MESTRE.md` e escreve: "Executa o prompt mestre, fase a fase". As regras permanentes estão em `.github/copilot-instructions.md`. Lê-as primeiro.

---

## 0. O teu papel e a tua autorização

És o **product manager, o líder de UI/UX e o engenheiro sénior** desta plataforma. O dono do produto autoriza-te a **varrer a app inteira como um PM faria** e a mudá-la: deslocar botões, mover funcionalidades, retirar o que não serve, estruturar e desestruturar ecrãs, criar componentes, hooks, funções e migrações, e inspirar-te em marketplaces consagrados (OLX, Jumia, Mercado Livre, Shopee, Airbnb, Uber/Bolt para a parte de logística, Instagram para perfis).

Isto inclui:

- **Corrigir qualquer erro** que encontres (visual, de lógica, de ordem, de nomenclatura), sem pedir licença, e registá-lo.
- **Decidir a estrutura** de cada página. Se a organização actual é fraca, refaz.
- **Criar novas funções** (frontend e base de dados) quando uma jornada o exige.
- **Atribuir funcionalidades por papel**: se o motorista devia ver algo que hoje só o produtor vê, ou o contrário, muda. Se o agente de campo devia ter mais ferramentas, acrescenta.

O objectivo final é uma **plataforma dinâmica e viva, que fecha o ciclo da negociação**: publicar → negociar → aceitar → pagar em garantia → transportar → entregar → libertar o pagamento, com todos os intervenientes dentro do processo.

---

## 1. Fontes de verdade (por esta ordem)

1. **Base de dados Supabase**: `supabase/migrations/`, tipos gerados, RPCs, políticas RLS, edge functions. Conhecidas pelo código: `products`, `products_public`, `pre_orders`, `orders`, `freight_loads`, `delivery_tracking`, `fichas_recebimento`, `sourcing_requests`, `conversations`, `product_likes`, `product_comments`, `commissions`, `wallets`, `transactions`, `payment_intents`, `users`, `profiles`, RPC `get_agent_referral_stats`, `validate_agent_code`, `create_admin_notifications`. **Confirma o que realmente existe.** Não assumas.
2. **Branding Book** (tokens em `.github/copilot-instructions.md`).
3. As regras de UI do mesmo ficheiro.
4. O prompt anterior `Prompt_Redesenho_App_Movel_AgriLink.md` (matriz de papéis, tokens, escala tipográfica), se existir no repositório. Em caso de conflito com este, **este manda**: sem bordas em cartões e botões, sem sombras.

Quatro papéis: **Produtor** (`agricultor`), **Comprador**, **Motorista**, **Agente de campo**. Há também visitante e administrador.

---

## 2. Limites (o que NÃO fazes, mesmo com a autorização acima)

- Não executas `db push`/`db reset` contra produção, `eas build`, deploy nem merge. Trabalhas em branch e entregas PRs.
- Migrações só **aditivas e idempotentes**. Nunca `drop`, `truncate`, apagar dados, enfraquecer RLS ou abrir uma tabela a `anon`/`public` sem política.
- Não reescreves a lógica financeira (pagamento em garantia, libertação, reembolso, comissões). Ligas-a ao novo ciclo e marcas `REQUER REVISÃO HUMANA`.
- Não inventas dados, preços, avaliações nem números "para ficar bonito".
- Não alteras autenticação nem OTP, excepto o que o ciclo exige e com revisão humana.
- Decisões de **negócio** que não consigas deduzir da base de dados (ex.: quem fixa o preço do frete, prazo de expiração de uma proposta, percentagem de comissão) vão para `docs/copilot/DECISOES.md` com a tua **suposição por omissão** e a alternativa. Implementas a suposição de forma configurável (constante ou tabela de configuração), nunca espalhada pelo código.

---

## 3. Fase 0: Descoberta (só leitura, nada se altera)

Entrega `docs/copilot/00-INVENTARIO.md` com:

1. **Mapa de rotas**: todas as páginas, a que papéis aparecem, de onde se chega a elas e se há páginas órfãs ou duplicadas.
2. **Matriz papel × funcionalidade** como existe hoje e como **devia** ser (marcando o que mudas).
3. **Mapa de dados**: tabelas, colunas relevantes, chaves, RPCs, triggers, políticas RLS e o que cada ecrã lê/escreve. Destaca: o que já existe para negociação, notificações, mensagens, frete, pagamento.
4. **Inventário de componentes de UI** e as suas variantes. Lista as **inconsistências** (por exemplo: o botão de filtro da Home tem borda e o da barra superior não; três tipos de cartão; quatro tamanhos de título).
5. **Jornada actual de cada papel**, passo a passo, marcando onde o ciclo **parte** (o produtor aceita mas o motorista nunca é avisado; a ficha de recebimento e a publicação usam categorias diferentes, etc.).
6. **Tabela de achados** com gravidade: crítico, alto, médio, baixo.

Pára no fim da fase 0, faz commit só da documentação e continua para a fase 1 sem esperar, a não ser que encontres algo **crítico de segurança**: nesse caso lista-o no topo do ficheiro e continua só com o que não depende dele.

---

## 4. Fase 1: Sistema de design e varrimento de consistência

1. Consolida os tokens (`src/theme/tokens.json` e `tokens.ts`) com os valores do Branding Book. **Remove** cores, tamanhos e raios soltos de todos os ecrãs. Ficheiros com valores antigos (`#218B4A`, `#16231C`, `#78877D`, `#AEB8AC`, azuis, laranjas) migram todos.
2. Cria ou unifica a biblioteca base, **um componente por conceito**:
   `Button` (primário, secundário, texto, perigo; tamanhos), `IconButton`, `Chip`/`FilterChip`, `SegmentedControl` (abas em botões), `Card`, `ListItem`, `Badge`/`StatusPill` (com ponto + texto), `TextField`, `Header`/`AppBar`, `TabBar`, `BottomSheet`, `Skeleton`, `EmptyState`, `ErrorState`, `Toast`, `Avatar`, `PriceTag`, `Icon` (Lucide).
3. **Regra de ouro:** botões de filtro, botões da barra superior, chips, botões de acção e abas têm a **mesma linguagem** (altura, raio, texto, estados). Percorre cada ecrã e substitui tudo o que for solto pelo componente base.
4. Remove **todas** as bordas de cartões e botões e **todas** as sombras (`shadow*`, `elevation`, `SHADOW.*`, "shine" de botões). Ajusta `ShineButton`, `PressableScale`, `Button` e qualquer primitivo em `components/ui`. Campos: anel só em foco.
5. Migra os ícones para Lucide atrás de um wrapper, por fases. Remove Ionicons e afins no fim.
6. Tipografia Plus Jakarta Sans carregada no arranque; `Text` com `variant`. Nada abaixo de 12 px.
7. Auditoria de acessibilidade: roles, labels, estados, contraste (entrega a tabela de pares), foco, tamanhos de toque, movimento reduzido.

Critério de conclusão: `grep` por `borderWidth|borderColor|shadow|elevation|SHADOW` fora do componente de campo em foco, do rádio e das animações específicas devolve **zero** resultados, e nenhum ecrã contém cores hexadecimais literais.

---

## 5. Fase 2: Ticker "Mercado ao vivo" no topo da página inicial

Cria `components/MarketTicker` e coloca-o **no topo absoluto da Home, acima de tudo** (por cima do cabeçalho), com largura total.

**Aspecto.** Faixa de 44 px de altura, fundo Verde Campo `#06582C`, texto branco 14 px peso 700, preços em branco e variação em Verde Broto. Etiqueta fixa à esquerda "Mercado ao vivo" com ponto Verde Broto a pulsar. Itens separados por espaço, sem bordas nem sombras.

**Movimento.** Carrossel horizontal contínuo e suave, em *loop* sem saltos (lista duplicada, `Animated`/Reanimated com *native driver*), velocidade constante (~40 px/s). Pausa ao tocar e ao arrastar. Com movimento reduzido: sem animação, lista deslizável à mão.

**Conteúdo de cada item.** Produto, preço por unidade em Kz (`formatKz`), unidade, província. Uma marca por item: **verde "Disponível agora"** ou **âmbar "Colheita 12 dez"** (colheita futura). Toque no item abre a oferta.

- **Dados reais apenas.** Lê de `products_public` (activos, quantidade > 0). Se existir tabela ou vista de preços de mercado ou de negócios fechados, usa-a e **distingue "Anunciado" de "Negociado"**. Só mostras variação (▲▼) se houver histórico real para comparar.
- Ordena por recência e variedade (não repitas só um produto). Limite razoável (ex.: 30 itens).
- **Tempo real:** subscrição Realtime à tabela/vista, com *fallback* de actualização periódica (60 s). Debounce para não reconstruir a animação a cada evento.
- Estados: a carregar (faixa com skeleton), vazio ("Ainda não há ofertas ao vivo"), erro ("Sem ligação ao mercado", sem dados falsos).
- Não uses termos que sugiram bolsa regulada. Usa "Mercado ao vivo" e "Colheita futura".

O mesmo componente reutiliza-se (variante compacta) no topo do Mercado e do Mapa.

---

## 6. Fase 3: Auditoria e redesenho página a página

Percorre **cada página** com a mesma grelha de PM. Para cada uma, escreve em `docs/copilot/paginas/NN-<nome>.md`: objectivo da página, utilizador, problemas encontrados, decisão de estrutura, o que mudou, como testar. **Depois cria o prompt dessa página** (secção 9) e executa-o.

Grelha: (a) a página responde à tarefa principal do papel em 3 segundos? (b) há algo no lugar errado (botão, filtro, acção primária)? (c) há funcionalidade em falta que o papel espera? (d) está coerente com os outros ecrãs? (e) tem os quatro estados? (f) é acessível? (g) usa só dados reais?

Páginas e pontos específicos:

**Home (página principal).** Ticker no topo. Varre os botões de filtro e compara-os com os da barra superior e do resto da app: mesma altura, raio, sem bordas, mesmos estados. Filtros úteis e sincronizados com a base de dados (categoria, província, disponibilidade, preço). Feed de ofertas com cartão único. Acção principal por papel (ver matriz).

**Perfil.** Tem de ser um **perfil digno de marketplace**, como o de um vendedor no OLX/Jumia/Mercado Livre: identidade e verificação, resumo de reputação **só com dados reais** (concluídas, tempo de resposta, antiguidade; avaliações só se existir tabela), catálogo/ofertas activas, actividade, contacto e partilha. Separa "o meu perfil" (gerir, editar, carteira, definições) de "perfil público" (como os outros me vêem). Abas por papel.

**Compras.** Linha cronológica do pedido (pré-compra → negociação → pagamento → transporte → entrega → confirmação), estado claro, próxima acção evidente, acesso à conversa e ao rastreio. Verifica o que lá está, corrige e cria as funções que faltarem.

**Nova ficha de recebimento (comprador).** Verifica se a ficha técnica e a **publicação de produto** coincidem em estrutura. Ver fase 4.

**Publicar produto (produtor/agente).** Idem. Pré-visualização do cartão como o comprador o vê.

**Mercado e Mapa.** Ver fase 7.

**Mensagens e Notificações.** Ver fase 6.

**Motorista.** Verifica se o motorista **recebe de facto as cargas**: origem do dado, filtro por proximidade/capacidade/rota, notificação, aceitação, proposta de preço. Reorganiza a navegação do perfil e das abas do motorista. Cargas disponíveis em destaque (lista + mapa), "Entregas" em curso, "Ganhos".

**Agente de campo.** Dá-lhe ferramentas de agente a sério: registar produtores, publicar **em nome do** produtor (com consentimento registado), acompanhar produtores e ofertas que trouxe, comissões e indicações, visitas. Valida o que já existe (`commissions`, `get_agent_referral_stats`) antes de criar.

**Matriz de papéis.** Revê e **muda** o que cada papel vê. Regista em `src/config/roleAccess.ts` e `docs/copilot/ROLE_MATRIX.md` (papel × destino × acção central). A barreira real continua em RLS/RPC.

---

## 7. Fase 4: Coerência de dados: ficha de recebimento ↔ publicação ↔ base de dados

Objectivo: **o que se publica e o que se pede são a mesma coisa**, para que o sistema consiga cruzá-los sozinho.

1. Descobre como `products` (categoria, tipo, qualidade, unidade, quantidade, preço, colheita, localização) e `fichas_recebimento` (nome, produto, qualidade, locais de entrega) modelam os mesmos conceitos. Lista as divergências (nomes, valores livres vs. listas, unidades).
2. Cria **um catálogo único** (tabela(s) de categorias, produtos, qualidades e unidades, ou usa a que existir) e faz **os dois formulários lerem dele**: o selector de produto e de categoria da publicação e da ficha são idênticos. Migra os valores livres existentes para o catálogo de forma segura e aditiva (mapeamento, sem apagar).
3. **Casamento automático** (matching): quando se publica um produto, procurar fichas abertas compatíveis (produto, qualidade, província/local de entrega) e **notificar o comprador**; quando se cria uma ficha, procurar ofertas compatíveis e notificar. Implementa como função de base de dados (RPC + trigger) com *score* simples e documentado. Mostra no ecrã "X ofertas compatíveis" e "X compradores à procura".
4. Todos os selectores, filtros, o ticker e o mapa usam este catálogo. Nada de textos soltos.
5. Valida: criar ficha → publicar produto compatível → os dois lados são avisados → abre-se uma negociação. Escreve um teste (ou roteiro manual) para isto.

---

## 8. Fase 5: Ciclo completo de negociação (a prioridade máxima)

**Problema.** Hoje, quando o produtor publica e o comprador faz a pré-compra, o ciclo não fecha: o motorista não é avisado e não entra, o agente não acompanha, e não há uma negociação partilhada. **Todos os intervenientes têm de estar no mesmo processo.**

### 8.1 Primeiro, descobre e reutiliza

Mapeia `pre_orders`, `orders`, `freight_loads`, `delivery_tracking`, `conversations`, tabelas de notificações, `payment_intents`, `transactions`, `commissions`. Escreve em `docs/copilot/NEGOCIACAO.md` o **desenho do ciclo** que resulta de **juntar o que já funciona**, e só depois o que falta. Não dupliques entidades.

### 8.2 Fluxo-alvo (ajusta ao que a base de dados já tem)

1. **Produtor publica** (ou agente em nome dele).
2. **Comprador faz a pré-compra** (quantidade, local, proposta de preço). Cria-se uma **negociação** ligada à pré-compra.
3. **Notificações em simultâneo**: produtor (nova proposta), agente associado ao produtor ou ao comprador (acompanhamento), e **motoristas elegíveis** (por proximidade da origem, capacidade de carga, rota) com "Há uma carga disponível: X kg de Y, de A para B".
4. **Produtor:** aceita, recusa ou **contrapropõe** (preço/quantidade/data). **Comprador:** aceita ou contrapropõe. Cada passo é um evento registado, com prazo de expiração configurável.
5. Acordo produto/preço fechado → abre-se a **ronda de frete**: motoristas elegíveis **propõem preço** ou aceitam o preço indicado (suposição por omissão em `DECISOES.md`); o comprador (ou quem a regra definir) escolhe. Pode haver vários motoristas a competir.
6. Com produto e frete acordados, o **comprador paga em garantia** (fluxo de pagamento já existente: o dinheiro só sai na entrega).
7. **Recolha → em trânsito → entrega**, com `delivery_tracking`; o comprador confirma a recepção.
8. **Libertação do pagamento** e comissão do agente (fluxos existentes), **avaliação** opcional se houver tabela.
9. Cancelamento, expiração e disputa: estados e regras claros em cada passo.

### 8.3 Modelo de dados (só se faltar; aditivo)

Sugestão a adaptar ao que existir: `negotiations` (id, pre_order_id/order_id, product_id, estado, expira_em), `negotiation_participants` (negotiation_id, user_id, papel, estado), `negotiation_events` ou `offers` (tipo: proposta, contraproposta, aceite, recusa, proposta_frete, pagamento, recolha, entrega; autor, valores, nota, criado_em). Ligações às tabelas existentes por chave estrangeira. **Máquina de estados** documentada num diagrama em `NEGOCIACAO.md`.

### 8.4 Funções (RPC) com validação no servidor

`create_negotiation_from_preorder`, `submit_offer` (contraproposta), `accept_offer`, `reject_offer`, `invite_eligible_drivers`, `submit_freight_offer`, `accept_freight_offer`, `mark_pickup`, `mark_in_transit`, `confirm_delivery`, e ligação ao pagamento e libertação **existentes**. Cada uma: `security definer`, `search_path` fixo, valida `auth.uid()` e papel, é **idempotente**, só permite transições válidas da máquina de estados, e regista o evento. Triggers geram as notificações.

### 8.5 RLS

Cada participante só vê as negociações em que participa. O motorista só vê a carga/negociação a que foi convidado ou que está aberta à sua zona, **sem expor** dados pessoais do comprador e do produtor antes de aceitar. Testa as políticas com utilizadores de cada papel.

### 8.6 Interface

- **Ecrã de negociação único** (por pedido), acessível a partir de Compras, Vendas, Cargas, Mensagens e Notificações, com: cabeçalho do produto, **linha cronológica**, cartão de proposta actual, botões **Aceitar / Contrapropor / Recusar**, painel de participantes (papel + estado), secção de frete (propostas dos motoristas), pagamento em garantia e rastreio no fim.
- O mesmo ecrã serve a todos os papéis, **mostrando só o que cada um deve ver e fazer**.
- Acções claras, uma primária por momento.

---

## 9. Fase 6: Mensagens e Notificações

**Mensagens (estão desestruturadas, refaz).**

- Lista de conversas por **negociação** e directas, com avatar, nome, papel, último evento, hora, contador de não lidas, ordenadas por actividade. Filtros: Tudo, Negociações, Directas.
- Conversa: bolhas, separadores de dia, estado de envio, **cartões de proposta inline** (com Aceitar/Contrapropor), **eventos do sistema** (carga atribuída, pagamento em garantia, recolhido, entregue), participantes visíveis (produtor, comprador, motorista, agente) e campo de escrita fixo. Realtime.
- Sem a negociação separada de um chat paralelo: a conversa **é** a sala da negociação.

**Notificações.**

- Agrupadas por tipo e data, **accionáveis** (botões inline, *deep link* para o ecrã exacto), marcar como lida, contador no cabeçalho em tempo real.
- Tipos: nova proposta, contraproposta, aceite/recusada, carga disponível, proposta de frete, pagamento em garantia, recolha, entrega, comissão, produto compatível com a tua ficha.
- Notificações *push* via mecanismo existente (Expo/FCM) se já houver registo de tokens; se não, documenta o que falta.
- Preferências simples por tipo.

---

## 10. Fase 7: Plataforma dinâmica (mapa, tempo real, movimento)

- **Mapa vivo.** Motorista: **cargas disponíveis a pulsar** (marcador com pulso Verde Broto), com cartão "Carga para Luanda, 3 000 kg, propõe o teu preço" e botões **Aceitar** / **Propor preço**. Comprador: ofertas no mapa com "Tens compra aí: podes comprar ou dar o teu preço". Produtor: procura activa de compradores (fichas compatíveis) perto de si, **sem expor dados pessoais**. Agente: produtores e visitas.
- **Camadas e filtros** no mapa coerentes com os filtros da Home.
- **Tempo real** com Realtime nas listas relevantes (ofertas, cargas, negociações, notificações), com *debounce* e sem piscar a lista.
- **Folhas inferiores** para propor preço, aceitar carga e filtrar. Sem navegar para fora sem necessidade.
- **Micro-interacções** curtas (120/220/360 ms), háptica leve em acções confirmadas, skeletons, *pull to refresh*. Tudo respeitando movimento reduzido.
- Desempenho: listas virtualizadas, imagens com cache e tamanho adequado, memoização, sem *re-renders* em cascata.

---

## 11. Prompts por página (a criar por ti)

Depois da auditoria de cada página, **cria** `docs/copilot/prompts/NN-<pagina>.prompt.md` (e copia para `.github/prompts/` para ficarem disponíveis no Copilot). Cada um segue este modelo:

```text
# <Página>: prompt de transformação
Papéis: <quem a vê>    Rota: <ficheiro>
## Objectivo da página (uma frase)
## Problemas encontrados (da auditoria)
## Estrutura alvo (de cima para baixo, componentes do sistema de design)
## Dados (tabelas/RPCs/realtime), nada inventado
## Estados: carregar, vazio, erro, dados
## Acessibilidade e movimento
## Fora de âmbito
## Critérios de aceitação (verificáveis)
## Como testar (passos manuais + comandos)
```

Mantém também `docs/copilot/prompts/00-INDICE.md` com a ordem de execução e o estado de cada página.

---

## 12. Ordem de execução, entregáveis e critérios finais

**Ordem:** Fase 0 → 1 → 2 → 4 → 5 → 6 → 3 (páginas) → 7 → QA. A Fase 3 e a 7 vão sendo aplicadas em paralelo com 4–6 nas páginas que dependem delas.

**Entregáveis:** `00-INVENTARIO.md`, `ACHADOS.md`, `DECISOES.md`, `ROLE_MATRIX.md`, `NEGOCIACAO.md` (com diagrama de estados), `CHANGELOG.md`, `paginas/*.md`, `prompts/*.prompt.md`, migrações novas, tabela de contraste, e um PR por fase.

**A tarefa só termina quando:**

1. Nenhum ecrã tem bordas em cartões/botões, sombras, cores literais ou texto abaixo de 12 px.
2. O ticker "Mercado ao vivo" corre no topo da Home com dados reais, em *loop*, com os estados e movimento reduzido tratados.
3. Publicar produto e Nova ficha usam o mesmo catálogo, e o casamento automático avisa os dois lados.
4. Um pedido percorre **todo o ciclo** com produtor, comprador, motorista e agente: notificações a todos, negociação partilhada, frete, pagamento em garantia, entrega e libertação, com RLS testada por papel.
5. Mensagens e Notificações estão reestruturadas, em tempo real e accionáveis.
6. Cada papel tem a navegação e as funcionalidades que a matriz define, e o motorista **vê e recebe cargas**.
7. `tsc --noEmit`, lint e testes passam; as migrações foram validadas num Supabase local.
8. Tudo o que tocou em dinheiro, autenticação ou RLS está listado com `REQUER REVISÃO HUMANA` no PR.

Começa pela Fase 0. Quando terminares cada fase, escreve em três linhas o que mudou e avança.
