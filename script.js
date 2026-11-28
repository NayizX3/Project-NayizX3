document.addEventListener('DOMContentLoaded', () => {
  // Interaction 1: show/hide the contact form without leaving the page.
  const formToggle = document.querySelector('#form-toggle');
  const contactForm = document.querySelector('#contact-form');

  formToggle.addEventListener('click', () => {
    const isExpanded = formToggle.getAttribute('aria-expanded') === 'true';
    formToggle.setAttribute('aria-expanded', String(!isExpanded));
    contactForm.hidden = isExpanded;
    formToggle.textContent = isExpanded ? 'Show contact form' : 'Hide contact form';
    if (isExpanded) formToggle.focus();
  });

  // Interaction 2: validate required fields and announce errors accessibly.
  const fields = [
    { input: document.querySelector('#name'), error: document.querySelector('#name-error'), message: 'Please enter your name.' },
    { input: document.querySelector('#email'), error: document.querySelector('#email-error'), message: 'Please enter a valid email address.' },
    { input: document.querySelector('#subject'), error: document.querySelector('#subject-error'), message: 'Please enter a subject.' },
    { input: document.querySelector('#message'), error: document.querySelector('#message-error'), message: 'Please enter your message.' }
  ];
  const sourceInputs = [...document.querySelectorAll('input[name="source"]')];
  const sourceError = document.querySelector('#source-error');

  function setError(input, error, message) {
    input.setAttribute('aria-invalid', String(Boolean(message)));
    error.textContent = message;
    error.classList.toggle('is-visible', Boolean(message));
  }

  fields.forEach(({ input, error, message }) => {
    input.addEventListener('input', () => {
      const fieldMessage = !input.value.trim()
        ? message
        : (input.type === 'email' && !input.validity.valid ? 'Please enter a valid email address.' : '');
      setError(input, error, fieldMessage);
    });
  });

  sourceInputs.forEach((input) => {
    input.addEventListener('change', () => {
      if (sourceInputs.some((option) => option.checked)) {
        sourceInputs.forEach((option) => option.removeAttribute('aria-invalid'));
        sourceError.textContent = '';
        sourceError.classList.remove('is-visible');
      }
    });
  });

  contactForm.addEventListener('submit', (event) => {
    let firstInvalid = null;
    fields.forEach(({ input, error, message }) => {
      const fieldMessage = !input.value.trim()
        ? message
        : (input.type === 'email' && !input.validity.valid ? 'Please enter a valid email address.' : '');
      setError(input, error, fieldMessage);
      if (fieldMessage && !firstInvalid) firstInvalid = input;
    });

    if (!sourceInputs.some((option) => option.checked)) {
      sourceInputs.forEach((option) => option.setAttribute('aria-invalid', 'true'));
      sourceError.textContent = 'Please choose how you heard about me.';
      sourceError.classList.add('is-visible');
      if (!firstInvalid) firstInvalid = sourceInputs[0];
    }

    if (firstInvalid) {
      event.preventDefault();
      firstInvalid.focus();
    }
  });
});
