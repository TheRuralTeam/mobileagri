# Relatório técnico — auditoria de branding e UI/UX da AgriLink

- **Data:** 5 de dezembro de 2026
- **Plataforma analisada:** aplicação móvel Expo / React Native
- **Âmbito:** identidade visual, cores, tipografia, ícones, superfícies, bordas, navegação, animações e cobertura das rotas implementadas.

## 1. Âmbito e método

Auditoria estática do código e dos ativos existentes em `mobileagri/src`, `mobileagri/assets` e na configuração Expo. Foram identificadas **34 rotas de ecrã**, além do layout raiz. A avaliação descreve a implementação encontrada; não equivale a uma validação visual em dispositivo.

**Limite importante:** não foram executados a aplicação, testes de usabilidade, leitor de ecrã nem capturas em Android/iOS. Dimensões reais, comportamento em diferentes ecrãs, contraste final e animações devem ser confirmados em execução.

## 2. Resumo executivo

A identidade visual é reconhecível e adequada ao contexto agrícola: verde como cor de ação, fundos claros, conteúdo em cartões, ícones de agricultura/localização e logótipos da marca. Há componentes reutilizados para produto, pagamento, mapa, documentos legais e navegação.

O principal ponto de atenção é a **consistência da implementação**: existe uma paleta-base, mas cores, ícones, cabeçalhos, bordas e animações também são definidos localmente em vários ecrãs. Isso aumenta a probabilidade de diferenças visuais entre fluxos. Os exemplos de contraste calculados para cores existentes indicam valores inferiores a 4,5:1 em alguns pares usados para texto; convém priorizar uma revisão de acessibilidade.

**Prioridades recomendadas**

1. **Alta — contraste:** rever cores de texto secundário, texto branco em verde e elementos muito claros sobre fundos brancos; testar os pares e tamanhos reais.
2. **Média — consistência do tema:** centralizar os valores de cor, tipografia, raios, bordas e estados.
3. **Média — navegação e ícones:** definir em quais fluxos a barra inferior e o cabeçalho são esperados; padronizar o conjunto de ícones.
4. **Média — movimento:** documentar durações e transições e prever uma experiência com movimento reduzido.
5. **Validação necessária — execução:** testar ecrãs pequenos, teclado, áreas seguras, leitor de ecrã e diferentes versões de Android/iOS.

## 3. Sistema visual encontrado

### 3.1 Marca e paleta

O nome e o ícone da aplicação, bem como os ativos de logótipo, estão configurados no [app.json](./app.json). O logótipo principal aparece no indicador de carregamento em [ProcessingScreen.tsx](./src/components/ProcessingScreen.tsx); há também um logótipo transparente usado pelo componente [Toolbar.tsx](./src/components/Toolbar.tsx).

| Função visual | Valor de referência encontrado | Observação |
|---|---|---|
| Verde principal | `#218B4A` | Ação principal, seleção e marca. |
| Verde suave | `#EAF5ED` | Fundo de seleção e realces. |
| Fundo da aplicação | `#F3F6F2` | Fundo recorrente dos ecrãs. |
| Superfície clara | `#FFFEFC` / `#FFFFFF` | Cartões, botões e fundos; coexistem os dois valores. |
| Texto principal | `#16231C` | Contraste forte em superfícies claras. |
| Texto secundário | `#6D7B71` e `#78877D` | Valores locais diferentes para função semelhante. |
| Texto/ícone discreto | `#A5B0A7`, `#AEB8AC` | Há mais de uma variante clara. |
| Bordas | `#E6EBE6`, `#E8ECE6`, `#E8E5DC` | Tons e nomes variam entre componentes. |
| Estados | vermelhos, dourados e azuis locais | Usados para erro, aviso, categorias ou métricas; não há escala semântica única evidente. |

O tema em [ui.tsx](./src/components/ui.tsx) define `COLORS`, mas `primaryLight` e `primaryDark` têm o mesmo valor da cor principal. O [tailwind.config.js](./tailwind.config.js) também declara `brand.ink`, `brand.forest`, `brand.muted` e `canvas`/`surface`; parte desses nomes/valores não corresponde diretamente ao objeto `COLORS`. Vários ecrãs e componentes mantêm paletas próprias, pelo que estes valores não constituem ainda uma única fonte de verdade.

#### Amostras de contraste calculadas

Rácios calculados a partir dos valores hexadecimais do código; servem como triagem, não como certificação de cada ecrã.

