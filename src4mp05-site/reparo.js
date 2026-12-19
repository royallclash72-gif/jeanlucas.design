const atual = document.querySelector("#restante");
const maximo = document.querySelector("#maxima");
const resultado = document.querySelector("#resultado");
function calcular() {
  const a = atual.valueAsNumber;
  const m = maximo.valueAsNumber;
  if (![a, m].every(Number.isSafeInteger) || a < 0 || m < 1 || m > 1000000 || a > m) {
    resultado.textContent = "Use números inteiros. A durabilidade restante deve ficar entre zero e a máxima (até 1.000.000).";
    return;
  }
  const falta = m - a;
  resultado.textContent = falta
    ? Math.ceil(falta / 2) + " XP · cerca de " + Math.ceil(falta / 20) + " s · +" + falta + " de durabilidade"
    : "Item inteiro. Nenhum ponto de XP será gasto.";
}
for (const campo of [atual, maximo]) campo.addEventListener("input", calcular);
for (const botao of document.querySelectorAll("[data-valores]")) {
  botao.addEventListener("click", () => {
    [atual.value, maximo.value] = botao.dataset.valores.split(",");
    calcular();
  });
}
calcular();
