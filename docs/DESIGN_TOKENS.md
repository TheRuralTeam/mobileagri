# AgriLink — tokens visuais

## Fonte e estado

Não foi encontrado um Branding Book, `brand.ts` da Web ou outro guia de marca no código disponível. Para esta migração, a tabela de tokens fornecida no pedido é a referência aprovada. Os valores da interface antiga são divergências registadas, não uma fonte alternativa.

Fonte única dos valores: [`src/theme/tokens.json`](../src/theme/tokens.json), exposta ao código através de [`src/theme/tokens.ts`](../src/theme/tokens.ts) e consumida pelo tema, Tailwind e componentes partilhados. A migração visual das páginas ainda está em curso: os ecrãs não migrados podem continuar a conter valores locais e não devem ser considerados conformes só por existir o ficheiro de tokens.

## Cores semânticas

| Token | Valor | Uso |
|---|---|---|
| `primary` | `#08803C` | Ação principal e seleção. |
| `primaryDark` | `#06582C` | Texto verde sobre claro, cabeçalhos e estado ativo. |
| `sprout` | `#6CC24A` | Indicador ao vivo e detalhe decorativo; não usar como texto nem como ícone informativo isolado sobre claro. |
| `amber` | `#F2A030` | Avisos e compras futuras; usar `text` para texto sobre âmbar. |
| `amberText` | `#7A4A06` | Texto de aviso sobre fundos claros; não usar sobre o âmbar sólido (contraste 3,50:1). |
| `danger` | `#E5482F` | Erros e elementos destrutivos; adequado a ícones sobre claro, não a texto pequeno. |
| `dangerText` | `#B8341E` | Texto pequeno em estado de erro. |
| `canvas` | `#FAF8F3` | Fundo do ecrã. |
| `surface` | `#FFFFFF` | Cartões e folhas. |
| `surfaceTint` | `#EAF5ED` | Realce e seleção suave. |
| `text` | `#1E2A24` | Texto principal e texto sobre âmbar. |
| `textMuted` | `#5E6B63` | Texto secundário. |
| `border` | `#E4E7E0` | Token legado durante a migração; não usar em novos cartões, botões ou campos em repouso. |

## Contraste WCAG 2.2 AA

Rácios calculados sobre as cores sólidas dos tokens, sem transparências. Referências: texto normal ≥ 4,5:1; texto grande ≥ 3:1; ícones/elementos não textuais ≥ 3:1 quando necessários para identificar o controlo.

| Primeiro plano | Fundo | Rácio | Avaliação e regra de uso |
|---|---|---:|---|
| `primary` `#08803C` | `surface` `#FFFFFF` | **5,04:1** | Passa para texto normal. |
| `surface` `#FFFFFF` | `primary` `#08803C` | **5,04:1** | Passa para texto normal de botão. |
| `primaryDark` `#06582C` | `canvas` `#FAF8F3` | **8,11:1** | Passa para texto normal. |
| `text` `#1E2A24` | `canvas` `#FAF8F3` | **14,01:1** | Passa para texto normal. |
| `text` `#1E2A24` | `surface` `#FFFFFF` | **14,87:1** | Passa para texto normal. |
| `textMuted` `#5E6B63` | `canvas` `#FAF8F3` | **5,26:1** | Passa para texto normal. |
| `textMuted` `#5E6B63` | `surface` `#FFFFFF` | **5,59:1** | Passa para texto normal. |
| `text` `#1E2A24` | `amber` `#F2A030` | **6,97:1** | Passa; usar esta cor de texto sobre âmbar. |
| `amberText` `#7A4A06` | `surface` `#FFFFFF` | **7,47:1** | Passa para texto normal em superfícies claras. |
| `amberText` `#7A4A06` | `canvas` `#FAF8F3` | **7,04:1** | Passa para texto normal em superfícies claras. |
| `dangerText` `#B8341E` | `surface` `#FFFFFF` | **5,92:1** | Passa para texto normal de erro. |
| `danger` `#E5482F` | `surface` `#FFFFFF` | **3,96:1** | Passa para ícone/elemento não textual; não usar em texto pequeno. |
| `sprout` `#6CC24A` | `canvas` `#FAF8F3` | **2,09:1** | Falha para texto e ícone informativo isolado; apenas detalhe acompanhado de forma/rótulo com contraste suficiente. |
| `border` `#E4E7E0` | `surface` `#FFFFFF` | **1,25:1** | Não basta para indicar sozinho limites de controlos; combinar com preenchimento, rótulo, forma ou estado contrastante. |

## Tipografia

Família: Plus Jakarta Sans, carregada no arranque com `expo-font`.

| Variante | Tamanho/linha | Peso |
|---|---:|---:|
| `display` | 32/40 | 800 |
| `title` | 24/30 | 700 |
| `subtitle` | 18/24 | 700 |
| `body` | 16/24 | 500 |
| `label` | 14/20 | 600 |
| `caption` | 13/18 | 500 |

O componente [`Text`](../src/components/ui/Text.tsx) aplica a escala semântica, cor por `tone` e escala do sistema limitada a 130%. Escrever em sentence case, alinhado à esquerda e por «tu».

## Iconografia

Os ícones são renderizados por [`Icon`](../src/components/Icon.tsx), com os componentes do Lucide React Native e cores/tamanhos alinhados aos tokens. Os ecrãs convertidos deixam de importar `@expo/vector-icons`; `IconName` centraliza os nomes e a correspondência para manter os mesmos contextos visuais durante a migração.

## Forma e movimento

- Raios: cartão 12, botão/pílula 10, imagem 8, folha modal 16.
- Cartões e botões sem bordas nem sombras. Campos sem borda em repouso; foco usa anel `primary` de 2 px.
- Movimento: `fast` 120 ms, `base` 220 ms, `slow` 360 ms, curva `outCubic` e uma mola leve.
- Alvo mínimo de toque: 44 × 44 dp.
- Layout: barra de abas 64 dp, botão de ícone/avatar 44 dp, badge 20 dp, estado 32 dp e skeleton 20 dp.
- Fundo modal: scrim escuro semitransparente definido em `effects.scrim`.
- Movimento reduzido: apenas fades curtos; chamadas devem ser respeitadas nos componentes migrados.
