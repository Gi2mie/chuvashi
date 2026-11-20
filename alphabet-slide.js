{
  const choices = document.querySelector("#yazyk .alphabet-choices");
  let selected = choices?.querySelector('[aria-pressed="true"]');

  choices?.addEventListener("click", event => {
    const button = event.target.closest("button[aria-controls]");
    if (!button || button === selected) return;

    document.getElementById(selected.getAttribute("aria-controls")).hidden = true;
    selected.setAttribute("aria-pressed", "false");

    document.getElementById(button.getAttribute("aria-controls")).hidden = false;
    button.setAttribute("aria-pressed", "true");
    selected = button;
  });
}