| Cor de texto/elemento | Fundo | Contraste aproximado | Leitura |
|---|---|---:|---|
| `#78877D` | `#FFFEFC` | **3,75:1** | Abaixo da referência 4,5:1 para texto normal. |
| `#6D7B71` | `#FFFEFC` | **4,41:1** | Ligeiramente abaixo de 4,5:1. |
| `#AEB8AC` | `#FFFFFF` | **2,05:1** | Fraco para texto pequeno e ícones informativos. |
| `#218B4A` | `#FFFFFF` | **4,32:1** | Abaixo de 4,5:1 para texto normal; pode ser suficiente para elementos grandes, conforme o tamanho final. |
| `#16231C` | `#FFFEFC` | **16,13:1** | Contraste forte. |

**Recomendação:** estabelecer pares aprovados para texto normal, texto grande, ícones e estados; escurecer tons secundários que falhem o requisito aplicável. Não usar apenas opacidade para comunicar estado.

### 3.2 Tipografia e hierarquia

Não foi encontrada uma família tipográfica de marca nem uma escala tipográfica centralizada no código analisado. Os ecrãs definem tamanhos, pesos e espaçamentos localmente; os pesos `700`–`900` são frequentes em títulos, botões e cartões. Isso cria uma hierarquia visual forte, mas torna mais difícil manter títulos, rótulos, texto auxiliar e conteúdo longo consistentes. Os ecrãs legais, por exemplo, definem estilos próprios para títulos e parágrafos em [LegalScreen.tsx](./src/components/LegalScreen.tsx).

**Recomendação:** definir estilos nomeados para título, subtítulo, corpo, rótulo, texto auxiliar e botão; validar também aumento de tamanho de texto do sistema e quebra de linhas.

### 3.3 Cartões, bordas e superfícies

- O estilo geral favorece fundos claros e cartões com cantos arredondados. Há raios desde aproximadamente `10` até `24` pontos em componentes diferentes.
- [ui.tsx](./src/components/ui.tsx) fornece sombras `soft`, `tiny` e `glow`; [ProductCard.tsx](./src/components/ProductCard.tsx) e outros cartões incluem também estilos locais.
- A barra inferior tem altura `58`, raio `12` e borda de `1` ponto em [BottomToolbar.tsx](./src/components/BottomToolbar.tsx). O cabeçalho de [Toolbar.tsx](./src/components/Toolbar.tsx) usa uma linha inferior de `1` ponto, com outra cor.
- Alguns ecrãs priorizam bordas finas e sombras pequenas; outros usam cartões preenchidos e raios maiores. Há variações que parecem intencionais, mas não estão expressas numa escala comum de componentes.

**Recomendação:** documentar pelo menos raios pequenos/médios/grandes, borda padrão, elevação e superfícies; definir quando um cartão usa borda, sombra ou ambos.

### 3.4 Ícones e ilustração

O componente [Icon.tsx](./src/components/Icon.tsx) desenha ícones SVG próprios e fornece um tipo `IconName`. É o padrão usado por grande parte dos ecrãs. Também foram encontrados:

- **Ionicons** em conversas, mensagens, histórico, publicação de produtos, fichas, perfil público e `Toolbar`;
- **MaterialCommunityIcons** no perfil público;
- **lucide-react-native** nas notificações.

Esta mistura pode alterar espessura de traço, proporção e alinhamento entre ecrãs. A maioria dos ícones tem tamanho variável conforme o contexto; a barra inferior usa ícones de `19` pontos em áreas de `38 × 38`.

**Recomendação:** preferir um conjunto principal ou criar um wrapper único que normalize tamanho, traço, cor, estado ativo e rótulo acessível. Não substituir ícones funcionais sem rever o significado.

### 3.5 Navegação e estrutura

O [layout raiz](./src/app/_layout.tsx) esconde o cabeçalho nativo e aplica aos ecrãs da pilha a transição `slide_from_right` com duração de `220 ms`, gesto de retorno ativo e fundo `#F3F6F2`.

A barra inferior [BottomToolbar.tsx](./src/components/BottomToolbar.tsx) está montada em **Início, Entregas, Rastreamentos e detalhe de Rastreamento**; não aparece nas demais rotas encontradas. O componente [Toolbar.tsx](./src/components/Toolbar.tsx) existe, mas não foi encontrado montado pelos ecrãs da aplicação. Muitos ecrãs têm cabeçalho e botão de retorno próprios.

Isso pode ser apropriado para formulários ou fluxos imersivos, mas não há uma regra única evidente para a navegação persistente. Recomenda-se definir uma matriz de navegação por fluxo (ecrãs principais, detalhe, formulário, autenticação e documentos) e confirmar se a ausência da barra nos ecrãs de catálogo, pesquisa, perfil e mensagens é intencional.

### 3.6 Movimento e transições

O movimento está implementado com React Native `Animated`, Reanimated e `LayoutAnimation`, sem uma camada central de tokens de duração e curva de movimento identificada.

