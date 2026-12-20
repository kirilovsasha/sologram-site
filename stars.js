for (const code of document.querySelectorAll("main code")) {
  const button = document.createElement("button");
  const command = code.textContent;
  button.className = "copy-command";
  button.textContent = command + " ⧉";
  button.title = "Скопировать " + command;
  button.setAttribute("aria-label",button.title);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(command);
      button.textContent = "Скопировано";
      setTimeout(() => { button.textContent = command + " ⧉"; },1800);
    } catch { window.prompt("Скопируйте команду", command); }
  };
  code.replaceWith(button);
}
