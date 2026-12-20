// ===== Cálculo da distribuição normal padrão =====

// Φ(z) = P(Z ≤ z), via série de Taylor (precisa e convergente para |z| ≤ 4)
function cdfNormal(z) {
  if (z === 0) return 0.5;
  const phi = Math.exp(-(z * z) / 2) / Math.sqrt(2 * Math.PI);
  let termo = z;
  let soma = z;
  for (let k = 1; k < 200; k++) {
    termo *= (z * z) / (2 * k + 1);
    soma += termo;
    if (Math.abs(termo) < 1e-16) break;
  }
  return 0.5 + phi * soma;
}

// ===== Construção dos dados da tabela =====

const LINHAS = 40; // z de 0,0 até 3,9
const COLUNAS = 10; // segundo decimal 0,00 até 0,09

// Valores da tabela arredondados em 4 casas, como numa tabela impressa
const VALORES = [];
for (let r = 0; r < LINHAS; r++) {
  const linha = [];
  for (let c = 0; c < COLUNAS; c++) {
    const z = (r * 10 + c) / 100;
    linha.push(Math.round(cdfNormal(z) * 10000) / 10000);
  }
  VALORES.push(linha);
}

// ===== Funções de busca =====

function parseNumero(texto) {
  const limpo = String(texto).trim().replace(/\s/g, "").replace(",", ".");
  if (limpo === "" || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(limpo)) return NaN;
  return parseFloat(limpo);
}

function parseProbabilidade(texto) {
  let t = String(texto).trim();
  const temPercent = t.includes("%");
  t = t.replace("%", "");
  const n = parseNumero(t);
  if (Number.isNaN(n)) return NaN;
  if (temPercent) return n / 100;
  return n > 1 ? n / 100 : n;
}

// Z -> probabilidade (usa a célula da tabela para |z|)
function buscarPorZ(z) {
  const absZ = Math.abs(z);
  const n = Math.round(absZ * 100);
  if (n >= LINHAS * 10) {
    return { foraDaTabela: true, z };
  }
  const linha = Math.floor(n / 10);
  const coluna = n % 10;
  const valorTabela = VALORES[linha][coluna];
  const zUsado = n / 100;
  return {
    foraDaTabela: false,
    linha,
    coluna,
    zUsado,
    negativo: z < 0,
    arredondado: Math.abs(absZ - zUsado) > 1e-9,
    valorTabela,
    probabilidade: z < 0 ? 1 - valorTabela : valorTabela,
  };
}

// Probabilidade -> Z (célula mais próxima; empates retornam várias células)
function buscarPorProbabilidade(p) {
  const negativo = p < 0.5;
  const alvo = negativo ? 1 - p : p; // a tabela só tem a metade positiva

  let melhorDist = Infinity;
  let melhores = [];
  for (let r = 0; r < LINHAS; r++) {
    for (let c = 0; c < COLUNAS; c++) {
      const dist = Math.abs(VALORES[r][c] - alvo);
      if (dist < melhorDist - 1e-9) {
        melhorDist = dist;
        melhores = [{ linha: r, coluna: c }];
      } else if (Math.abs(dist - melhorDist) <= 1e-9) {
        melhores.push({ linha: r, coluna: c });
      }
    }
  }

  const todas = melhores.map(({ linha, coluna }) => ({
    linha,
    coluna,
    z: (linha * 10 + coluna) / 100,
    valorTabela: VALORES[linha][coluna],
  }));

  // Em caso de empate, fica o maior z (convenção: arredondar para cima)
  const escolhida = todas[todas.length - 1];
  const empateCom = todas.slice(0, -1);

  return { negativo, alvo, celulas: [escolhida], empateCom };
}

// ===== Formatação =====

function fmtZ(z) {
  return z.toFixed(2).replace(".", ",");
}

function fmtP(p) {
  return p.toFixed(4).replace(".", ",");
}

function fmtPercent(p) {
  return (p * 100).toFixed(2).replace(".", ",") + "%";
}

// ===== Interface (só roda no navegador) =====

