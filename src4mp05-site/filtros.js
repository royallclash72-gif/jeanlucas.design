const filtros = document.querySelector(".tabs");
filtros.hidden = false;
filtros.addEventListener("click", (event) => {
  const botao = event.target.closest("button[data-filtro]");
  if (!botao) return;
  for (const item of filtros.querySelectorAll("button")) {
    item.setAttribute("aria-pressed", String(item === botao));
  }
  for (const card of document.querySelectorAll("[data-tipo]")) {
    card.hidden = botao.dataset.filtro !== "Todos" && card.dataset.tipo !== botao.dataset.filtro;
  }
});