| Área | Comportamento observado |
|---|---|
| Navegação entre rotas | Deslizamento da direita, `220 ms`, no layout raiz. |
| Toque em componentes partilhados | `PressableScale` usa mola até `0,96`; `ShineButton`, até `0,95`. |
| Entrada/onboarding | Opacidade e escala do logótipo, deslocamento de texto, progresso e saída com fade. |
| Login e registo | Entradas escalonadas; foco de campos com transição; progresso e mudança de passos no registo. |
| Página inicial | Lista animada e modal de localização com mola/fecho temporizado. |
| Notificações/perfil público/segurança | Animações locais de entrada ou expansão. |
| Documentos legais | Índice abre/fecha com `LayoutAnimation`. |
| Pagamento, mapa e pontos verdes | Componentes partilhados ou modais com estados e transições próprios. |

Não foi encontrada configuração explícita de movimento reduzido (`reduceMotion`/`AccessibilityInfo`) nas fontes pesquisadas. Recomenda-se uma preferência coerente, sobretudo para animações repetidas, escalas com ressalto e transições longas.

## 4. Inventário das páginas e respetivos padrões visuais

O inventário descreve o propósito inferido do código de cada rota e os componentes/padrões partilhados; não afirma que todos os estados tenham sido visualmente validados.

| Rota | Página/fluxo e observações de UI |
|---|---|
| `/` | Redireciona para `/onboarding`; não apresenta conteúdo próprio. |
| `/onboarding` | Apresentação da marca com animações de logótipo, texto e indicador de progresso. |
| `/login` | Acesso, alternativas de autenticação e entrada em modo visitante; campos e elementos entram de forma escalonada. |
| `/register` | Registo em etapas, validação, progresso visual e modal de seleção do canal de verificação. |
| `/verify-otp` | Inserção/validação do código de confirmação. |
| `/forgot-password` | Pedido de recuperação de palavra-passe, estados de erro e sucesso. |
| `/reset-password` | Definição de nova palavra-passe e retorno à autenticação. |
| `/auth/callback` | Ecrã de processamento enquanto aguarda a sessão de autenticação; encaminha para início ou login. |
| `/home` | Página inicial e catálogo, cartões de produto, modal de localização e barra inferior. |
| `/search` | Pesquisa, filtros e ordenação, listagem de produtos e fluxo de pagamento partilhado. |
| `/product/[id]` | Detalhe de produto. |
| `/profile` | Perfil próprio, edição e definições em modais. |
| `/profile/[id]` | Perfil público, produtos e ações de contacto/conexão; usa Ionicons e MaterialCommunityIcons. |
| `/dashboard` | Painel com métricas e áreas de administração/atividade. |
| `/agrilink-ads` | Gestão/publicação de anúncios e campanhas, com cartões e estados próprios. |
| `/green-points` | Pontos de levantamento, produtos e reservas; inclui modais e seleção de localização. |
| `/publicar-produto` | Fluxo de publicação de produto, seleção de tipo e carregamento de imagens; combina ícones próprios e Ionicons. |
| `/fichas-recebimento` | Formulário técnico em etapas, produtos e locais de entrega; integra seleção de mapa. |
| `/mapa` | Mapa, localização, seleção e camadas/itens associados. |
| `/entregas` | Cargas e acompanhamento, localização do motorista, mapa e barra inferior. |
| `/rastreamentos` | Lista de entregas/rastreamentos e barra inferior. |
| `/rastreamento/[id]` | Detalhe de acompanhamento de carga, mapa e barra inferior. |
| `/conversations` | Lista/pesquisa de conversas e modal para iniciar uma conversa; usa Ionicons. |
| `/messages` | Conversa individual, mensagens e anexos; usa Ionicons. |
| `/notifications` | Lista de notificações e animações locais; usa Lucide. |
| `/historicopagamentos` | Histórico de compras/pagamentos, filtros e estados vazios; usa Ionicons. |
| `/seguranca` | Segurança da conta, gestão de palavra-passe e ações de sessão/conta. |
| `/cookies` | Documento legal apresentado pelo componente partilhado `LegalScreen`. |
| `/politica-logistica` | Documento legal apresentado pelo componente partilhado `LegalScreen`. |
| `/politica-pedidos` | Documento legal apresentado pelo componente partilhado `LegalScreen`. |
| `/politica-qualidade` | Documento legal apresentado pelo componente partilhado `LegalScreen`. |
| `/privacidade` | Documento legal apresentado pelo componente partilhado `LegalScreen`. |
| `/termos` | Documento legal apresentado pelo componente partilhado `LegalScreen`. |
| `/uso-aceitavel` | Documento legal apresentado pelo componente partilhado `LegalScreen`. |

### Componentes visuais partilhados relevantes

