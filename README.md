# Tabela Z interativa

Site simples (HTML, CSS e JavaScript puros) para facilitar as contas com a **distribuição normal padrão**. Ele mostra a tabela Z completa, converte valores nos dois sentidos e desenha a área sob a curva.

![Prévia do site](Tabela-Z-grafico.png)

## O que o site faz

| Recurso | Como usar | Exemplo |
|---|---|---|
| **Z → Probabilidade** | Digite um valor de Z | `1,35` → P(Z ≤ 1,35) = **0,9115** (91,15%) |
| **Probabilidade → Z** | Digite uma probabilidade | `95%` → **z ≈ 1,65** |
| **Tabela Z** | Consulta visual | Linha, coluna e célula são destacadas |
| **Gráfico** | Atualiza sozinho | Pinta a área à esquerda do Z encontrado |

## Detalhes de funcionamento

- **Separador decimal:** aceita vírgula ou ponto (`1,35` ou `1.35`).
- **Formato da probabilidade:** aceita `95%`, `95` ou `0,95`.
- **Z negativo:** a tabela só tem valores positivos, então o site usa a simetria: P(Z ≤ −z) = 1 − P(Z ≤ z).
- **Mais de duas casas decimais:** o Z é arredondado para duas casas (`1,345` vira `1,35`).
- **Probabilidade abaixo de 50%:** o site procura o valor complementar e devolve um Z negativo (`5%` → `-1,65`).
- **Empate na busca reversa:** quando dois valores da tabela estão à mesma distância (como `95%`, entre 1,64 e 1,65), o site usa o de maior valor absoluto e avisa sobre o empate.
- **Fora da tabela:** para |z| ≥ 4,00, a probabilidade é praticamente 0 ou 1.
- **Entradas inválidas:** o site mostra uma mensagem de erro e limpa os destaques e o gráfico.

## Como o HTML e o JavaScript se conectam

1. O `index.html` deixa uma caixa vazia: `<table id="tabelaZ"></table>`.
2. O `script.js` calcula as probabilidades (função `cdfNormal`) e guarda tudo na lista `VALORES`.
3. A função `montarTabela()` monta o HTML das células e o coloca na caixa com `innerHTML`. O `document.getElementById("tabelaZ")` é o que liga os dois arquivos.
4. Ao digitar, o JavaScript procura a célula na lista, marca com uma classe (`hl-celula`) e o `style.css` define o visual dessa classe.
5. O gráfico segue a mesma ideia: o JavaScript escreve a curva dentro do `<svg id="grafico">`.

## Como os valores são calculados

Os valores da tabela vêm da fórmula da função de distribuição acumulada normal, calculada por série de Taylor, e são arredondados em 4 casas, como numa tabela impressa. Os resultados conferem com a tabela Z padrão (por exemplo, 1,00 → 0,8413; 1,96 → 0,9750; 2,33 → 0,9901).