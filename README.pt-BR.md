<!--
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: README.pt-BR.md
    Description: Installation, calculator reference and development guide in Brazilian Portuguese.
    Author: Miguel Nischor <miguel@nischor.com.br>

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.
-->

# Valora – Calculadora Empresarial

[English](README.md) · **Português (Brasil)** · [Español](README.es-ES.md)

Uma extensão do Chrome (Manifest V3), escrita em TypeScript, com calculadoras de negócios para retorno
sobre o investimento, margens e preços, liquidez, endividamento, análise de investimentos e
financiamentos. Tudo é calculado no seu dispositivo.

## Recursos

- **Disponibilidade das calculadoras** — As 93 calculadoras gerais estão disponíveis nos 31 idiomas. Para habilitar as 13 calculadoras brasileiras de mercado, folha e impostos, selecione **Português (Brasil)** nas configurações ou use o modo automático com o Chrome em `pt-BR`. Escolher BRL por si só não as habilita. Se a calculadora aberta ficar indisponível ao trocar de idioma, o popup volta ao ROI e preserva os rascunhos e cenários salvos.
- **Créditos do projeto** — O botão de informações ao lado das configurações mostra a versão instalada, o autor, a licença e o link do GitHub. Use Esc ou Voltar para retornar.

- **106 calculadoras em nove grupos**, cada uma com a fórmula exibida abaixo dos resultados:
  A tabela lista as 35 originais. Veja [50 calculadoras adicionais](#50-calculadoras-adicionais) · [6 — Folha CLT no Brasil](#folha-clt-no-brasil) · [15 — Estatística](#estatística).

    | Grupo                                 | Calculadoras                                                                                                                                                                                                                                     |
    | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
    | Retornos                              | ROI · CAGR · ROE e ROA (com o multiplicador de patrimônio)                                                                                                                                                                                       |
    | Rentabilidade e preços                | Margem e markup · Preço para uma margem desejada · Preço de venda com impostos e comissão · Ponto de equilíbrio                                                                                                                                  |
    | Liquidez e solvência                  | Liquidez corrente, seca e imediata e capital de giro · Ciclo de conversão de caixa · Endividamento                                                                                                                                               |
    | Análise contábil                      | Margens da DRE · DuPont (3 e 5 etapas) · Modelo Fleuriet · Z-score de Altman · Alavancagem operacional e financeira · Depreciação                                                                                                                |
    | Investimento e financiamento          | VPL, TIR, índice de lucratividade e payback (simples e descontado) · Valor futuro · Parcela de financiamento · WACC (CAPM) · EVA · Fluxo de caixa livre (FCFF, FCFE) · Preço e duração de títulos · Conversão de taxas e taxa real · SAC x Price |
    | Taxa básica de juros e câmbio         | Aplicação atrelada à taxa básica · Dólar x taxa básica, para a moeda escolhida                                                                                                                                                                   |
    | Taxa básica e dólar (Brasil)          | Renda fixa atrelada à Selic · Poupança x Selic · Compra de dólares · Dólar x Selic · Retorno real (CDI e IPCA)                                                                                                                                   |
    | Brasil: folha de pagamento e impostos | Custo de funcionário (CLT) · Imposto do Simples Nacional                                                                                                                                                                                         |

- **Números do jeito que você digita** – `1,234.56`, `1.234,56`, `1 234,56`, `R$ 1.500`, `12,5%` e
  `(300)` para −300 são todos entendidos, e casos ambíguos como `1.234` são resolvidos pelo idioma ativo (`src/core/parse.ts`).
- **Taxas básicas de juros e cotações do dólar do banco central da sua moeda** (opcional, desativado por padrão) – ative as
  _taxas ao vivo_ e os campos de taxa das calculadoras de mercado se preenchem sozinhos, com dados do Banco Central
  do Brasil, do BCE, do Fed, do Banco da Inglaterra, do Banco do Canadá, do Banco Nacional da Polônia e de outros
  (o BIS e as taxas de referência do BCE cobrem os países cujo banco central não tem feed público). O Chrome pede
  autorização só para os hosts do mercado que você usa. Veja [Taxas ao vivo](#taxas-ao-vivo).
- **Cronogramas, análise "e se" e cenários salvos** – o botão **Mais** mostra o resultado de financiamento, depreciação,
  investimento e poupança período a período, com um gráfico; mostra como o resultado muda quando uma entrada varia
  ±10 % e ±20 %; e guarda cenários nomeados lado a lado. Tabelas e comparações podem ser exportadas em CSV para uma
  planilha. Veja [Cronogramas, "e se" e cenários](#cronogramas-e-se-e-cenários).
- **Indicadores coloridos** – resultados com uma leitura consagrada aparecem em vermelho (ruim), na cor normal
  (neutro) ou em verde (bom), com uma pequena marca ▼ ● ▲ para que a cor não seja o único sinal. Passe o mouse
  sobre o valor para ver como ele se lê, a regra por trás e uma legenda. Veja
  [Classificação dos indicadores](#classificação-dos-indicadores).
- **Resultados honestos** – o que não pode ser calculado (divisor zero, uma TIR que não existe, um
  payback que nunca é atingido) aparece como _Indefinido_, em vez de `NaN`, `Infinity` ou um número
  inventado. Os campos usados como divisor rejeitam zero logo na entrada.
- **Convenções exatas** – ROI, margem e markup são coisas diferentes e são identificados como tais;
  percentuais são digitados como percentuais e armazenados como frações; o ponto de equilíbrio é
  arredondado para cima em unidades inteiras, sem ruído de ponto flutuante.
- **Opções de exibição** – 30 moedas (ou nenhuma), de 0 a 4 casas decimais para percentuais e índices, e
  um símbolo de moeda que segue o seu idioma.
- **Copiar resultados** – copia o nome da calculadora, os seus dados e os resultados como texto simples.
- **Exemplo / Limpar** – preencha uma calculadora com valores de exemplo para ver como funciona, ou
  limpe-a.
- **Lembra o que você digitou** (opcional, ativado por padrão) – fica apenas na memória do navegador e é
  apagado quando o Chrome fecha. Veja [Privacidade](#privacidade).
- **Popup espaçoso**, que usa os 640 × 400 px completos que um popup de extensão pode ter.
- **Localizado em 31 idiomas**, do inglês e do português do Brasil ao hindi, ao árabe (da direita para a
  esquerda), ao japonês e ao hauçá. O idioma segue o navegador por padrão e pode ser trocado nas
  configurações. As traduções são contextuais: a Selic brasileira vira a taxa básica de juros do principal
  mercado de cada idioma (_taux directeur_, _Leitzins_, repo rate, 政策金利 …). Veja
  [Localização](#localização) e [`docs/localization.md`](docs/localization.md) (em inglês).
- **Tema claro / escuro**, acessível pelo teclado, sem análises de uso e sem acesso à rede, a menos que
  você ative as taxas ao vivo.
- Abra o popup com `Ctrl+Shift+K` (`Command+Shift+K` no macOS); altere o atalho em
  `chrome://extensions/shortcuts`.

## Estatística

Selecione uma das 15 calculadoras de **Estatística** e clique em **Exemplo**. Cole até 120 observações por lista, uma por linha ou separadas por ponto e vírgula. Por exemplo, `2,5; 4; 4; 5,5` tem média, mediana e moda iguais a 4. Em análises pareadas, a posição de cada elemento liga as duas listas.

Em **Mais → Tabela**, consulte e exporte as frequências, os resíduos da regressão ou a série suavizada, conforme a calculadora. Os campos com % usam percentuais (95 para 95%). As probabilidades, as proporções e o coeficiente de variação são frações (0,25 equivale a 25%).

| Calculadora | Resultados | Fórmulas |
| --- | --- | --- |
| Resumo e frequências | Média · Mediana · Moda única · Observações · Soma · Mínimo · Máximo · Amplitude | $`\bar{x}=\frac{\sum x}{n},\quad Q_2=P_{50},\quad f_i=\frac{n_i}{n},\quad R=\max-\min`$ |
| Variância e desvio padrão | Desvio padrão (σ) · Variância (σ²) · Desvio padrão amostral · Variância amostral · Coeficiente de variação · Desvio absoluto mediano | $`S=\sum(x-\bar{x})^2,\quad \sigma^2=\frac{S}{n},\quad s^2=\frac{S}{n-1},\quad \mathrm{CV}=\frac{\sigma}{\bar{x}},\quad \mathrm{MAD}=P_{50}(\lvert x-Q_2\rvert)`$ |
| Percentis, quartis e valores atípicos | Valor do percentil · 1º quartil · Mediana · 3º quartil · Amplitude interquartil · Limite inferior · Limite superior · Valores atípicos | $`h=1+(n-1)p,\quad \mathrm{IQR}=Q_3-Q_1,\quad [Q_1-1.5\,\mathrm{IQR},\ Q_3+1.5\,\mathrm{IQR}]`$ |
| Média ponderada | Média ponderada · Soma dos pesos · Variância (σ²) · Desvio padrão (σ) | $`\mu=\frac{\sum wx}{\sum w},\quad \sigma^2=\frac{\sum w(x-\mu)^2}{\sum w}`$ |
| Médias geométrica, harmônica e quadrática | Média geométrica · Média harmônica · Média quadrática · Média | $`G=\exp\left(\frac{\sum\ln x}{n}\right),\quad H=\frac{n}{\sum(1/x)},\quad \mathrm{RMS}=\sqrt{\frac{\sum x^2}{n}}`$ |
| Assimetria e curtose | Assimetria · Excesso de curtose · Assimetria ajustada · Excesso ajustado | $`z=\frac{x-\bar{x}}{\sigma},\quad g_1=\frac{\sum z^3}{n},\quad g_2=\frac{\sum z^4}{n}-3,\quad G_1=\frac{g_1\sqrt{n(n-1)}}{n-2},\quad G_2=\frac{(n-1)[(n+1)g_2+6]}{(n-2)(n-3)}`$ |
| Correlação e covariância | Correlação de Pearson · Correlação de Spearman · Covariância populacional · Covariância amostral · Determinação (R²) | $`S_{xy}=\sum(x-\bar{x})(y-\bar{y}),\quad r=\frac{S_{xy}}{\sqrt{S_{xx}S_{yy}}},\quad \rho=r(\operatorname{rank} X,\operatorname{rank} Y)`$ |
| Regressão linear simples | Y estimado · Inclinação · Intercepto · Determinação (R²) · Soma dos erros quadráticos · Raiz do erro quadrático médio | $`\hat{y}=a+bx,\quad b=\frac{S_{xy}}{S_{xx}},\quad a=\bar{y}-b\bar{x},\quad \mathrm{SSE}=\sum(y-\hat{y})^2,\quad \mathrm{RMSE}=\sqrt{\frac{\mathrm{SSE}}{n}}`$ |
| Distribuição normal e escore Z | Escore Z · P(X ≤ x) · P(X ≥ x) · Probabilidade bilateral · Densidade f(x) | $`z=\frac{x-\mu}{\sigma},\quad P(X\leq x)=\Phi(z),\quad f(x)=\frac{\exp(-z^2/2)}{\sigma\sqrt{2\pi}}`$ |
| Distribuição binomial | P(X = k) · P(X ≤ k) · P(X ≥ k) · Média · Variância (σ²) · Desvio padrão (σ) | $`P(X=k)=\binom{n}{k}p^k(1-p)^{n-k},\quad \mu=np,\quad \sigma^2=np(1-p)`$ |
| Distribuição de Poisson | P(X = k) · P(X ≤ k) · P(X ≥ k) · Média · Variância (σ²) · Desvio padrão (σ) | $`P(X=k)=\frac{\exp(-\lambda)\lambda^k}{k!},\quad \mu=\sigma^2=\lambda`$ |
| Teste t e intervalo da média | Média · Erro padrão · Limite inferior · Limite superior · Estatística t · Graus de liberdade · Valor-p bilateral · t crítico | $`\mathrm{SE}=\frac{s}{\sqrt{n}},\quad t=\frac{\bar{x}-\mu_0}{\mathrm{SE}},\quad \mathrm{IC}=\bar{x}\pm t^*\mathrm{SE},\quad p=2P(T\geq\lvert t\rvert)`$ |
| Intervalo de Wilson para proporção | Proporção observada · Limite inferior · Limite superior · Z crítico | $`\hat{p}=\frac{k}{n},\quad \mathrm{IC}=\frac{\hat{p}+z^2/(2n)\pm z\sqrt{\hat{p}(1-\hat{p})/n+z^2/(4n^2)}}{1+z^2/n}`$ |
| Tamanho da amostra para proporção | Amostra mínima · População ilimitada · Z crítico | $`n_0=\frac{z^2p(1-p)}{e^2},\quad n=\left\lceil\frac{Nn_0}{N+n_0-1}\right\rceil,\quad N=0\Rightarrow\lceil n_0\rceil`$ |
| Média móvel e suavização exponencial | Média móvel · Suavização exponencial | $`\mathrm{MA}_t=\frac{\sum_{i=0}^{m-1}x_{t-i}}{m},\quad S_1=x_1,\quad S_t=\alpha x_t+(1-\alpha)S_{t-1}`$ |

A variância populacional divide por n e a amostral por n−1. A moda só é exibida se houver um único valor mais frequente e repetido. Dados constantes impedem a correlação e o teste t. A regressão exige variação em X. A binomial aceita até 10.000 tentativas. Em Poisson, λ e k vão de 0 a 10.000. A confiança máxima é 99,99%. A estimativa do tamanho amostral usa aproximação normal e arredonda para cima após a correção para população finita.

Referências · [R — quantis](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html) · [NIST — Student t](https://itl.nist.gov/div898/handbook/eda/section3/eda352.htm) · [NIST — Wilson](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm)

[statistics.ts](src/core/statistics.ts) · [distributions.ts](src/core/distributions.ts) · [statistics.test.ts](tests/statistics.test.ts)

## Folha CLT no Brasil

As seis calculadoras usam reais (BRL). As estimativas mensais de 2026 consideram um vínculo CLT comum, salário fixo integralmente tributável e um pagamento no mês. Não incluem pensão alimentícia, múltiplos vínculos, médias de variáveis ou regras especiais de convenção coletiva.

- **Salário líquido · CLT 2026** — O FGTS de 8% é depósito do empregador. Os outros descontos reduzem o líquido sem alterar as bases fiscais.
- **INSS do empregado · 2026** — Aplica 7,5%, 9%, 12% e 14% por faixa até R$ 8.475,55, truncando cada parcela em duas casas decimais. Contribuição máxima de R$ 988,07.
- **IRRF mensal · 2026** — Usa a maior dedução entre R$ 607,20 e INSS + R$ 189,59 por dependente, limitada ao salário. A redução considera o bruto e zera o imposto até R$ 5.000. Acima desse valor, diminui até R$ 7.350. Retenções de até R$ 10 são dispensadas.
- **13º salário proporcional · CLT** — Salário × meses computáveis ÷ 12. Conte meses com pelo menos 15 dias de serviço. Valor bruto.
- **Férias · CLT** — Salário ÷ 30 × dias de férias, mais o terço constitucional. Valor bruto sem venda de dias.
- **Horas extras · CLT** — Salário ÷ divisor mensal × (1 + adicional) × horas decimais. Ajuste o divisor à jornada. O adicional começa em 50%. Total bruto sem reflexos.

Com salário bruto de R$ 6.000, um dependente e R$ 150 de outros descontos, o exemplo resulta em R$ 641,50 de INSS, R$ 332,97 de IRRF e **R$ 4.875,53 líquidos**.

Fontes oficiais · [INSS](https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal/tabela-de-contribuicao-mensal) · [eSocial](https://www.gov.br/esocial/pt-br/empresas/perguntas-frequentes/historico-de-perguntas-frequentes) · [Receita Federal](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026) · [Lei 9.430, art. 67](https://planalto.gov.br/ccivil_03/leis/l9430compilada.htm) · [FGTS](https://www.fgts.gov.br/Paginas/subpaginas/recolhimento-empregado.aspx) · [Ministério do Trabalho](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/perguntas-frequentes) · [13º](https://www.gov.br/esocial/pt-br/centrais-de-conteudo/legislacao/empresas/sei_me-11826535-nota-tecnica.pdf) · [Férias](https://portalfat.trabalho.gov.br/programas-e-acoes-2/programa-de-protecao-do-emprego-ppe/perguntas-frequentes/ferias-anuais-e-coletivas/)

[src/core/payroll.ts](src/core/payroll.ts) · [tests/payroll.test.ts](tests/payroll.test.ts)

## 50 calculadoras adicionais

Escolha uma calculadora e clique em **Exemplo** para testá-la. As letras das fórmulas seguem a ordem dos campos. Digite 10 para 10%. Use a mesma moeda e o mesmo período em todos os valores.

Os pagamentos anuais ocorrem no fim do ano, salvo indicação em contrário. As perpetuidades começam em um ano. O EV soma o valor de mercado das ações e a dívida financeira e subtrai o caixa. O EBITDA soma EBIT, depreciação e amortização. O giro de fornecedores usa o custo das vendas como aproximação das compras.

Definições · [src/core/metrics.ts](src/core/metrics.ts) · [tests/metrics.test.ts](tests/metrics.test.ts)

### Investimento e financiamento

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Juros simples | Valor inicial · Taxa de juros anual · Anos | $`A \times B \times C`$ |
| Valor presente de pagamento único | Valor futuro · Taxa de juros anual · Anos | $`A \div (1 + B)^C`$ |
| VP de depósitos no fim do ano | Pagamento anual · Taxa de juros anual · Anos | $`A \times [1 - (1 + B)^{-C}] \div B \quad B = 0 \rightarrow A \times C`$ |
| VP de depósitos no início do ano | Pagamento anual · Taxa de juros anual · Anos | $`A \times (1 + B) \times [1 - (1 + B)^{-C}] \div B \quad B = 0 \rightarrow A \times C`$ |
| VF de depósitos no início do ano | Pagamento anual · Taxa de juros anual · Anos | $`A \times (1 + B) \times [(1 + B)^C - 1] \div B \quad B = 0 \rightarrow A \times C`$ |
| Depósito anual para atingir uma meta | Valor futuro · Taxa de juros anual · Anos | $`A \times B \div [(1 + B)^C - 1] \quad B = 0 \rightarrow A \div C`$ |
| Recuperação anual de capital | Valor inicial · Taxa de juros anual · Anos | $`A \times B \div [1 - (1 + B)^{-C}] \quad B = 0 \rightarrow A \div C`$ |
| Perpetuidade constante | Pagamento anual · Taxa de juros anual | $`A \div B`$ |
| Perpetuidade crescente | Pagamento anual · Taxa de juros anual · Crescimento anual do pagamento | $`A \div (B - C), B > C`$ |
| Tempo para dobrar (anos) | Taxa de juros anual | $`\ln(2) \div \ln(1 + A)`$ |

### Retornos

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Valor da empresa (EV) | Valor de mercado das ações · Dívida financeira · Caixa e equivalentes | $`A + B - C`$ |
| EV / EBITDA | Valor de mercado das ações · Dívida financeira · Caixa e equivalentes · EBIT · Depreciação e amortização | $`(A + B - C) \div (D + E)`$ |
| EV / Receita | Valor de mercado das ações · Dívida financeira · Caixa e equivalentes · Receita líquida | $`(A + B - C) \div D`$ |
| Preço / Lucro | Valor de mercado das ações · Lucro líquido | $`A \div B`$ |
| Preço / Valor patrimonial | Valor de mercado das ações · Patrimônio líquido | $`A \div B`$ |
| Preço / Receita | Valor de mercado das ações · Receita líquida | $`A \div B`$ |
| Rendimento do FCFE | Fluxo de caixa livre do acionista (FCFE) · Valor de mercado das ações | $`A \div B`$ |
| FCFF sobre EV | Fluxo de caixa livre da empresa (FCFF) · Valor de mercado das ações · Dívida financeira · Caixa e equivalentes | $`A \div (B + C - D)`$ |
| Lucro residual do acionista | Lucro líquido · Patrimônio líquido · Custo do capital próprio (Ke) | $`A - B \times C`$ |
| Retorno sobre capital empregado | EBIT · Ativo total · Passivo circulante | $`A \div (B - C)`$ |

### Liquidez e solvência

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Dívida líquida | Dívida financeira · Caixa e equivalentes | $`A - B`$ |
| Dívida líquida / EBITDA | Dívida financeira · Caixa e equivalentes · EBIT · Depreciação e amortização | $`(A - B) \div (C + D)`$ |
| Dívida financeira / Ativos | Dívida financeira · Ativo total | $`A \div B`$ |
| Autonomia financeira | Patrimônio líquido · Ativo total | $`A \div B`$ |
| Parcela circulante do passivo | Passivo circulante · Passivo total | $`A \div B`$ |
| Cobertura do ativo não circulante | Fundos permanentes · Ativo não circulante | $`A \div B`$ |
| Caixa / Dívida financeira | Caixa e equivalentes · Dívida financeira | $`A \div B`$ |
| Capital de giro / Receita | Capital de giro · Receita líquida | $`A \div B`$ |
| Intervalo defensivo (dias) | Caixa e equivalentes · Contas a receber · Dias no período · Custo das vendas (CMV) · Despesas operacionais | $`(A + B) \times C \div (D + E)`$ |
| Duração do caixa (dias) | Caixa e equivalentes · Dias no período · Despesas operacionais | $`A \times B \div C`$ |

### Análise contábil

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Giro de recebíveis | Receita líquida · Contas a receber médias | $`A \div B`$ |
| Giro de fornecedores (CMV) | Custo das vendas (CMV) · Contas a pagar médias | $`A \div B`$ |
| Ciclo operacional (dias) | Estoque médio · Custo das vendas (CMV) · Contas a receber médias · Receita líquida · Dias no período | $`(A \div B + C \div D) \times E`$ |
| Retorno da margem bruta sobre estoque | Receita líquida · Custo das vendas (CMV) · Estoque médio | $`(A - B) \div C`$ |
| Giro do capital investido | Receita líquida · Capital investido | $`A \div B`$ |
| Giro do patrimônio líquido | Receita líquida · Patrimônio líquido | $`A \div B`$ |
| Intensidade de CapEx | Investimento (CapEx) · Receita líquida | $`A \div B`$ |
| Taxa de reinvestimento líquido | Investimento (CapEx) · Depreciação e amortização · Δ Capital de giro · NOPAT | $`(A - B + C) \div D`$ |
| Lucros retidos / Ativos | Lucros acumulados · Ativo total | $`A \div B`$ |
| Economia fiscal dos juros | Despesa com juros · Alíquota de IR | $`A \times B`$ |

### Rentabilidade e preços

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Margem de contribuição total | Unidades vendidas · Preço de venda · Custo variável por unidade | $`A \times (B - C)`$ |
| Lucro operacional por volume | Unidades vendidas · Preço de venda · Custo variável por unidade · Custos fixos | $`A \times (B - C) - D`$ |
| Margem de segurança | Receita líquida · Custos variáveis · Custos fixos | $`1 - C \div (A - B)`$ |
| Preço unitário para lucro-alvo | Lucro desejado · Custos fixos · Unidades vendidas · Custo variável por unidade | $`(A + B) \div C + D`$ |
| Custo máximo para margem-alvo | Preço de venda · Margem desejada · Comissão sobre o preço de venda · Impostos sobre o preço de venda | $`A \times (1 - B - C - D)`$ |
| Limite de custos fixos para lucro-alvo | Receita líquida · Custos variáveis · Lucro desejado | $`A - B - C`$ |
| Valor da comissão de vendas | Unidades vendidas · Preço de venda · Comissão sobre o preço de venda | $`A \times B \times C`$ |
| Receita unitária após impostos e comissão | Preço de venda · Impostos sobre o preço de venda · Comissão sobre o preço de venda | $`A \times (1 - B - C)`$ |
| Custo unitário com custos fixos | Custo variável por unidade · Custos fixos · Unidades vendidas | $`A + B \div C`$ |
| Margem de FCFF | Fluxo de caixa livre da empresa (FCFF) · Receita líquida | $`A \div B`$ |

## Instalação (a partir do código-fonte)

A extensão requer Chrome 116 ou superior. Para desenvolvimento, use Node.js 24 e npm.
Vitest 5 (package-lock.json) — Node.js `^22.12.0 || ^24.0.0 || >=26.0.0`.

```bash
npm ci
npm run build
```

Depois abra `chrome://extensions`, ative o **Modo do desenvolvedor**, clique em **Carregar sem
compactação** e selecione a pasta `dist/`.

## Desenvolvimento

| Comando             | Finalidade                                                            |
| ------------------- | --------------------------------------------------------------------- |
| `npm run build`     | Build de produção em `dist/`: JS, HTML, CSS e JSON minificados        |
| `npm run package`   | Compila, verifica e compacta em `release/valora-<versão>.zip`         |
| `npm run watch`     | Recompila a cada alteração (sem minificar, com source maps embutidos) |
| `npm run typecheck` | Executa `tsc --noEmit` em modo estrito                                |
| `npm test`          | Executa os testes unitários (Vitest)                                  |
| `npm run test:e2e`  | Compila e executa os testes de navegador no Chrome (Playwright)       |
| `npm run icons`     | Regenera `public/icons/*.png` (gerador sem dependências)              |
| `npm run check`     | Verificação de tipos, testes e build                                  |

Depois de recompilar, clique no botão de recarregar no cartão da extensão em `chrome://extensions`.

Os testes de navegador (`e2e/`) controlam o popup compilado no Chrome instalado na máquina, então nada precisa
ser baixado; defina `PW_CHANNEL` para usar outro canal (`chrome-beta`, `msedge`) ou um valor vazio para o Chromium do
Playwright (`npx playwright install chromium`). Eles servem o `dist/` com um substituto das APIs `chrome.*` (`e2e/stub.js`), verificam o layout de todas as
calculadoras disponíveis em cada um dos 31 idiomas (inclusive da direita para a esquerda) e exercitam as taxas ao vivo por país com as
respostas dos bancos centrais simuladas, as vistas de cronograma, "e se" e cenários e a exportação CSV.

### Estrutura do projeto

```
public/                 Arquivos estáticos copiados para dist/ (manifesto, HTML, CSS, ícones)
scripts/                Ferramentas de build: build, package, minify, zip, gerador de ícones e idiomas do manifesto
src/locales/            Traduções: 31 idiomas, um arquivo JSON cada (en_US é a fonte)
src/core/               Lógica pura, sem DOM: parser, matemática financeira, regras brasileiras, calculadoras, validação
src/shared/             Configurações, rascunho, formatação, i18n, feeds de bancos centrais e mercados, cenários, CSV
src/popup/              Interface do popup e a vista de detalhes (cronograma, e se, cenários)
docs/                   Respostas da Chrome Web Store, política de privacidade e notas de localização
tests/                  Testes unitários (Vitest) de core/, shared/, dos idiomas, do manifesto e do build
e2e/                    Testes de navegador (Playwright) do popup compilado
```

## Notas de projeto

### Uma calculadora é dado mais uma função

Cada entrada de `src/core/calculators.ts` declara seus campos de entrada (tipo, limites, valor padrão,
exemplo), suas saídas (tipo) e uma função `calculate` pura. O popup monta o formulário, as mensagens de
validação, os resultados e o texto copiado para a área de transferência a partir dessa descrição, então
a interface não tem código específico por calculadora. `readInputs` valida o texto digitado campo a
campo; `evaluate` executa a calculadora e converte em `null` toda saída que não seja um número finito.

### O núcleo não sabe nada sobre idiomas nem exibição

As calculadoras devolvem números e um _tipo_ (`currency`, `percent`, `ratio`, `multiple`, `number`,
`days`); a validação informa _códigos_ de erro. Rótulos, unidades, formatos numéricos por idioma e
mensagens de erro são produzidos por `src/shared/` e pelo popup.

### Taxas são frações

O usuário digita `12,5 %` e o valor é armazenado como `0.125`. Toda a matemática de
`src/core/finance.ts` usa frações por período, então as mesmas funções servem para um CAGR anual e para
um financiamento mensal.

### TIR

A TIR é a taxa que zera o VPL. Para um desembolso inicial seguido de fluxos não negativos, a busca por bisseção usa o intervalo representável de fatores de crescimento. Fluxos com várias mudanças de sinal podem ter várias raízes. Uma varredura logarítmica de cerca de −99,9% a +109.500% refina as mudanças de sinal por bisseção e escolhe a raiz detectada mais próxima de zero. Raízes muito próximas ou repetidas podem passar despercebidas.

### Payback

O payback (descontado ou não) interpola linearmente dentro do período em que o fluxo de caixa acumulado
passa a ser não negativo, por exemplo 2,5 períodos quando metade do fluxo do terceiro período é
necessária. É `null` quando o investimento não é recuperado dentro dos fluxos de caixa informados.

### Leitura de números

Quando `.` e `,` aparecem juntos, o último é o separador decimal. Quando só um tipo aparece mais de uma
vez, ele é separador de milhar. Quando aparece uma única vez, é o separador decimal, a menos que seja o
separador do _outro_ idioma seguido de exatamente três dígitos e de um grupo inicial de um a três dígitos
(assim `1.234` é 1.234 no Brasil e 1,234 nos Estados Unidos, enquanto `1.5` é 1,5 em qualquer lugar). As
listas de fluxos de caixa são separadas por quebras de linha ou ponto e vírgula, nunca por vírgulas, que
são separador decimal em muitos idiomas.

### Taxas ao vivo

`src/shared/market.ts` é o único código que acessa a rede, usando os feeds de `src/shared/sources.ts` e o registro de
`src/shared/markets.ts`. Só roda depois que o usuário ativa as **taxas ao vivo** e o Chrome concede as permissões de host
opcionais do mercado em uso.

- **Um mercado por moeda.** O mercado segue a moeda escolhida nas configurações (as 21 moedas de `MARKETS` têm um). As
  calculadoras brasileiras sempre usam o Brasil, qualquer que seja a moeda; as demais usam a taxa básica e o dólar da
  própria moeda.
- **O feed do próprio banco central, quando existe:** Brasil (BCB: meta Selic, dólar comercial, CDI e IPCA 12 meses), área
  do euro (BCE), Estados Unidos (NY Fed: taxa efetiva dos fundos federais), Reino Unido (Banco da Inglaterra), Canadá
  (Banco do Canadá), Polônia (NBP), e as cotações do Banco da Rússia, do Banco Nacional da Ucrânia e do Banco Central da
  Turquia. Quando o banco central não tem feed público sem chave, a taxa básica vem do BIS (`WS_CBPOL`), que republica a
  taxa de dezenas de bancos centrais, e o dólar vem das taxas de referência do BCE (Frankfurter). Moedas sem feed público
  não têm mercado, e os campos são digitados.
- **Os parsers são puros.** Cada feed tem um montador de URL e um parser (`sources.ts`) que leem CSV, JSON ou XML; os
  testes usam respostas capturadas dos serviços reais e todo tipo de lixo.
- **Só os hosts do mercado em uso.** `marketOrigins` dá a permissão a pedir quando o usuário ativa as taxas ou pressiona
  **Buscar taxas**; para outro mercado o Chrome pergunta de novo. `tests/markets.test.ts` falha se o manifesto, a política de
  segurança e o registro divergirem sobre os hosts, e `npm run package` falha se o código mencionar qualquer outro endereço.
- **Valores com data futura:** a série da Selic é publicada com datas antecipadas. As requisições terminam hoje e
  `latestUntil` ignora o que for datado depois de hoje.
- **Validação:** uma resposta só é aceita se for bem formada e o valor plausível (taxa básica de −5 % a 300 %, cotação
  acima de 0, inflação a partir de −50 %). Um feed que falha deixa seu valor vazio e mantém os demais.
- **Cache:** o último download válido de cada mercado fica em `chrome.storage.local` por 15 minutos e para uso offline.
- **Preenchimento de campos:** um campo com `source` em `src/core/calculators.ts` é preenchido quando está vazio
  (`selic`, `usdBrl`, `cdi`, `ipca` do Brasil; `policyRate` e `usdRate` da moeda escolhida). O botão **Usar taxas**
  sobrescreve os campos. Campos digitados nunca são alterados sem você saber.
- **Desativar** remove todas as permissões e apaga os valores baixados.

### Cronogramas, "e se" e cenários

- **Cronogramas.** Uma calculadora pode declarar uma função `schedule` (`src/core/schedules.ts`) que detalha o resultado
  período a período: parcelas de um financiamento (tabela Price), Price e SAC lado a lado, depreciação de cada ano, fluxos
  de um investimento com seus valores presentes e o crescimento de um depósito. Os títulos das colunas são mensagens
  compartilhadas (`col_<id>`), um gráfico de linha desenha uma coluna e tabelas acima de 720 linhas não são geradas.
- **"E se".** `sensitivity` (`src/core/sensitivity.ts`) recalcula um resultado com uma entrada numérica a ±10 % e ±20 %,
  mantendo as outras; uma entrada alterada que o campo não aceitaria dá resultado vazio, não errado.
- **Cenários.** As entradas de uma calculadora podem ser salvas com um nome (até seis por calculadora, em
  `chrome.storage.local`, como números, sem depender do idioma), comparadas lado a lado com as atuais, recarregadas ou excluídas.
- **CSV.** Cronogramas e comparações exportam em CSV com marca de ordem de bytes, ponto e vírgula e vírgula decimal onde o
  idioma as usa, inteiros sem arredondamento e frações com até 15 algarismos significativos e um apóstrofo antes de texto que uma planilha executaria como fórmula.

### As calculadoras brasileiras

Seguem convenções brasileiras, simplificadas para planejamento (`src/core/brazil.ts`):

- As taxas são anuais, na base de 252 dias úteis, e um produto que paga "110 % da Selic" paga 110 % da
  taxa _diária_, o que não é 110 % da taxa anual. Um mês tem 21 dias úteis.
- O imposto de renda segue a tabela regressiva: 22,5 % até 180 dias, 20 % até 360, 17,5 % até 720 e 15 %
  acima, com um mês médio de 365 ÷ 12 dias (assim seis meses são 183 dias, na faixa de 20 %). Produtos
  como LCI e LCA são isentos.
- A poupança paga 0,5 % ao mês enquanto a meta Selic está acima de 8,5 % ao ano, e 70 % da Selic caso
  contrário (Lei 12.703/2012). A Taxa Referencial (TR) é considerada zero.
- _Dólar x Selic_ compara os dois lados antes dos impostos e encontra a cotação do dólar em que ficar em
  dólar empata com a Selic. Supõe que o investimento em dólar rende a taxa informada, em dólares.
- _Compra de dólares_ aplica o spread do banco sobre a cotação e o IOF sobre a operação, de modo que os
  dólares recebidos são $`\frac{\text{reais}}{\text{cotação}\times(1+\text{spread})\times(1+\text{IOF})}`$.

As taxas e as regras mudam com o tempo: a tabela de imposto, a regra da poupança e as alíquotas de IOF
cabem ao usuário conferir. O IOF e o spread são dados de entrada, não valores padrão.

Além disso:

- _Retorno real_ tira o IPCA do rendimento líquido de um produto que paga uma parte do CDI.
- _Custo de funcionário (CLT)_ usa $`\text{salário}\times(1+\frac{1}{12}+\frac{1}{36})\times(1+\text{encargos})+\text{benefícios}`$. Os 12 salários incluem as férias. O 13º e o terço adicional são rateados no ano. Informe os encargos aplicáveis, que começam zerados e não incidem sobre os benefícios neste modelo.
- _Simples Nacional_ acha a faixa da receita de 12 meses no anexo e aplica $`\frac{\mathrm{RBT12}\times\text{alíquota nominal}-\text{parcela a deduzir}}{\mathrm{RBT12}}`$ à receita do mês. As tabelas são as da Lei Complementar 123/2006; as cinco primeiras faixas de cada anexo se
  encaixam (um teste confere) e, acima de R$ 3,6 milhões, ICMS e ISS são pagos fora do Simples.

As calculadoras do grupo _Taxa básica de juros e câmbio_ usam a mesma matemática, com uma alíquota fixa e a taxa básica
da moeda escolhida. As tabelas de imposto e as regras mudam com o tempo e cabe ao usuário conferi-las.

### Modelos contábeis

`src/core/accounting.ts` reúne os modelos. Cada um é uma função pura com testes de respostas conhecidas.

- **Fleuriet** – CDG = fundos permanentes − ativo não circulante; NCG = ativo circulante operacional − passivo
  circulante operacional; T = CDG − NCG. O tipo (I a VI) vem dos sinais dessas três grandezas, e zero conta
  como positivo. Definir T como CDG − NCG pressupõe um balanço equilibrado.
- **DuPont** – 3 etapas (margem × giro do ativo × multiplicador de patrimônio) e 5 etapas (carga tributária ×
  carga de juros × margem operacional × giro do ativo × multiplicador de patrimônio). Um fator que dividiria
  por zero, como a carga tributária quando o LAIR é 0, aparece como _Indefinido_.
- **Altman** – o Z-score original (limites 1,81 e 2,99) e o Z″-score para mercados emergentes (4,35 e 5,85),
  ambos com os mesmos dados. O valor do patrimônio é o valor de mercado nas companhias abertas e o valor
  contábil nas demais.
- **Depreciação** – linear, saldos decrescentes em dobro (nunca abaixo do valor residual e sem passar para
  linear) e soma dos dígitos dos anos.
- **DRE** – um prejuízo não paga imposto e também não vira restituição.
- **Títulos** são precificados em data de cupom, sem juros acumulados. **SAC e Price** usam a taxa anual ÷ 12,
  como a calculadora de financiamento. As demais (graus de alavancagem, WACC com CAPM, EVA, fluxo de caixa
  livre, conversão de taxas) usam fórmulas de livro-texto.

### Classificação dos indicadores

Uma saída pode ter uma regra `rating` em `src/core/calculators.ts`, e `evaluate` a converte em `bad`, `neutral`
ou `good` (`src/core/rating.ts`). Há três tipos de regra:

- **Faixas** – dois limites e uma direção. Quando quanto mais melhor, um valor abaixo do primeiro limite é
  ruim, um acima do segundo é bom e o que fica entre eles, limites incluídos, é neutro. Quando quanto menos
  melhor, é o espelho. Dois limites iguais formam um teste de sinal (prejuízo é ruim, lucro é bom).
- **Contra uma entrada** – um limite pode ser o id de um campo de entrada, de modo que a TIR é comparada com a
  taxa de desconto informada pelo usuário.
- **Categorias** – um tipo de Fleuriet ou uma zona de Altman é associado a uma classificação.

Os limites são regras práticas, e o que é saudável varia conforme o setor, o que a legenda informa. Saídas sem
regra (um preço, uma parcela, uma duration) mantêm a cor normal.

| Indicador                     | Ruim               | Neutro             | Bom                |
| ----------------------------- | ------------------ | ------------------ | ------------------ |
| Liquidez corrente             | < 1                | 1 – 1,5            | > 1,5              |
| Liquidez seca                 | < 0,8              | 0,8 – 1            | > 1                |
| Liquidez imediata             | < 0,2              | 0,2 – 0,5          | > 0,5              |
| Dívida sobre patrimônio       | > 2                | 1 – 2              | < 1                |
| Cobertura de juros            | < 1,5              | 1,5 – 3            | > 3                |
| Ciclo de conversão de caixa   | > 60 dias          | 0 – 60 dias        | < 0 dias           |
| ROE                           | < 0 %              | 0 – 10 %           | > 10 %             |
| ROA                           | < 0 %              | 0 – 5 %            | > 5 %              |
| Z de Altman                   | < 1,81             | 1,81 – 2,99        | > 2,99             |
| Z″ de Altman                  | < 4,35             | 4,35 – 5,85        | > 5,85             |
| Tipo de Fleuriet              | IV, V, VI          | III                | I, II              |
| Lucro, margem, VPL, EVA, FCL… | < 0                | 0                  | > 0                |
| TIR                           | < taxa de desconto | = taxa de desconto | > taxa de desconto |
| Índice de lucratividade       | < 1                | 1                  | > 1                |

### Permissões

| Permissão                                     | Motivo                                                                                         |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `storage`                                     | Lembrar suas opções e cenários e guardar na memória o que você digitou                         |
| Hosts opcionais: os feeds dos bancos centrais | Baixar taxas básicas e cotações do dólar, somente se você ativar as taxas ao vivo, por mercado |

Os hosts opcionais são `api.bcb.gov.br`, `data-api.ecb.europa.eu`, `markets.newyorkfed.org`, `www.bankofengland.co.uk`, `www.bankofcanada.ca`, `api.nbp.pl`, `static.nbp.pl`, `stats.bis.org`, `www.cbr.ru`, `bank.gov.ua`, `www.tcmb.gov.tr` e `api.frankfurter.dev`.

Nenhuma permissão de host obrigatória, nenhum script de conteúdo e nenhum service worker. A extensão não tem nada a
fazer enquanto o popup está fechado. `tests/manifest.test.ts` falha se uma permissão for adicionada sem a justificativa
correspondente em `docs/chrome-web-store.md`, e verifica que a política de segurança de conteúdo permite conexões a essas
origens e a nenhuma outra. `npm run package` também falha se o código empacotado mencionar qualquer endereço web fora das
origens que o manifesto permite.

### Privacidade

O que você digita é usado para calcular os resultados e é descartado quando o popup fecha, a menos que você mantenha
ativada a opção **Lembrar o que digitei enquanto o navegador estiver aberto**. Nesse caso fica em `chrome.storage.session`:
apenas na memória do navegador, nunca gravado em disco, apagado quando o Chrome fecha e removido imediatamente quando você
desativa a opção. Somente suas opções de exibição (idioma, moeda, casas decimais, última calculadora, se as taxas ao vivo
estão ativas) são gravadas, por meio de `chrome.storage.sync`, e por isso acompanham o seu perfil do Chrome. Cenários só
existem quando você os salva, em `chrome.storage.local` (sem sincronização), até você excluí-los. A extensão não faz
requisições de rede a menos que você ative as taxas ao vivo, e essas requisições não levam nada sobre você. Veja
[`docs/privacy-policy.md`](docs/privacy-policy.md).

### Não é aconselhamento financeiro

Os resultados são estimativas matemáticas feitas com fórmulas de livro-texto. Exceto o imposto de renda
das calculadoras atreladas à Selic, ignoram impostos, tarifas, inflação e risco, e as taxas baixadas
podem estar atrasadas ou ser revisadas. Consulte um profissional qualificado antes de decisões
importantes.

### Localização

O popup está traduzido para 31 idiomas: inglês, chinês (simplificado e tradicional), espanhol, hindi,
bengali, português do Brasil, russo, japonês, panjabi, marata, telugo, turco, coreano, francês, alemão,
vietnamita, tâmil, urdu, javanês, italiano, árabe, guzerate, persa, bhojpuri, hauçá, canarim, indonésio,
polonês, malaiala e ucraniano. Por padrão o idioma segue o do navegador, e as configurações permitem
escolher outro, o que o `chrome.i18n` não faz. Por isso as traduções vão dentro da extensão e são lidas
por `src/shared/i18n.ts`, no mesmo formato de mensagens do Chrome (marcadores `$1` e `$NOME$`). Os idiomas do
navegador são associados à tradução mais próxima: `pt-PT` usa o português do Brasil, `es-419` usa o
espanhol, `zh-TW`/`zh-HK` usam o chinês tradicional, qualquer outro chinês usa o simplificado e todo o
resto cai para o inglês.

- **As mensagens** ficam em `src/locales/<código>.json`, no formato do `messages.json` do Chrome. O inglês
  (`en_US`) é a fonte; os demais arquivos precisam definir as mesmas chaves e marcadores.
- **Os textos do próprio Chrome** (nome, descrição, dica do botão da barra de ferramentas, descrição do
  atalho) vêm de `_locales`. O build gera essas pastas a partir de `src/locales`, mas só para os 26 idiomas
  que o Chrome suporta. Panjabi, urdu, javanês, bhojpuri e hauçá não têm idioma de interface no Chrome, então
  a página de extensões do Chrome mostra inglês para eles. A extensão em si está totalmente traduzida.
- **Tradução contextual.** O texto é adaptado a cada mercado, em vez de traduzido palavra por palavra. A
  Selic vira a taxa básica de juros do principal mercado do idioma (_taux directeur_, _Leitzins_,
  _ключевая ставка_, repo rate, _政策金利_ …); produtos e impostos brasileiros sem equivalente (_CDB_,
  _LCI_, _poupança_, _IOF_) mantêm o nome e são explicados na própria frase.
  [`docs/localization.md`](docs/localization.md) lista o termo usado em cada idioma.
- **O texto estático do popup** é localizado na inicialização, e de novo sempre que o idioma muda, por
  `applyTranslations`, em `src/shared/i18n.ts`, por meio de atributos `data-i18n` no HTML. As mensagens
  montadas no código usam `t("chave", substituições)`. As chaves são verificadas contra `en_US.json` e
  `src/shared/catalog.ts` é tipado de modo que um idioma sem alguma mensagem não compila.
- **Idiomas da direita para a esquerda** (árabe, persa, urdu) definem `dir="rtl"` na página e espelham o
  layout. Campos numéricos, fórmulas e valores dos resultados continuam da esquerda para a direita.
- **Os textos das calculadoras seguem uma convenção de nomes**, montada em `src/shared/labels.ts`:
  `calc_<id>_name`, `calc_<id>_desc`, `calc_<id>_formula`, `field_<id>_<campo>`, `out_<id>_<saída>`,
  `choice_<id>_<campo>_<valor>` e `group_<grupo>`. O compilador não consegue verificar essas chaves,
  então `tests/i18n.test.ts` confere que toda calculadora, campo, saída e opção tem mensagem em todos os
  idiomas e que nenhuma mensagem está sem uso.
- **Números e moedas** são formatados com `Intl.NumberFormat` no idioma ativo, sempre com algarismos
  latinos, para que os resultados combinem com as fórmulas e possam ser lidos de volta. O analisador também
  aceita algarismos nativos (arábico-índicos, persas, devanágari, bengali, de largura total…), o
  agrupamento indiano (`12,34,567`) e as marcas decimais e de milhar árabes. As sugestões de moeda seguem
  o idioma e a região.
- **Adicionar um idioma:** copie `src/locales/en_US.json` para `src/locales/<código>.json` e traduza cada
  `message` (mantenha os blocos `placeholders` como estão); adicione uma entrada em `LOCALES`, em
  `src/shared/locales.ts` (código, nome no próprio idioma, tag de idioma, direção); adicione o import e a
  entrada em `src/shared/catalog.ts`. Se o Chrome suporta o idioma como idioma de interface, acrescente
  também o código a `MANIFEST_LOCALES`, em `scripts/manifest-locales.mjs`. Os testes então conferem que o
  novo arquivo tem as mesmas chaves e marcadores do inglês, que está traduzido e não é uma cópia, que os
  nomes dos produtos brasileiros foram mantidos, que nenhuma mensagem está sem uso e que a descrição cabe
  no limite de 132 caracteres da Web Store.
- **Testar um idioma:** escolha-o nas configurações, ou inicie o Chrome com `--lang=pt-BR` para testar a
  escolha automática.
- **Situação da revisão:** as traduções não foram revisadas por falantes nativos; veja
  [`docs/localization.md`](docs/localization.md).

### Adicionar uma calculadora

1. Adicione uma entrada em `src/core/calculators.ts` (campos, saídas, `calculate`) e à lista
   `CALCULATORS`. Reutilize as funções de `src/core/finance.ts` sempre que possível e acrescente testes
   com respostas conhecidas em `tests/calculators.test.ts`.
2. Adicione suas mensagens a todos os idiomas, seguindo a convenção de nomes acima (`npm test` lista o
   que está faltando).
3. Execute `npm run check`.

## Licença

Apache License 2.0. Veja [`LICENSE.md`](LICENSE.md).
