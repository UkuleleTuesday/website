// Fills the contact form's hidden "subject" field, which Netlify Forms uses as
// the subject line of the notification email, so each enquiry arrives titled
// with what it is about and who sent it (see src/components/ContactForm.astro).
(function () {
  const form = document.querySelector<HTMLFormElement>('form#contact');
  if (!form) return;

  form.addEventListener('submit', () => {
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null;
    const subject = field('subject');
    const type = field('enquiry-type')?.value.trim();
    const name = field('your-name')?.value.trim();
    if (subject && type && name) {
      subject.value = `Website enquiry: ${type} from ${name}`;
    }
  });
})();
