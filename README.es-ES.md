<!--
    Valora Chrome Extension
    Copyright (C) 2026-2027 Miguel Nischor

    File: README.es-ES.md
    Description: Installation, calculator reference and development guide in Spanish.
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

[English](README.md) · [Português (Brasil)](README.pt-BR.md) · **Español**

Una extensión de Chrome (Manifest V3), escrita en TypeScript, con calculadoras de negocios para
rentabilidad de la inversión, márgenes y precios, liquidez, endeudamiento, análisis de inversiones y
financiación. Todo se calcula en tu dispositivo.

## Características

- **Disponibilidad de las calculadoras** — Las 93 calculadoras generales están disponibles en los 31 idiomas. Para activar las 13 calculadoras brasileñas de mercado, nómina e impuestos, selecciona **Português (Brasil)** en los ajustes o usa el modo automático con Chrome en `pt-BR`. Elegir BRL por sí solo no las activa. Si la calculadora abierta deja de estar disponible al cambiar de idioma, se vuelve al ROI y se conservan los borradores y escenarios guardados.
- **Créditos del proyecto** — El botón de información junto a los ajustes muestra la versión instalada, el autor, la licencia y el enlace a GitHub. Pulsa Esc o Volver para regresar.

- **106 calculadoras en nueve grupos**, cada una con su fórmula visible debajo de los resultados:
  La tabla recoge las 35 originales. Consulta [50 calculadoras adicionales](#50-calculadoras-adicionales) · [6 — Nómina CLT en Brasil](#nómina-clt-en-brasil) · [15 — Estadística](#estadística).

    | Grupo                             | Calculadoras                                                                                                                                                                                                                                   |
    | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
    | Rendimientos                      | ROI · CAGR · ROE y ROA (con el multiplicador de patrimonio)                                                                                                                                                                                    |
    | Rentabilidad y precios            | Margen y recargo · Precio para un margen objetivo · Precio de venta con impuestos y comisión · Punto de equilibrio                                                                                                                             |
    | Liquidez y solvencia              | Liquidez corriente, rápida e inmediata y capital de trabajo · Ciclo de conversión de efectivo · Endeudamiento                                                                                                                                  |
    | Análisis contable                 | Márgenes de la cuenta de resultados · DuPont (3 y 5 pasos) · Modelo de Fleuriet · Z-score de Altman · Apalancamiento operativo y financiero · Depreciación                                                                                     |
    | Inversión y financiación          | VAN, TIR, índice de rentabilidad y payback (simple y descontado) · Valor futuro · Cuota de préstamo · WACC (CAPM) · EVA · Flujo de caja libre (FCFF, FCFE) · Precio y duración de bonos · Conversión de tasas y tasa real · SAC frente a Price |
    | Tasa de política y tipo de cambio | Depósito a la tasa de política · Dólar frente a la tasa de política, para la moneda elegida                                                                                                                                                    |
    | Tasa de política y dólar (Brasil) | Renta fija ligada a la Selic · Poupança frente a Selic · Compra de dólares · Dólar frente a Selic · Rentabilidad real (CDI e IPCA)                                                                                                             |
    | Brasil: nóminas e impuestos       | Coste de un empleado (CLT) · Impuesto del Simples Nacional                                                                                                                                                                                     |

- **Números como los escribes** – `1,234.56`, `1.234,56`, `1 234,56`, `R$ 1.500`, `12,5%` y `(300)`
  para −300 se entienden todos, y los casos ambiguos como `1.234` se resuelven según el idioma activo (`src/core/parse.ts`).
- **Tasas de política monetaria y cotizaciones del dólar del banco central de tu moneda** (opcional, desactivado por
  defecto) – activa las _tasas en vivo_ y los campos de tasa de las calculadoras de mercado se rellenan solos, con datos
  del Banco Central de Brasil, el BCE, la Fed, el Banco de Inglaterra, el Banco de Canadá, el Banco Nacional de Polonia y
  otros (el BIS y los tipos de referencia del BCE cubren los países cuyo banco central no tiene un feed público). Chrome
  pide permiso solo para los hosts del mercado que usas. Consulta [Tasas en vivo](#tasas-en-vivo).
- **Calendarios, análisis «y si…» y escenarios guardados** – el botón **Más** muestra el resultado de un préstamo, una
  depreciación, una inversión o un ahorro periodo a periodo, con un gráfico; muestra cómo cambia un resultado cuando un dato
  varía ±10 % y ±20 %; y guarda escenarios con nombre uno junto a otro. Las tablas y comparaciones se exportan a CSV para una
  hoja de cálculo. Consulta [Calendarios, «y si…» y escenarios](#calendarios-y-si-y-escenarios).
- **Indicadores con colores** – los resultados con una lectura consolidada se muestran en rojo (malo), en el
  color normal (neutro) o en verde (bueno), con una pequeña marca ▼ ● ▲ para que el color no sea la única señal.
  Pasa el ratón sobre el valor para ver cómo se lee, la regla que hay detrás y una leyenda. Consulta
  [Clasificación de los indicadores](#clasificación-de-los-indicadores).
- **Resultados honestos** – lo que no se puede calcular (un divisor cero, una TIR que no existe, una
  recuperación que nunca se alcanza) se muestra como _Indefinido_ en lugar de `NaN`, `Infinity` o un
  número inventado. Los campos que se usan como divisor rechazan el cero desde el principio.
- **Convenciones exactas** – ROI, margen y markup son cosas distintas y se rotulan como tales; los
  porcentajes se escriben como porcentajes y se guardan como fracciones; el punto de equilibrio se
  redondea hacia arriba a unidades enteras sin ruido de coma flotante.
- **Opciones de visualización** – 30 monedas (o ninguna), de 0 a 4 decimales para porcentajes e índices,
  y un símbolo de moneda que sigue tu idioma.
- **Copiar resultados** – copia el nombre de la calculadora, tus datos y los resultados como texto plano.
- **Ejemplo / Borrar** – rellena una calculadora con valores de ejemplo para ver cómo funciona, o bórrala.
- **Recuerda lo que escribiste** (opcional, activado por defecto) – se guarda solo en la memoria del
  navegador y se borra al cerrar Chrome. Consulta [Privacidad](#privacidad).
- **Popup amplio** que usa los 640 × 400 px completos que puede tener el popup de una extensión.
- **Localizada en 31 idiomas**, del inglés y el portugués de Brasil al hindi, el árabe (de derecha a
  izquierda), el japonés y el hausa. El idioma sigue al navegador por defecto y se puede cambiar en los
  ajustes. Las traducciones son contextuales: la Selic brasileña pasa a ser la tasa de política monetaria
  del principal mercado de cada idioma (_taux directeur_, _Leitzins_, repo rate, 政策金利 …). Consulta
  [Localización](#localización) y [`docs/localization.md`](docs/localization.md) (en inglés).
- **Tema claro / oscuro**, accesible con teclado, sin analíticas y sin acceso a la red, salvo que
  actives las tasas en vivo.
- Abre el popup con `Ctrl+Shift+K` (`Command+Shift+K` en macOS); cámbialo en
  `chrome://extensions/shortcuts`.

## Estadística

Selecciona una de las 15 calculadoras de **Estadística** y pulsa **Ejemplo**. Pega hasta 120 observaciones por lista, una por línea o separadas por punto y coma. Por ejemplo, `2,5; 4; 4; 5,5` tiene media, mediana y moda iguales a 4. Cada par se forma según su posición.

En **Más → Tabla** puedes consultar y exportar frecuencias, residuos de la regresión o la serie suavizada según la calculadora. Introduce 95 para un 95% en los campos con %. Las probabilidades, proporciones y el coeficiente de variación son fracciones (0,25 equivale al 25%).

| Calculadora | Resultados | Fórmulas |
| --- | --- | --- |
| Resumen y frecuencias | Media · Mediana · Moda única · Observaciones · Suma · Mínimo · Máximo · Rango | $`\bar{x}=\frac{\sum x}{n},\quad Q_2=P_{50},\quad f_i=\frac{n_i}{n},\quad R=\max-\min`$ |
| Varianza y desviación estándar | Desviación estándar (σ) · Varianza (σ²) · Desviación estándar muestral · Varianza muestral · Coeficiente de variación · Desviación absoluta mediana | $`S=\sum(x-\bar{x})^2,\quad \sigma^2=\frac{S}{n},\quad s^2=\frac{S}{n-1},\quad \mathrm{CV}=\frac{\sigma}{\bar{x}},\quad \mathrm{MAD}=P_{50}(\lvert x-Q_2\rvert)`$ |
| Percentiles, cuartiles y valores atípicos | Valor del percentil · Primer cuartil · Mediana · Tercer cuartil · Rango intercuartílico · Límite inferior · Límite superior · Valores atípicos | $`h=1+(n-1)p,\quad \mathrm{IQR}=Q_3-Q_1,\quad [Q_1-1.5\,\mathrm{IQR},\ Q_3+1.5\,\mathrm{IQR}]`$ |
| Media ponderada | Media ponderada · Suma de pesos · Varianza (σ²) · Desviación estándar (σ) | $`\mu=\frac{\sum wx}{\sum w},\quad \sigma^2=\frac{\sum w(x-\mu)^2}{\sum w}`$ |
| Medias geométrica, armónica y cuadrática | Media geométrica · Media armónica · Media cuadrática · Media | $`G=\exp\left(\frac{\sum\ln x}{n}\right),\quad H=\frac{n}{\sum(1/x)},\quad \mathrm{RMS}=\sqrt{\frac{\sum x^2}{n}}`$ |
| Asimetría y curtosis | Asimetría · Exceso de curtosis · Asimetría ajustada · Exceso ajustado | $`z=\frac{x-\bar{x}}{\sigma},\quad g_1=\frac{\sum z^3}{n},\quad g_2=\frac{\sum z^4}{n}-3,\quad G_1=\frac{g_1\sqrt{n(n-1)}}{n-2},\quad G_2=\frac{(n-1)[(n+1)g_2+6]}{(n-2)(n-3)}`$ |
| Correlación y covarianza | Correlación de Pearson · Correlación de Spearman · Covarianza poblacional · Covarianza muestral · Determinación (R²) | $`S_{xy}=\sum(x-\bar{x})(y-\bar{y}),\quad r=\frac{S_{xy}}{\sqrt{S_{xx}S_{yy}}},\quad \rho=r(\operatorname{rank} X,\operatorname{rank} Y)`$ |
| Regresión lineal simple | Y estimado · Pendiente · Ordenada al origen · Determinación (R²) · Suma de errores cuadrados · Raíz del error cuadrático medio | $`\hat{y}=a+bx,\quad b=\frac{S_{xy}}{S_{xx}},\quad a=\bar{y}-b\bar{x},\quad \mathrm{SSE}=\sum(y-\hat{y})^2,\quad \mathrm{RMSE}=\sqrt{\frac{\mathrm{SSE}}{n}}`$ |
| Distribución normal y puntuación Z | Puntuación Z · P(X ≤ x) · P(X ≥ x) · Probabilidad bilateral · Densidad f(x) | $`z=\frac{x-\mu}{\sigma},\quad P(X\leq x)=\Phi(z),\quad f(x)=\frac{\exp(-z^2/2)}{\sigma\sqrt{2\pi}}`$ |
| Distribución binomial | P(X = k) · P(X ≤ k) · P(X ≥ k) · Media · Varianza (σ²) · Desviación estándar (σ) | $`P(X=k)=\binom{n}{k}p^k(1-p)^{n-k},\quad \mu=np,\quad \sigma^2=np(1-p)`$ |
| Distribución de Poisson | P(X = k) · P(X ≤ k) · P(X ≥ k) · Media · Varianza (σ²) · Desviación estándar (σ) | $`P(X=k)=\frac{\exp(-\lambda)\lambda^k}{k!},\quad \mu=\sigma^2=\lambda`$ |
| Prueba t e intervalo de la media | Media · Error estándar · Límite inferior · Límite superior · Estadístico t · Grados de libertad · Valor p bilateral · t crítico | $`\mathrm{SE}=\frac{s}{\sqrt{n}},\quad t=\frac{\bar{x}-\mu_0}{\mathrm{SE}},\quad \mathrm{IC}=\bar{x}\pm t^*\mathrm{SE},\quad p=2P(T\geq\lvert t\rvert)`$ |
| Intervalo de Wilson para una proporción | Proporción observada · Límite inferior · Límite superior · Z crítico | $`\hat{p}=\frac{k}{n},\quad \mathrm{IC}=\frac{\hat{p}+z^2/(2n)\pm z\sqrt{\hat{p}(1-\hat{p})/n+z^2/(4n^2)}}{1+z^2/n}`$ |
| Tamaño de muestra para una proporción | Muestra mínima · Población ilimitada · Z crítico | $`n_0=\frac{z^2p(1-p)}{e^2},\quad n=\left\lceil\frac{Nn_0}{N+n_0-1}\right\rceil,\quad N=0\Rightarrow\lceil n_0\rceil`$ |
| Media móvil y suavizado exponencial | Media móvil · Suavizado exponencial | $`\mathrm{MA}_t=\frac{\sum_{i=0}^{m-1}x_{t-i}}{m},\quad S_1=x_1,\quad S_t=\alpha x_t+(1-\alpha)S_{t-1}`$ |

La varianza poblacional divide por n y la muestral por n−1. Solo se muestra la moda cuando un único valor se repite más que los demás. Los datos constantes impiden calcular la correlación y la prueba t. La regresión requiere variación en X. La binomial admite hasta 10.000 ensayos. En Poisson, λ y k van de 0 a 10.000. La confianza máxima es del 99,99%. El tamaño de muestra emplea la aproximación normal y se redondea hacia arriba después de la corrección por población finita.

Referencias · [R — cuantiles](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html) · [NIST — Student t](https://itl.nist.gov/div898/handbook/eda/section3/eda352.htm) · [NIST — Wilson](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm)

[statistics.ts](src/core/statistics.ts) · [distributions.ts](src/core/distributions.ts) · [statistics.test.ts](tests/statistics.test.ts)

## Nómina CLT en Brasil

Las seis calculadoras usan reales brasileños (BRL). Las estimaciones mensuales de 2026 suponen un empleo CLT ordinario, salario fijo íntegramente sujeto a impuestos y un pago al mes. No incluyen pensiones alimenticias, empleos simultáneos, medias de remuneración variable ni reglas especiales de convenios colectivos.

- **Salario neto · CLT 2026** — El empleador deposita el 8% de FGTS. Otros descuentos reducen el neto sin modificar las bases fiscales.
- **INSS del empleado · 2026** — Aplica el 7,5%, 9%, 12% y 14% por tramo hasta R$ 8.475,55 y trunca cada cuota a dos decimales. Cotización máxima de R$ 988,07.
- **IRRF mensual · 2026** — Aplica la mayor deducción entre R$ 607,20 e INSS más R$ 189,59 por dependiente, limitada al salario. La reducción depende del bruto y elimina el impuesto hasta R$ 5.000. Disminuye hasta R$ 7.350. Las retenciones de hasta R$ 10 se dispensan.
- **13.º salario proporcional · CLT** — Salario bruto × meses computables ÷ 12. Cuenta los meses con al menos 15 días de servicio.
- **Vacaciones · CLT** — Salario ÷ 30 × días de vacaciones, más el tercio constitucional. Importe bruto sin venta de días.
- **Horas extra · CLT** — Salario ÷ divisor mensual × (1 + recargo) × horas decimales. Ajusta el divisor a la jornada. Recargo mínimo del 50%. Total bruto sin repercusiones.

Con R$ 6.000 brutos, un dependiente y R$ 150 de otros descuentos, el ejemplo da R$ 641,50 de INSS, R$ 332,97 de IRRF y **R$ 4.875,53 netos**.

Fuentes oficiales · [INSS](https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal/tabela-de-contribuicao-mensal) · [eSocial](https://www.gov.br/esocial/pt-br/empresas/perguntas-frequentes/historico-de-perguntas-frequentes) · [Receita Federal](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026) · [Lei 9.430, art. 67](https://planalto.gov.br/ccivil_03/leis/l9430compilada.htm) · [FGTS](https://www.fgts.gov.br/Paginas/subpaginas/recolhimento-empregado.aspx) · [Ministério do Trabalho](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/perguntas-frequentes) · [13º](https://www.gov.br/esocial/pt-br/centrais-de-conteudo/legislacao/empresas/sei_me-11826535-nota-tecnica.pdf) · [Férias](https://portalfat.trabalho.gov.br/programas-e-acoes-2/programa-de-protecao-do-emprego-ppe/perguntas-frequentes/ferias-anuais-e-coletivas/)

[src/core/payroll.ts](src/core/payroll.ts) · [tests/payroll.test.ts](tests/payroll.test.ts)

## 50 calculadoras adicionales

Elige una calculadora y pulsa **Ejemplo** para probarla. Las letras de las fórmulas siguen el orden de los campos. Introduce 10 para indicar un 10%. Usa la misma moneda y el mismo periodo en todos los valores.

Los pagos anuales se realizan al final del año salvo indicación contraria. Las perpetuidades empiezan dentro de un año. El EV suma la capitalización bursátil y la deuda financiera y resta el efectivo. El EBITDA suma EBIT, depreciación y amortización. La rotación de proveedores usa el coste de ventas como aproximación de las compras.

Definiciones · [src/core/metrics.ts](src/core/metrics.ts) · [tests/metrics.test.ts](tests/metrics.test.ts)

### Inversión y financiación

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Interés simple | Monto inicial · Tasa de interés anual · Años | $`A \times B \times C`$ |
| Valor actual de un pago único | Valor futuro · Tasa de interés anual · Años | $`A \div (1 + B)^C`$ |
| VA de depósitos a fin de año | Pago anual · Tasa de interés anual · Años | $`A \times [1 - (1 + B)^{-C}] \div B \quad B = 0 \rightarrow A \times C`$ |
| VA de depósitos a principio de año | Pago anual · Tasa de interés anual · Años | $`A \times (1 + B) \times [1 - (1 + B)^{-C}] \div B \quad B = 0 \rightarrow A \times C`$ |
| VF de depósitos a principio de año | Pago anual · Tasa de interés anual · Años | $`A \times (1 + B) \times [(1 + B)^C - 1] \div B \quad B = 0 \rightarrow A \times C`$ |
| Depósito anual para alcanzar una meta | Valor futuro · Tasa de interés anual · Años | $`A \times B \div [(1 + B)^C - 1] \quad B = 0 \rightarrow A \div C`$ |
| Recuperación anual de capital | Monto inicial · Tasa de interés anual · Años | $`A \times B \div [1 - (1 + B)^{-C}] \quad B = 0 \rightarrow A \div C`$ |
| Perpetuidad constante | Pago anual · Tasa de interés anual | $`A \div B`$ |
| Perpetuidad creciente | Pago anual · Tasa de interés anual · Crecimiento anual del pago | $`A \div (B - C), B > C`$ |
| Tiempo para duplicar (años) | Tasa de interés anual | $`\ln(2) \div \ln(1 + A)`$ |

### Rendimientos

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Valor de empresa (EV) | Capitalización bursátil · Deuda financiera · Efectivo y equivalentes | $`A + B - C`$ |
| EV / EBITDA | Capitalización bursátil · Deuda financiera · Efectivo y equivalentes · EBIT · Depreciación y amortización | $`(A + B - C) \div (D + E)`$ |
| EV / Ventas | Capitalización bursátil · Deuda financiera · Efectivo y equivalentes · Ingresos netos | $`(A + B - C) \div D`$ |
| Precio / Beneficio | Capitalización bursátil · Beneficio neto | $`A \div B`$ |
| Precio / Valor contable | Capitalización bursátil · Patrimonio neto | $`A \div B`$ |
| Precio / Ventas | Capitalización bursátil · Ingresos netos | $`A \div B`$ |
| Rentabilidad del FCFE | Flujo de caja libre del accionista (FCFE) · Capitalización bursátil | $`A \div B`$ |
| FCFF sobre EV | Flujo de caja libre de la empresa (FCFF) · Capitalización bursátil · Deuda financiera · Efectivo y equivalentes | $`A \div (B + C - D)`$ |
| Beneficio residual del accionista | Beneficio neto · Patrimonio neto · Coste del capital propio (Ke) | $`A - B \times C`$ |
| Rentabilidad del capital empleado | EBIT · Activos totales · Pasivo corriente | $`A \div (B - C)`$ |

### Liquidez y solvencia

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Deuda neta | Deuda financiera · Efectivo y equivalentes | $`A - B`$ |
| Deuda neta / EBITDA | Deuda financiera · Efectivo y equivalentes · EBIT · Depreciación y amortización | $`(A - B) \div (C + D)`$ |
| Deuda financiera / Activos | Deuda financiera · Activos totales | $`A \div B`$ |
| Autonomía financiera | Patrimonio neto · Activos totales | $`A \div B`$ |
| Peso del pasivo corriente | Pasivo corriente · Pasivo total | $`A \div B`$ |
| Cobertura del activo no corriente | Fondos permanentes · Activo no corriente | $`A \div B`$ |
| Efectivo / Deuda financiera | Efectivo y equivalentes · Deuda financiera | $`A \div B`$ |
| Capital circulante / Ventas | Capital de trabajo · Ingresos netos | $`A \div B`$ |
| Intervalo defensivo (días) | Efectivo y equivalentes · Cuentas por cobrar · Días del período · Coste de ventas · Gastos operativos | $`(A + B) \times C \div (D + E)`$ |
| Duración del efectivo (días) | Efectivo y equivalentes · Días del período · Gastos operativos | $`A \times B \div C`$ |

### Análisis contable

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Rotación de cuentas por cobrar | Ingresos netos · Cuentas por cobrar medias | $`A \div B`$ |
| Rotación de proveedores (coste de ventas) | Coste de ventas · Cuentas por pagar medias | $`A \div B`$ |
| Ciclo operativo (días) | Inventario medio · Coste de ventas · Cuentas por cobrar medias · Ingresos netos · Días del período | $`(A \div B + C \div D) \times E`$ |
| Retorno del margen bruto sobre inventario | Ingresos netos · Coste de ventas · Inventario medio | $`(A - B) \div C`$ |
| Rotación del capital invertido | Ingresos netos · Capital invertido | $`A \div B`$ |
| Rotación del patrimonio neto | Ingresos netos · Patrimonio neto | $`A \div B`$ |
| Intensidad de CapEx | Inversión (CapEx) · Ingresos netos | $`A \div B`$ |
| Tasa de reinversión neta | Inversión (CapEx) · Depreciación y amortización · Δ Capital de trabajo · NOPAT | $`(A - B + C) \div D`$ |
| Beneficios retenidos / Activos | Beneficios retenidos · Activos totales | $`A \div B`$ |
| Ahorro fiscal por intereses | Gasto por intereses · Tasa de impuesto | $`A \times B`$ |

### Rentabilidad y precios

| Calculadora | Campos (A, B, …) | Fórmula |
| --- | --- | --- |
| Margen de contribución total | Unidades vendidas · Precio de venta · Coste variable por unidad | $`A \times (B - C)`$ |
| Beneficio operativo por volumen | Unidades vendidas · Precio de venta · Coste variable por unidad · Costes fijos | $`A \times (B - C) - D`$ |
| Margen de seguridad | Ingresos netos · Costes variables · Costes fijos | $`1 - C \div (A - B)`$ |
| Precio unitario para beneficio objetivo | Beneficio objetivo · Costes fijos · Unidades vendidas · Coste variable por unidad | $`(A + B) \div C + D`$ |
| Coste máximo para margen objetivo | Precio de venta · Margen objetivo · Comisión sobre el precio de venta · Impuestos sobre el precio de venta | $`A \times (1 - B - C - D)`$ |
| Límite de costes fijos para beneficio objetivo | Ingresos netos · Costes variables · Beneficio objetivo | $`A - B - C`$ |
| Importe de comisión de ventas | Unidades vendidas · Precio de venta · Comisión sobre el precio de venta | $`A \times B \times C`$ |
| Ingreso unitario tras impuestos y comisión | Precio de venta · Impuestos sobre el precio de venta · Comisión sobre el precio de venta | $`A \times (1 - B - C)`$ |
| Coste unitario con costes fijos | Coste variable por unidad · Costes fijos · Unidades vendidas | $`A + B \div C`$ |
| Margen de FCFF | Flujo de caja libre de la empresa (FCFF) · Ingresos netos | $`A \div B`$ |

## Instalación (desde el código fuente)

La extensión requiere Chrome 116 o posterior. Para desarrollar, usa Node.js 24 y npm.
Vitest 5 (package-lock.json) — Node.js `^22.12.0 || ^24.0.0 || >=26.0.0`.

```bash
npm ci
npm run build
```

Después abre `chrome://extensions`, activa el **Modo de desarrollador**, haz clic en **Cargar
descomprimida** y selecciona la carpeta `dist/`.

## Desarrollo

| Comando             | Finalidad                                                              |
| ------------------- | ---------------------------------------------------------------------- |
| `npm run build`     | Compilación de producción en `dist/`: JS, HTML, CSS y JSON minificados |
| `npm run package`   | Compila, verifica y comprime en `release/valora-<versión>.zip`         |
| `npm run watch`     | Recompila al cambiar (sin minificar, con source maps incrustados)      |
| `npm run typecheck` | Ejecuta `tsc --noEmit` en modo estricto                                |
| `npm test`          | Ejecuta las pruebas unitarias (Vitest)                                 |
| `npm run test:e2e`  | Compila y ejecuta las pruebas de navegador en Chrome (Playwright)      |
| `npm run icons`     | Regenera `public/icons/*.png` (generador sin dependencias)             |
| `npm run check`     | Comprobación de tipos, pruebas y compilación                           |

Tras recompilar, pulsa el botón de recarga en la tarjeta de la extensión en `chrome://extensions`.

Las pruebas de navegador (`e2e/`) manejan el popup compilado en el Chrome instalado en la máquina, así que no hay que
descargar nada; define `PW_CHANNEL` para usar otro canal (`chrome-beta`, `msedge`) o un valor vacío para el Chromium de
Playwright (`npx playwright install chromium`). Sirven `dist/` con un sustituto de las API `chrome.*` (`e2e/stub.js`), comprueban el diseño de todas las
calculadoras disponibles en cada uno de los 31 idiomas (también de derecha a izquierda) y ejercitan las tasas en vivo por país con las respuestas
de los bancos centrales simuladas, las vistas de calendario, «y si…» y escenarios, y la exportación CSV.

### Estructura del proyecto

```
public/                 Archivos estáticos copiados a dist/ (manifiesto, HTML, CSS, iconos)
scripts/                Herramientas de compilación: build, package, minify, zip, generador de iconos e idiomas del manifiesto
src/locales/            Traducciones: 31 idiomas, un archivo JSON cada uno (en_US es la fuente)
src/core/               Lógica pura, sin DOM: analizador, matemática financiera, reglas brasileñas, calculadoras, validación
src/shared/             Ajustes, borrador, formato, i18n, feeds de bancos centrales y mercados, escenarios, CSV
src/popup/              Interfaz del popup y la vista de detalles (calendario, y si…, escenarios)
docs/                   Respuestas de la Chrome Web Store, política de privacidad y notas de localización
tests/                  Pruebas unitarias (Vitest) de core/, shared/, los idiomas, el manifiesto y la compilación
e2e/                    Pruebas de navegador (Playwright) del popup compilado
```

## Notas de diseño

### Una calculadora es dato más una función

Cada entrada de `src/core/calculators.ts` declara sus campos de entrada (tipo, límites, valor por
defecto, ejemplo), sus salidas (tipo) y una función `calculate` pura. El popup construye el formulario,
los mensajes de validación, los resultados y el texto que se copia al portapapeles a partir de esa
descripción, de modo que la interfaz no tiene código específico por calculadora. `readInputs` valida el
texto escrito campo por campo; `evaluate` ejecuta la calculadora y convierte en `null` toda salida que no
sea un número finito.

### El núcleo no sabe nada de idiomas ni de visualización

Las calculadoras devuelven números y un _tipo_ (`currency`, `percent`, `ratio`, `multiple`, `number`,
`days`); la validación informa _códigos_ de error. Las etiquetas, las unidades, los formatos numéricos
por idioma y los mensajes de error los producen `src/shared/` y el popup.

### Las tasas son fracciones

El usuario escribe `12,5 %` y se guarda como `0.125`. Toda la matemática de `src/core/finance.ts` usa
fracciones por período, así que las mismas funciones sirven para una TCAC anual y para un préstamo
mensual.

### TIR

La TIR es la tasa que anula el VAN. Para un desembolso inicial seguido de flujos no negativos, la bisección cubre el intervalo representable de factores de crecimiento. Los flujos con varios cambios de signo pueden tener varias raíces. Una búsqueda logarítmica de aproximadamente −99,9% a +109.500% refina los cambios de signo por bisección y elige la raíz detectada más cercana a cero. Las raíces muy próximas o repetidas pueden pasar inadvertidas.

### Recuperación de la inversión (payback)

La recuperación (descontada o no) interpola linealmente dentro del período en que el flujo de caja
acumulado pasa a ser no negativo, por ejemplo 2,5 períodos cuando hace falta la mitad del flujo del
tercer período. Es `null` cuando la inversión no se recupera con los flujos de caja indicados.

### Lectura de números

Cuando aparecen `.` y `,` juntos, el último es el separador decimal. Cuando solo aparece un tipo más de
una vez, es separador de miles. Cuando aparece una sola vez, es el separador decimal, salvo que sea el
separador del _otro_ idioma seguido de exactamente tres dígitos y de un grupo inicial de uno a tres
dígitos (así `1.234` es 1.234 en Brasil y 1,234 en Estados Unidos, mientras que `1.5` es 1,5 en todas
partes). Las listas de flujos de caja se separan por saltos de línea o punto y coma, nunca por comas, que
son el separador decimal en muchos idiomas.

### Tasas en vivo

`src/shared/market.ts` es el único código que toca la red, con los feeds de `src/shared/sources.ts` y el registro de
`src/shared/markets.ts`. Solo funciona cuando el usuario activa las **tasas en vivo** y Chrome concede los permisos de
host opcionales del mercado en uso.

- **Un mercado por moneda.** El mercado sigue la moneda elegida en los ajustes (las 21 monedas de `MARKETS` tienen uno). Las
  calculadoras brasileñas usan siempre Brasil, sea cual sea la moneda; las demás usan la tasa de política y el dólar de su
  propia moneda.
- **El feed del propio banco central, cuando existe:** Brasil (BCB: meta de la Selic, dólar comercial, CDI e IPCA a 12
  meses), zona euro (BCE), Estados Unidos (NY Fed: tasa efectiva de los fondos federales), Reino Unido (Banco de Inglaterra),
  Canadá (Banco de Canadá), Polonia (NBP) y las cotizaciones del Banco de Rusia, del Banco Nacional de Ucrania y del Banco
  Central de Turquía. Cuando el banco central no tiene un feed público sin clave, la tasa de política viene del BIS
  (`WS_CBPOL`), que republica la de decenas de bancos centrales, y el dólar de los tipos de referencia del BCE (Frankfurter).
  Las monedas sin feed público no tienen mercado y los campos se escriben a mano.
- **Los analizadores son puros.** Cada feed tiene un constructor de URL y un analizador (`sources.ts`) que leen CSV, JSON o
  XML; las pruebas usan respuestas capturadas de los servicios reales y todo tipo de basura.
- **Solo los hosts del mercado en uso.** `marketOrigins` da el permiso que se pide al activar las tasas o pulsar **Obtener
  tasas**; para otro mercado Chrome vuelve a preguntar. `tests/markets.test.ts` falla si el manifiesto, la política de
  seguridad y el registro discrepan sobre los hosts, y `npm run package` falla si el código menciona cualquier otra dirección.
- **Valores con fecha futura:** la serie de la Selic se publica con fechas adelantadas. Las solicitudes terminan hoy y
  `latestUntil` ignora lo fechado después de hoy.
- **Validación:** una respuesta solo se acepta si está bien formada y el valor es verosímil (tasa de política de −5 % a 300 %,
  cotización mayor que 0, inflación desde −50 %). Un feed que falla deja su valor vacío y conserva los demás.
- **Caché:** la última descarga válida de cada mercado se guarda en `chrome.storage.local` 15 minutos y para uso sin conexión.
- **Relleno de campos:** un campo con `source` en `src/core/calculators.ts` se rellena cuando está vacío (`selic`, `usdBrl`,
  `cdi`, `ipca` de Brasil; `policyRate` y `usdRate` de la moneda elegida). El botón **Usar tasas** sobrescribe los campos. Los
  campos escritos nunca se cambian a tus espaldas.
- **Desactivarlas** retira todos los permisos y borra las cifras descargadas.

### Calendarios, «y si…» y escenarios

- **Calendarios.** Una calculadora puede declarar una función `schedule` (`src/core/schedules.ts`) que detalla el resultado
  periodo a periodo: las cuotas de un préstamo (tabla Price), Price y SAC uno junto a otro, la depreciación de cada año, los
  flujos de una inversión con su valor actual y el crecimiento de un depósito. Los encabezados de columna son mensajes
  compartidos (`col_<id>`), un gráfico de líneas dibuja una columna y no se generan tablas de más de 720 filas.
- **«Y si…».** `sensitivity` (`src/core/sensitivity.ts`) recalcula un resultado con un dato numérico a ±10 % y ±20 %,
  manteniendo los demás; un dato cambiado que el campo no aceptaría da un resultado vacío, no uno erróneo.
- **Escenarios.** Los datos de una calculadora se pueden guardar con un nombre (hasta seis por calculadora, en
  `chrome.storage.local`, como números, sin depender del idioma), compararse con los actuales, recargarse o eliminarse.
- **CSV.** Los calendarios y las comparaciones se exportan a CSV con marca de orden de bytes, punto y coma y coma decimal donde
  el idioma las usa, enteros sin redondear y fracciones con hasta 15 cifras significativas y un apóstrofo delante del texto que una hoja de cálculo ejecutaría como fórmula.

### Las calculadoras brasileñas

Siguen convenciones brasileñas, simplificadas para planificar (`src/core/brazil.ts`):

- Las tasas son anuales, en base de 252 días hábiles, y un producto que paga "110 % de la Selic" paga
  110 % de la tasa _diaria_, que no es 110 % de la tasa anual. Un mes tiene 21 días hábiles.
- El impuesto a la renta sigue la tabla regresiva: 22,5 % hasta 180 días, 20 % hasta 360, 17,5 % hasta
  720 y 15 % más allá, con un mes medio de 365 ÷ 12 días (así seis meses son 183 días, en el tramo del
  20 %). Productos como LCI y LCA están exentos.
- La cuenta de ahorro (poupança) paga 0,5 % al mes mientras la meta Selic está por encima de 8,5 % anual
  y 70 % de la Selic en caso contrario (Ley 12.703/2012). La Tasa Referencial (TR) se considera cero.
- _Dólar vs Selic_ compara ambos lados antes de impuestos y halla la cotización del dólar en la que
  quedarse en dólares empata con la Selic. Supone que la inversión en dólares rinde la tasa indicada, en
  dólares.
- _Compra de dólares_ aplica el spread del banco sobre la cotización y el IOF sobre la operación, de modo
  que los dólares recibidos son $`\frac{\text{reales}}{\text{cotización}\times(1+\text{spread})\times(1+\text{IOF})}`$.

Las tasas y las reglas cambian con el tiempo: la tabla de impuestos, la regla de la poupança y las
alícuotas del IOF debe comprobarlas el usuario. El IOF y el spread son datos de entrada, no valores por
defecto.

Además:

- _Rentabilidad real_ quita el IPCA del rendimiento neto de un producto que paga una parte del CDI.
- _Coste de un empleado (CLT)_ usa $`\text{salario}\times(1+\frac{1}{12}+\frac{1}{36})\times(1+\text{cargas})+\text{beneficios}`$. Los 12 salarios cubren las vacaciones. La paga extra y el tercio adicional se reparten en el año. Introduce las cargas aplicables, inicialmente en cero y sin gravar los beneficios en este modelo.
- _Simples Nacional_ busca el tramo de los ingresos de 12 meses en el anexo y aplica $`\frac{\mathrm{RBT12}\times\text{tasa nominal}-\text{deducción}}{\mathrm{RBT12}}`$ a los ingresos del mes. Las tablas son las de la Ley Complementaria 123/2006; los cinco primeros tramos de cada anexo
  encajan (una prueba lo comprueba) y, por encima de 3,6 millones de R$, el ICMS y el ISS se pagan fuera del Simples.

Las calculadoras del grupo _Tasa de política y tipo de cambio_ usan las mismas matemáticas con un impuesto fijo y la tasa de
política de la moneda elegida. Las tablas de impuestos y las reglas cambian con el tiempo y corresponde al usuario comprobarlas.

### Modelos contables

`src/core/accounting.ts` reúne los modelos. Cada uno es una función pura con pruebas de respuestas conocidas.

- **Fleuriet** – CDG = fondos permanentes − activo no corriente; NCG = activo corriente operativo − pasivo
  corriente operativo; T = CDG − NCG. El tipo (I a VI) sale de los signos de esas tres magnitudes, y el cero
  cuenta como positivo. Definir T como CDG − NCG presupone un balance equilibrado.
- **DuPont** – 3 pasos (margen × rotación de activos × multiplicador de capital) y 5 pasos (carga fiscal ×
  carga de intereses × margen operativo × rotación de activos × multiplicador de capital). Un factor que
  dividiría entre cero, como la carga fiscal cuando el BAI es 0, se muestra como _Indefinido_.
- **Altman** – el Z-score original (límites 1,81 y 2,99) y el Z″-score para mercados emergentes (4,35 y
  5,85), ambos con los mismos datos. El valor del patrimonio es el valor de mercado en las empresas cotizadas
  y el valor contable en las demás.
- **Depreciación** – lineal, saldo decreciente doble (nunca por debajo del valor residual y sin pasar a
  lineal) y suma de los dígitos de los años.
- **Estado de resultados** – una pérdida no paga impuesto y tampoco se convierte en devolución.
- **Los bonos** se valoran en una fecha de cupón, sin intereses devengados. **SAC y Price** usan la tasa
  anual ÷ 12, como la calculadora de préstamos. Las demás (grados de apalancamiento, WACC con CAPM, EVA,
  flujo de caja libre, conversión de tasas) usan fórmulas de libro de texto.

### Clasificación de los indicadores

Una salida puede llevar una regla `rating` en `src/core/calculators.ts`, y `evaluate` la convierte en `bad`,
`neutral` o `good` (`src/core/rating.ts`). Hay tres tipos de regla:

- **Tramos** – dos límites y una dirección. Cuando más es mejor, un valor por debajo del primer límite es malo,
  uno por encima del segundo es bueno y lo que queda entre ambos, límites incluidos, es neutro. Cuando menos es
  mejor, es el reflejo. Dos límites iguales forman una prueba de signo (una pérdida es mala, un beneficio es
  bueno).
- **Frente a una entrada** – un límite puede ser el id de un campo de entrada, de modo que la TIR se compara con
  la tasa de descuento que introdujo el usuario.
- **Categorías** – un tipo de Fleuriet o una zona de Altman se asocia a una clasificación.

Los límites son reglas prácticas, y lo saludable varía según el sector, algo que la leyenda indica. Las salidas
sin regla (un precio, una cuota, una duración) mantienen el color normal.

| Indicador                         | Malo                | Neutro              | Bueno               |
| --------------------------------- | ------------------- | ------------------- | ------------------- |
| Ratio corriente                   | < 1                 | 1 – 1,5             | > 1,5               |
| Prueba ácida                      | < 0,8               | 0,8 – 1             | > 1                 |
| Ratio de efectivo                 | < 0,2               | 0,2 – 0,5           | > 0,5               |
| Deuda sobre patrimonio            | > 2                 | 1 – 2               | < 1                 |
| Cobertura de intereses            | < 1,5               | 1,5 – 3             | > 3                 |
| Ciclo de conversión de efectivo   | > 60 días           | 0 – 60 días         | < 0 días            |
| ROE                               | < 0 %               | 0 – 10 %            | > 10 %              |
| ROA                               | < 0 %               | 0 – 5 %             | > 5 %               |
| Z de Altman                       | < 1,81              | 1,81 – 2,99         | > 2,99              |
| Z″ de Altman                      | < 4,35              | 4,35 – 5,85         | > 5,85              |
| Tipo de Fleuriet                  | IV, V, VI           | III                 | I, II               |
| Beneficio, margen, VAN, EVA, FCL… | < 0                 | 0                   | > 0                 |
| TIR                               | < tasa de descuento | = tasa de descuento | > tasa de descuento |
| Índice de rentabilidad            | < 1                 | 1                   | > 1                 |

### Permisos

| Permiso                                         | Motivo                                                                                               |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `storage`                                       | Recordar tus opciones y escenarios y guardar en memoria lo que escribiste                            |
| Hosts opcionales: los feeds de bancos centrales | Descargar tasas de política y cotizaciones del dólar, solo si activas las tasas en vivo, por mercado |

Los hosts opcionales son `api.bcb.gov.br`, `data-api.ecb.europa.eu`, `markets.newyorkfed.org`, `www.bankofengland.co.uk`, `www.bankofcanada.ca`, `api.nbp.pl`, `static.nbp.pl`, `stats.bis.org`, `www.cbr.ru`, `bank.gov.ua`, `www.tcmb.gov.tr` y `api.frankfurter.dev`.

Ningún permiso de host obligatorio, ningún script de contenido y ningún service worker. La extensión no tiene nada que hacer
mientras el popup está cerrado. `tests/manifest.test.ts` falla si se añade un permiso sin su justificación en
`docs/chrome-web-store.md`, y comprueba que la política de seguridad de contenido permite conexiones a esos orígenes y a
ningún otro. `npm run package` también falla si el código empaquetado menciona cualquier dirección web fuera de los orígenes
que el manifiesto permite.

### Privacidad

Lo que escribes se usa para calcular los resultados y se descarta cuando se cierra el popup, salvo que mantengas activada la
opción **Recordar lo que escribí mientras el navegador esté abierto**. En ese caso vive en `chrome.storage.session`: solo en
la memoria del navegador, nunca escrito en disco, borrado al cerrar Chrome y eliminado al instante si desactivas la opción.
Solo tus opciones de visualización (idioma, moneda, decimales, última calculadora, si las tasas en vivo están activas) se
guardan, mediante `chrome.storage.sync`, y por eso acompañan a tu perfil de Chrome. Los escenarios solo existen cuando los
guardas, en `chrome.storage.local` (sin sincronizar), hasta que los eliminas. La extensión no hace solicitudes de red salvo
que actives las tasas en vivo, y esas solicitudes no llevan nada sobre ti. Consulta
[`docs/privacy-policy.md`](docs/privacy-policy.md).

### No es asesoramiento financiero

Los resultados son estimaciones matemáticas obtenidas con fórmulas de libro de texto. Salvo el impuesto a
la renta de las calculadoras ligadas a la Selic, ignoran impuestos, comisiones, inflación y riesgo, y las
tasas descargadas pueden estar retrasadas o ser revisadas. Consulta a un profesional cualificado antes de
tomar decisiones importantes.

### Localización

El popup está traducido a 31 idiomas: inglés, chino (simplificado y tradicional), español, hindi,
bengalí, portugués de Brasil, ruso, japonés, panyabí, maratí, telugu, turco, coreano, francés, alemán,
vietnamita, tamil, urdu, javanés, italiano, árabe, guyaratí, persa, bhoyapurí, hausa, canarés,
indonesio, polaco, malayalam y ucraniano. Por defecto el idioma sigue al del navegador, y los ajustes
permiten elegir otro, algo que `chrome.i18n` no puede hacer. Por eso las traducciones van dentro de la
extensión y las lee `src/shared/i18n.ts`, con el mismo formato de mensajes que Chrome (marcadores `$1` y
`$NOMBRE$`). Los idiomas del navegador se asocian a la traducción más cercana: `pt-PT` usa el portugués de
Brasil, `es-419` usa el español, `zh-TW`/`zh-HK` usan el chino tradicional, cualquier otro chino usa el
simplificado y todo lo demás recurre al inglés.

- **Los mensajes** están en `src/locales/<código>.json`, con el formato del `messages.json` de Chrome. El
  inglés (`en_US`) es la fuente; los demás archivos deben definir las mismas claves y marcadores.
- **Los textos propios de Chrome** (nombre, descripción, texto del botón de la barra de herramientas,
  descripción del atajo) vienen de `_locales`. La compilación genera esas carpetas a partir de
  `src/locales`, pero solo para los 26 idiomas que Chrome admite. Panyabí, urdu, javanés, bhoyapurí y hausa
  no tienen idioma de interfaz en Chrome, así que la página de extensiones de Chrome muestra inglés para
  ellos. La extensión en sí está totalmente traducida.
- **Traducción contextual.** El texto se adapta a cada mercado en lugar de traducirse palabra por palabra.
  La Selic pasa a ser la tasa de política monetaria del principal mercado del idioma (_taux directeur_,
  _Leitzins_, _ключевая ставка_, repo rate, _政策金利_ …); los productos e impuestos brasileños sin
  equivalente (_CDB_, _LCI_, _poupança_, _IOF_) conservan su nombre y se explican en la misma frase.
  [`docs/localization.md`](docs/localization.md) enumera el término usado en cada idioma.
- **El texto estático del popup** se localiza al iniciar, y otra vez cada vez que cambia el idioma, con
  `applyTranslations`, en `src/shared/i18n.ts`, mediante atributos `data-i18n` en el HTML. Los mensajes
  construidos en código usan `t("clave", sustituciones)`. Las claves se comprueban contra `en_US.json` y
  `src/shared/catalog.ts` está tipado para que un idioma al que le falte un mensaje no compile.
- **Los idiomas de derecha a izquierda** (árabe, persa, urdu) ponen `dir="rtl"` en la página y reflejan el
  diseño. Los campos numéricos, las fórmulas y los valores de los resultados siguen de izquierda a derecha.
- **Los textos de las calculadoras siguen una convención de nombres**, construida en
  `src/shared/labels.ts`: `calc_<id>_name`, `calc_<id>_desc`, `calc_<id>_formula`,
  `field_<id>_<campo>`, `out_<id>_<salida>`, `choice_<id>_<campo>_<valor>` y `group_<grupo>`. El
  compilador no puede comprobar esas claves, así que `tests/i18n.test.ts` verifica que cada calculadora,
  campo, salida y opción tenga mensaje en todos los idiomas y que no haya ningún mensaje sin usar.
- **Los números y las monedas** se formatean con `Intl.NumberFormat` en el idioma activo, siempre con
  cifras latinas, para que los resultados coincidan con las fórmulas y se puedan volver a leer. El
  analizador también acepta cifras nativas (arábigo-índicas, persas, devanagari, bengalíes, de ancho
  completo…), la agrupación india (`12,34,567`) y las marcas decimales y de millares árabes. Las
  sugerencias de moneda siguen al idioma y la región.
- **Añadir un idioma:** copia `src/locales/en_US.json` a `src/locales/<código>.json` y traduce cada
  `message` (deja los bloques `placeholders` como están); añade una entrada a `LOCALES`, en
  `src/shared/locales.ts` (código, nombre en el propio idioma, etiqueta de idioma, dirección); añade el
  import y la entrada en `src/shared/catalog.ts`. Si Chrome admite el idioma como idioma de interfaz,
  añade también el código a `MANIFEST_LOCALES`, en `scripts/manifest-locales.mjs`. Las pruebas comprueban
  entonces que el archivo nuevo tiene las mismas claves y marcadores que el inglés, que está traducido y
  no es una copia, que se conservan los nombres de los productos brasileños, que no hay ningún mensaje sin
  usar y que la descripción cabe en el límite de 132 caracteres de la Web Store.
- **Probar un idioma:** elígelo en los ajustes, o inicia Chrome con `--lang=pt-BR` para probar la
  elección automática.
- **Estado de la revisión:** las traducciones no han sido revisadas por hablantes nativos; consulta
  [`docs/localization.md`](docs/localization.md).

### Añadir una calculadora

1. Añade una entrada a `src/core/calculators.ts` (campos, salidas, `calculate`) y a la lista
   `CALCULATORS`. Reutiliza las funciones de `src/core/finance.ts` siempre que puedas y añade pruebas con
   respuestas conocidas en `tests/calculators.test.ts`.
2. Añade sus mensajes a todos los idiomas, siguiendo la convención de nombres anterior (`npm test` indica
   qué falta).
3. Ejecuta `npm run check`.

## Licencia

Apache License 2.0. Consulta [`LICENSE.md`](LICENSE.md).