if (typeof document !== "undefined") {
  const tabela = document.getElementById("tabelaZ");
  const inputZ = document.getElementById("inputZ");
  const inputP = document.getElementById("inputP");
  const resZ = document.getElementById("resultadoZ");
  const resP = document.getElementById("resultadoP");
  const scrollBox = document.querySelector(".tabela-scroll");

  function montarTabela() {
    let html = "<thead><tr><th>z</th>";
    for (let c = 0; c < COLUNAS; c++) {
      html += `<th data-col="${c}">${fmtZ(c / 100)}</th>`;
    }
    html += "</tr></thead><tbody>";
    for (let r = 0; r < LINHAS; r++) {
      html += `<tr><th data-row="${r}">${(r / 10).toFixed(1).replace(".", ",")}</th>`;
      for (let c = 0; c < COLUNAS; c++) {
        html += `<td data-row="${r}" data-col="${c}">${fmtP(VALORES[r][c])}</td>`;
      }
      html += "</tr>";
    }
    html += "</tbody>";
    tabela.innerHTML = html;
  }

  function limparDestaques() {
    tabela
      .querySelectorAll(".hl-linha, .hl-coluna, .hl-celula, .hl-cabecalho")
      .forEach((el) =>
        el.classList.remove("hl-linha", "hl-coluna", "hl-celula", "hl-cabecalho")
      );
  }

  // celulas: [{linha, coluna}, ...]
  function destacar(celulas) {
    limparDestaques();
    celulas.forEach(({ linha, coluna }) => {
      tabela
        .querySelectorAll(`td[data-row="${linha}"]`)
        .forEach((td) => td.classList.add("hl-linha"));
      tabela
        .querySelectorAll(`td[data-col="${coluna}"]`)
        .forEach((td) => td.classList.add("hl-coluna"));
      tabela
        .querySelector(`th[data-row="${linha}"]`)
        .classList.add("hl-cabecalho");
      tabela
        .querySelector(`th[data-col="${coluna}"]`)
        .classList.add("hl-cabecalho");
      tabela
        .querySelector(`td[data-row="${linha}"][data-col="${coluna}"]`)
        .classList.add("hl-celula");
    });
    rolarAte(celulas[0]);
  }

  // Rola só a caixa da tabela (não a página inteira)
  function rolarAte({ linha, coluna }) {
    const td = tabela.querySelector(
      `td[data-row="${linha}"][data-col="${coluna}"]`
    );
    const caixa = scrollBox.getBoundingClientRect();
    const cel = td.getBoundingClientRect();
    scrollBox.scrollTo({
      top:
        cel.top - caixa.top + scrollBox.scrollTop -
        scrollBox.clientHeight / 2 + cel.height / 2,
      left:
        cel.left - caixa.left + scrollBox.scrollLeft -
        scrollBox.clientWidth / 2 + cel.width / 2,
      behavior: "smooth",
    });
  }

  // ===== Gráfico da curva normal (SVG) =====
  // Converte valores de z e de altura para posições na tela (SVG)
  const G = { esq: 30, dir: 570, base: 210, topo: 20, zMax: 4 };
  const alturaMax = 1 / Math.sqrt(2 * Math.PI); // altura da curva em z = 0

  function xDe(z) {
    return G.esq + ((z + G.zMax) / (2 * G.zMax)) * (G.dir - G.esq);
  }
  function yDe(z) {
    const altura = Math.exp(-(z * z) / 2) / Math.sqrt(2 * Math.PI);
    return G.base - (altura / alturaMax) * (G.base - G.topo);
  }

  // Lista de pontos "x,y" da curva entre dois valores de z
  function pontosCurva(de, ate) {
    const pontos = [];
    for (let z = de; z <= ate + 1e-9; z += 0.05) {
      pontos.push(`${xDe(z).toFixed(1)},${yDe(z).toFixed(1)}`);
    }
    return pontos;
  }

  // z = null desenha só a curva; com z, pinta a área à esquerda dele
  function desenharGrafico(z) {
    const svg = document.getElementById("grafico");
    const legenda = document.getElementById("legendaGrafico");

    let svgHtml = "";

    if (z !== null) {
      const zc = Math.max(-G.zMax, Math.min(G.zMax, z)); // limita ao gráfico
      const area = pontosCurva(-G.zMax, zc);
      area.push(`${xDe(zc).toFixed(1)},${G.base}`, `${xDe(-G.zMax)},${G.base}`);
      svgHtml += `<polygon class="area" points="${area.join(" ")}"/>`;
      svgHtml += `<line class="linha-z" x1="${xDe(zc)}" y1="${yDe(zc)}" x2="${xDe(zc)}" y2="${G.base}"/>`;
    }

    svgHtml += `<polyline class="curva" points="${pontosCurva(-G.zMax, G.zMax).join(" ")}"/>`;
    svgHtml += `<line class="eixo" x1="${G.esq}" y1="${G.base}" x2="${G.dir}" y2="${G.base}"/>`;
    for (let t = -3; t <= 3; t++) {
      svgHtml += `<text class="marca" x="${xDe(t)}" y="${G.base + 20}">${t}</text>`;
    }
    svg.innerHTML = svgHtml;

    if (z === null) {
      legenda.textContent = "Digite um valor para ver a área pintada.";
    } else {
      const p = cdfNormal(z);
      legenda.innerHTML =
        `Área pintada = P(Z ≤ ${fmtZ(z)}) ≈ <strong>${fmtPercent(p)}</strong> ` +
        `da área total sob a curva.`;
    }
  }

  function mostrar(el, html, erro = false) {
    el.innerHTML = html;
    el.classList.toggle("erro", erro);
    if (erro) {
      limparDestaques();
      desenharGrafico(null);
    }
  }

  function aoDigitarZ() {
    const texto = inputZ.value;
    if (texto.trim() === "") {
      mostrar(resZ, "Digite um valor de Z.");
      limparDestaques();
      desenharGrafico(null);
      return;
    }
    const z = parseNumero(texto);
    if (Number.isNaN(z)) {
      mostrar(resZ, "Valor inválido. Use números como 1,35 ou -0,5.", true);
      return;
    }
    const r = buscarPorZ(z);
    if (r.foraDaTabela) {
      mostrar(
        resZ,
        `<strong>≈ ${z < 0 ? "0,0000" : "1,0000"}</strong><small>|z| ≥ 4,00 está fora da tabela: a probabilidade é praticamente ${z < 0 ? "0" : "1"}.</small>`
      );
      limparDestaques();
      desenharGrafico(z);
      return;
    }
    let detalhe = `Linha ${(r.linha / 10).toFixed(1).replace(".", ",")} × coluna ${fmtZ(r.coluna / 100)}`;
    if (r.arredondado) detalhe += ` (z arredondado para ${fmtZ(r.zUsado)})`;
    if (r.negativo)
      detalhe += `<br>Z negativo: 1 − ${fmtP(r.valorTabela)} = ${fmtP(r.probabilidade)}`;
    mostrar(
      resZ,
      `<strong>P(Z ≤ ${fmtZ(r.negativo ? -r.zUsado : r.zUsado)}) = ${fmtP(r.probabilidade)}</strong>` +
        `<small>${fmtPercent(r.probabilidade)} · ${detalhe}</small>`
    );
    destacar([{ linha: r.linha, coluna: r.coluna }]);
    desenharGrafico(r.negativo ? -r.zUsado : r.zUsado);
  }

  function aoDigitarP() {
    const texto = inputP.value;
    if (texto.trim() === "") {
      mostrar(resP, "Digite uma probabilidade.");
      limparDestaques();
      desenharGrafico(null);
      return;
    }
    const p = parseProbabilidade(texto);
    if (Number.isNaN(p)) {
      mostrar(resP, "Valor inválido. Use algo como 95%, 95 ou 0,95.", true);
      return;
    }
    if (p <= 0 || p >= 1) {
      mostrar(
        resP,
        "Informe uma probabilidade entre 0 e 100% (exclusive).",
        true
      );
      return;
    }

    const r = buscarPorProbabilidade(p);
    const sinal = r.negativo ? -1 : 1;
    const zs = r.celulas.map((c) => sinal * c.z);

    const principal = `z ≈ ${fmtZ(zs[0])}`;
    let extra = "";
    if (r.empateCom.length > 0) {
      const outros = r.empateCom
        .map((c) => `${fmtZ(sinal * c.z)} (${fmtP(c.valorTabela)})`)
        .join(", ");
      extra = `<small>Empate com z = ${outros}; foi adotado o de maior valor absoluto.</small>`;
    }

    const c0 = r.celulas[0];
    let detalhe = `Valor mais próximo na tabela: ${fmtP(c0.valorTabela)}`;
    detalhe += ` · linha ${(c0.linha / 10).toFixed(1).replace(".", ",")} × coluna ${fmtZ(c0.coluna / 100)}`;
    if (r.negativo)
      detalhe += `<br>Probabilidade < 50%: procurado ${fmtP(r.alvo)} (1 − ${fmtP(p)}) e o sinal de z foi invertido.`;

    mostrar(resP, `<strong>${principal}</strong>${extra}<small>${detalhe}</small>`);
    destacar(r.celulas);
    desenharGrafico(zs[0]);
  }

  montarTabela();
  desenharGrafico(null);
  inputZ.addEventListener("input", aoDigitarZ);
  inputP.addEventListener("input", aoDigitarP);
}

// Exportação para testes em Node
if (typeof module !== "undefined") {
  module.exports = {
    cdfNormal,
    VALORES,
    parseNumero,
    parseProbabilidade,
    buscarPorZ,
    buscarPorProbabilidade,
  };
}