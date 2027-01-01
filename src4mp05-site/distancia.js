const medidor = document.querySelector('#calculadora');
function medir() {
  const campos = medidor.elements;
  const resultado = medidor.querySelector('output');
  const eixos = ['x','y','z'].map(k => campos[k].valueAsNumber);
  if (!eixos.every(Number.isFinite)) {
    resultado.value = 'Preencha os três eixos.';
    return;
  }
  const d = Math.hypot(...eixos);
  const mensagem = d <= 24 ? 'Perto demais para o reforço. Afaste-se para além de 24 blocos.' :
    d > Number(campos.raio.value) ? 'Fora do raio escolhido. Aproxime o ponto de espera.' :
    'Dentro da faixa de distância do reforço.';
  resultado.value = d.toLocaleString('pt-BR', {maximumFractionDigits: 3}) + ' blocos · ' + mensagem;
}
medidor.addEventListener('input', medir);
medidor.addEventListener('submit', e => { e.preventDefault(); medir(); });
medir();
