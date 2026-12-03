document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector<HTMLFormElement>('form#whatsapp-form');
  const resultDiv = document.getElementById('form-result');

  if (!form || !resultDiv) {
    console.error('WhatsApp form not found.');
    return;
  }

  const submitButton = form.querySelector<HTMLInputElement>('input[type="submit"]');
  const checkbox = form.querySelector<HTMLInputElement>('input[name="test-accept"]');
  const submitLabel = submitButton ? submitButton.value : '';

  form.addEventListener('submit', async e => {
    e.preventDefault();
    resultDiv.classList.remove('form-error');

    // Say what's missing here rather than waiting for the gate to refuse it.
    if (checkbox && !checkbox.checked) {
      resultDiv.textContent = 'Tick the box to agree to the Code of Conduct first.';
      resultDiv.classList.add('form-error');
      checkbox.focus();
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.value = 'Submitting...';
    }
    resultDiv.textContent = '';

    const formData = new FormData(form);
    // URLSearchParams takes a FormData, but TypeScript's DOM types don't say so.
    const data = new URLSearchParams(formData as unknown as Record<string, string>);

    try {
      const response = await fetch('/.netlify/functions/whatsapp-gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: data,
      });

      const json: { link: string; error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(json.error || 'An unknown error occurred.');
      }
      
      // Go to the invite, with the link left on the page in case the redirect doesn't happen.
      form.style.display = 'none';
      resultDiv.innerHTML = `🎉 Success! If you are not redirected automatically, <a href="${json.link}" target="_blank" rel="noopener noreferrer">click here to join the WhatsApp group</a>.`;
      
      try {
        window.location.href = json.link;
      } catch (redirectError) {
        console.error("Redirect failed:", redirectError);
        // The link is already displayed, so no further action is needed.
      }

    } catch (error) {
      resultDiv.textContent = `Error: ${error instanceof Error ? error.message : error}`;
      resultDiv.classList.add('form-error');
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.value = submitLabel;
      }
    }
  });
});
