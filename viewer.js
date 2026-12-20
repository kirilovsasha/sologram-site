(() => {
  const dialog = document.querySelector("#viewer");
  const zoom = dialog.querySelector(".zoom");
  function resizeImage(large) {
    zoom.setAttribute("aria-pressed", String(large));
    zoom.textContent = large ? "Уместить" : "Увеличить";
    dialog.classList.toggle("large", large);
    dialog.querySelector(".pan").scrollTo(0,0);
  }
  zoom.onclick = () => resizeImage(!dialog.classList.contains("large"));
  dialog.querySelector("img").onclick = zoom.onclick;
  document.querySelectorAll(".phone, .guide-shot a, .walkthrough a").forEach((link) => {
    link.onclick = (event) => {
      if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const image = dialog.querySelector("img");
      image.src = link.href;
      image.alt = link.querySelector("img").alt;
      dialog.showModal();
      resizeImage(false);
    };
  });
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
})();
