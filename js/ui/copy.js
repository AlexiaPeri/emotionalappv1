// Puts the current language's text into the page. To add a translated label:
// add the key to js/core/app-config.js (both languages) and one line here.

// [dom key, i18n key]: sets textContent.
const TEXT_BINDINGS = [
  ["title", "title"],
  ["firstWelcome", "firstWelcome"],
  ["firstGuidePrompt", "firstGuidePrompt"],
  ["firstGuideButton", "firstGuideCta"],
  ["homeStartBtn", "homeCta"],
  ["introTitle", "introTitle"],
  ["durationPrompt", "durationPrompt"],
  ["setupSubtitle", "setupSubtitle"],
  ["durationSectionLabel", "durationSectionLabel"],
  ["durationRecommendedValue", "durationRecommendedValue"],
  ["durationRecommendedLabel", "durationRecommendedLabel"],
  ["durationCustomLabel", "durationCustomLabel"],
  ["durationCustomDetail", "durationCustomDetail"],
  ["customDurationTitle", "customDurationTitle"],
  ["customDurationRange", "customDurationRange"],
  ["customDurationCancel", "customDurationCancel"],
  ["customDurationDone", "customDurationDone"],
  ["openingSectionLabel", "openingSectionLabel"],
  ["openingQuietTitle", "openingQuietTitle"],
  ["openingQuietDetail", "openingQuietDetail"],
  ["openingGuidedTitle", "openingGuidedTitle"],
  ["openingGuidedDetail", "openingGuidedDetail"],
  ["openingFullTitle", "openingFullTitle"],
  ["openingFullDetail", "openingFullDetail"],
  ["voiceSectionLabel", "voiceSectionLabel"],
  ["voiceFemaleTitle", "voiceFemaleTitle"],
  ["voiceMaleTitle", "voiceMaleTitle"],
  ["movementRemindersTitle", "movementRemindersTitle"],
  ["movementRemindersDetail", "movementRemindersDetail"],
  ["openingGuidanceLabel", "openingPreparing"],
  ["openingMissingTitle", "openingMissingTitle"],
  ["openingSkipButton", "openingSkipCta"],
  ["openingBeginButton", "openingMissingBeginCta"],
  ["practiceLiveCopy", "practiceLiveCopy"],
  ["closingCopy", "closingCopy"],
  ["closingGuidanceLabel", "closingGuidanceLabel"],
  ["postClosingCopy", "postClosingCopy"],
  ["practiceKickoff", "practiceTitle"],
  ["practiceTitle", "practiceTitle"],
  ["practiceLead", "practiceLead"],
  ["practiceBody", "practiceBody"],
  ["sessionContinueButton", "sessionContinuePracticeCta"],
  ["sessionFinishButton", "sessionClosePracticeCta"],
  ["sessionWriteLabel", "sessionWriteCta"],
  ["sessionEndButton", "sessionEndCta"],
  ["practiceRemindButton", "remindPracticeCta"],
  ["practiceCompleteButton", "completePracticeCta"],
  ["introReturnButton", "introReturnCta"],
  ["groundKicker", "groundCta"],
  ["groundButton", "safetyStopCta"],
  ["groundTitle", "groundTitle"],
  ["groundGuidanceLabel", "groundGuidanceLabel"],
  ["groundEndGuidanceButton", "groundEndGuidanceCta"],
  ["groundBetterButton", "groundBetterCta"],
  ["groundMoreButton", "groundMoreCta"],
  ["supportTitle", "supportTitle"],
  ["supportContinueButton", "supportContinueCta"],
  ["breathingEndButton", "breathingEndCta"],
  ["endMessage", "endMessage"],
  ["reflectTitle", "reflectTitle"],
  ["notesTitle", "notesTitle"],
  ["notesListTitle", "notesTitle"],
  ["notesAddTodayButton", "notesAddTodayCta"],
  ["notesReadButton", "notesReadCta"],
  ["notesEmpty", "notesEmpty"],
  ["notesPrivacy", "notesPrivacy"],
  ["faqIntro", "faqIntro"],
  ["contactTitle", "contactTitle"],
  ["contactCta", "contactCta"],
  ["contactBackButton", "contactBackCta"],
  ["contactFormTitle", "contactFormTitle"],
  ["contactFormIntro", "contactFormIntro"],
  ["contactNameLabel", "contactNameLabel"],
  ["contactEmailLabel", "contactEmailLabel"],
  ["contactMessageLabel", "contactMessageLabel"],
  ["contactConsentLabel", "contactConsentLabel"],
  ["contactPrivacyNote", "contactPrivacy"],
  ["howTitle", "howTitle"],
];

const NAV_LABELS = {
  practice: "navStart",
  intro: "navGuide",
  faq: "navFaq",
  notes: "navNotes",
};

export function applyCopy(dom, t) {
  for (const [domKey, textKey] of TEXT_BINDINGS) {
    if (dom[domKey]) dom[domKey].textContent = t(textKey);
  }
  dom.pageButtons.forEach((button) => {
    const key = NAV_LABELS[button.dataset.view];
    if (key) button.textContent = t(key);
  });
  // Static, trusted strings from app-config.js that contain line breaks or links.
  if (dom.welcome) dom.welcome.innerHTML = t("welcome").replace(/\n/g, "<br>");
  if (dom.howText) dom.howText.innerHTML = t("howText");
  if (dom.reflectInput) dom.reflectInput.placeholder = t("reflectPlaceholder");
  if (dom.reflectSendButton) dom.reflectSendButton.setAttribute("aria-label", t("reflectSendLabel"));
  if (dom.contactSubmitButton && !dom.contactSubmitButton.disabled) {
    dom.contactSubmitButton.textContent = t("contactSubmitCta");
  }
}

export function renderIntro(container, paragraphs) {
  if (!container) return;
  container.replaceChildren();
  paragraphs.forEach((paragraph) => {
    const node = document.createElement("p");
    const step = paragraph.match(/^(\d+\.)\s*(.*)$/);
    if (step) {
      const number = document.createElement("span");
      number.className = "intro-step-number";
      number.textContent = step[1];
      node.appendChild(number);
      node.append(` ${step[2]}`);
    } else {
      node.textContent = paragraph;
    }
    container.appendChild(node);
  });
}

export function renderFaq(container, items) {
  if (!container) return;
  container.replaceChildren();
  items.forEach((item, index) => {
    const entry = document.createElement("article");
    entry.className = "faq-item";

    const answerId = `faq-answer-${index}`;
    const question = document.createElement("button");
    question.className = "faq-question";
    question.type = "button";
    question.textContent = item.q;
    question.setAttribute("aria-expanded", "false");
    question.setAttribute("aria-controls", answerId);

    const answer = document.createElement("div");
    answer.className = "faq-answer";
    answer.id = answerId;
    answer.textContent = item.a;

    question.addEventListener("click", () => {
      const open = entry.classList.toggle("open");
      question.setAttribute("aria-expanded", String(open));
    });

    entry.append(question, answer);
    container.appendChild(entry);
  });
}

// The first tip starts the breathing exercise.
export function renderSupportTips(container, tips, onStartBreathing) {
  if (!container) return;
  container.replaceChildren();
  tips.forEach((tip, index) => {
    const item = document.createElement("li");
    if (index === 0) {
      item.className = "support-breathing-item";
      const button = document.createElement("button");
      button.className = "support-breathing-btn";
      button.type = "button";
      button.textContent = tip;
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        onStartBreathing();
      });
      item.appendChild(button);
    } else {
      item.textContent = tip;
    }
    container.appendChild(item);
  });
}
