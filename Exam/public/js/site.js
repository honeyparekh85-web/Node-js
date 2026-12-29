document.querySelectorAll('form[data-confirm]').forEach((form) => {
  form.addEventListener('submit', (event) => {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  });
});

document.querySelectorAll('[data-count]').forEach((field) => {
  const output = document.getElementById(field.dataset.count);
  if (!output) return;
  const updateCount = () => { output.textContent = `${field.value.length.toLocaleString()} characters`; };
  field.addEventListener('input', updateCount);
  updateCount();
});
