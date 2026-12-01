// Contact form on the FAQ page. Messages go through /api/contact.

export function createContactForm({ dom, t, endpoint = "./api/contact" }) {
  function setFormStatus(message, isError = false) {
    if (!dom.contactFormStatus) return;
    dom.contactFormStatus.textContent = message;
    dom.contactFormStatus.classList.toggle("is-error", isError);
  }

  async function submit(event) {
    event.preventDefault();
    const button = dom.contactSubmitButton;
    if (!dom.contactForm || !button || button.disabled) return;

    const formData = new FormData(dom.contactForm);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      message: String(formData.get("message") || "").trim(),
      consent: formData.get("consent") === "on",
      // Honeypot field: real visitors leave it empty.
      website: String(formData.get("website") || ""),
    };

    button.disabled = true;
    button.textContent = t("contactSending");
    setFormStatus("");

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`Contact service returned ${response.status}.`);
      dom.contactForm.reset();
      setFormStatus(t("contactSent"));
    } catch (error) {
      console.error("Contact form error:", error);
      setFormStatus(t("contactError"), true);
    } finally {
      button.disabled = false;
      button.textContent = t("contactSubmitCta");
    }
  }

  return {
    bind() {
      dom.contactForm?.addEventListener("submit", submit);
    },
    reset() {
      setFormStatus("");
    },
  };
}
