// Configuração do responsável pelo site.
// 1. Publique o site e cadastre o domínio em "Sites" no AdSense. Para verificar a
//    propriedade, publique o ads.txt fornecido pelo Google na raiz do domínio.
// 2. Revise a página de privacidade e configure "Privacidade e mensagens" no
//    AdSense para as regiões atendidas. Deixe os anúncios automáticos desligados
//    para manter as posições manuais deste catálogo.
// 3. Quando o site estiver "Pronto", crie um bloco de display responsivo. Copie
//    data-ad-client e data-ad-slot para os campos abaixo e publique este arquivo.
const configuracaoAdSense = {
  editor: "",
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

  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + editor;
  script.onerror = () => { area.hidden = true; };
  document.head.append(script);
  (window.adsbygoogle = window.adsbygoogle || []).push({});
}

carregarAnuncio();