- [ProductCard.tsx](./src/components/ProductCard.tsx): cartão de produto, fotografias, reações e ações relacionadas.
- [PaymentSheet.tsx](./src/components/PaymentSheet.tsx): fluxo de pagamento utilizado a partir da página inicial e pesquisa.
- [MapPicker.tsx](./src/components/MapPicker.tsx) e [MapViewer.tsx](./src/components/MapViewer.tsx): seleção e visualização de mapa.
- [BottomToolbar.tsx](./src/components/BottomToolbar.tsx): navegação inferior e ação central dependente do papel.
- [LegalScreen.tsx](./src/components/LegalScreen.tsx): apresentação comum dos sete documentos legais.
- [ui.tsx](./src/components/ui.tsx): cores, sombras, botão com escala e botão de ação principal.

## 5. Achados e recomendações técnicas

### A1 — Contraste de texto secundário e cor principal

**Prioridade: alta.** Os valores `#78877D`, `#6D7B71`, `#AEB8AC` e `#218B4A` resultaram, nos pares de amostra com fundos claros, em aproximadamente `3,75:1`, `4,41:1`, `2,05:1` e `4,32:1`. Há textos auxiliares pequenos e ações com a cor principal no código, pelo que estes pares merecem revisão antes de considerar a interface acessível.

**Ação:** definir pares de cor aprovados e rever usos de texto pequeno, placeholders, estados desativados e etiquetas. Confirmar contraste nos ecrãs em execução, incluindo opacidade e sobreposições.

### A2 — Valores de design duplicados ou divergentes

**Prioridade: média.** A paleta de `ui.tsx`, os valores Tailwind e os objetos locais por ecrã usam variantes diferentes para superfícies, bordas, tons secundários e estados. A divergência torna mais difícil atualizar o branding sem diferenças acidentais.

**Ação:** consolidar tokens semânticos (por exemplo: `primary`, `text`, `textMuted`, `surface`, `canvas`, `border`, `success`, `warning`, `danger`) e migrar primeiro os componentes partilhados.

### A3 — Navegação não uniforme entre fluxos

**Prioridade: média; confirmar intenção de produto.** A barra inferior é usada apenas em quatro ecrãs; cabeçalhos locais são comuns e o `Toolbar` partilhado não foi encontrado montado.

**Ação:** documentar quais rotas são destinos principais e quais são fluxos temporários; padronizar retorno, título e acesso às secções sem forçar a barra em formulários ou detalhes onde não faça sentido.

### A4 — Mais de uma biblioteca/linguagem visual de ícones

**Prioridade: média.** SVG próprio, Ionicons, MaterialCommunityIcons e Lucide coexistem.

**Ação:** padronizar a biblioteca principal e oferecer rótulos acessíveis para botões só com ícone; rever tamanhos mínimos de toque em ecrãs reais.

### A5 — Movimento definido localmente e sem preferência reduzida identificada

**Prioridade: média.** Durações, molas e entradas são definidas em componentes e ecrãs diferentes. A pesquisa estática não encontrou uma política para movimento reduzido.

**Ação:** estabelecer uma escala curta de durações e curvas de movimento, evitar ressalto desnecessário em ações repetidas e respeitar a preferência de acessibilidade do sistema.

### A6 — Escala tipográfica por ecrã

**Prioridade: baixa/média.** Não foi encontrada uma família tipográfica ou escala de tamanhos partilhada; os estilos são locais.

**Ação:** definir estilos tipográficos semânticos e validar conteúdo comprido, tradução, quebra de linha e escala de texto do sistema.

## 6. Plano recomendado de validação visual

1. Abrir as 34 rotas em Android e iOS, cobrindo sessão autenticada, visitante e papéis diferentes.
2. Capturar estados vazios, carregamento, erro, sucesso, modal aberto, teclado visível e conteúdo longo.
3. Repetir em ecrã pequeno e grande, orientação suportada e escala de texto do sistema aumentada.
4. Testar contraste dos textos e ícones nas cores e fundos efetivamente apresentados.
5. Percorrer os fluxos com leitor de ecrã, navegação por teclado onde aplicável e movimento reduzido.
6. Confirmar consistência de cabeçalhos, retorno, barra inferior, safe areas e área de toque.

## 7. Conclusão

A AgriLink já tem uma direção visual clara — verde agrícola, superfícies claras e cartões arredondados — e reutiliza elementos importantes entre áreas. A oportunidade principal não é redesenhar tudo, mas transformar essa direção num sistema mais explícito: tokens únicos, pares de contraste acessíveis, regras de navegação e uma linguagem comum de ícones e movimento. A validação final deve ser feita com a aplicação em execução, pois este relatório é uma auditoria estática do código.
