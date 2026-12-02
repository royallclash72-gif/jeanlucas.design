// Preencha o ID público do bloco responsivo após a aprovação do site.
// O script do AdSense já está no cabeçalho das páginas dos addons.
const configuracaoAdSense = {
  editor: "ca-pub-6500459509436940",
  bloco: ""
};

function carregarAnuncio() {
  const { editor, bloco } = configuracaoAdSense;
  const area = document.querySelector("[data-publicidade]");
  if (!area || location.protocol !== "https:" || !/^ca-pub-\d{16}$/.test(editor) || !/^\d+$/.test(bloco)) return;

  const unidade = document.createElement("ins");
  unidade.className = "adsbygoogle";
  unidade.style.display = "block";
  unidade.dataset.adClient = editor;
  unidade.dataset.adSlot = bloco;
  unidade.dataset.adFormat = "auto";
  unidade.dataset.fullWidthResponsive = "true";
  area.append(unidade);
  area.hidden = false;

  (window.adsbygoogle = window.adsbygoogle || []).push({});
}

carregarAnuncio();
