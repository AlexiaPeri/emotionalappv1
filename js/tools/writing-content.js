import { I18N } from "../core/app-config.js";

function lines(...values) {
  return values.filter(Boolean).join("\n");
}

function guide(lang) {
  return I18N[lang].introReadText.join("\n\n");
}

function faq(lang) {
  return I18N[lang].faqItems
    .map((item, index) => `${index + 1}. ${item.q}\n${item.a}`)
    .join("\n\n");
}

function supportList(lang) {
  return lines(
    I18N[lang].supportTitle,
    "",
    ...I18N[lang].supportTips,
  );
}

const EN_FIRST_SESSION_AUDIO = `Welcome to your first session of Emerge.

The most important thing is to let yourself be as you are. Do not try to change or push what you feel. If you become bored, self-conscious, or uncomfortable, notice that too. There is no need to judge yourself or perform. Keep bringing your attention back to what you feel.

Let your body take part. As you express yourself with your voice, allow yourself to move in whatever way feels natural.

The practice is simple. Say a short sentence about how you feel. The app changes “I” to “you” where needed and repeats the sentence back to you. Then say it again. Stay with the sentence until another one arises naturally as your feelings change.

If it becomes too intense, tap “I need support.” You can stop at any time.

Now, let’s begin.

Close your eyes if that feels comfortable. Take a slow breath in, then breathe out through your mouth. Bring your attention inward. What do you feel?`;

const EN_RETURNING_SESSION_AUDIO = `Close your eyes if that feels comfortable. Take a slow breath in, then breathe out through your mouth. Bring your attention inward. What do you feel?`;

export const WRITING_EN_FINAL_REVISION = 1;

// Canonical English V1 copy. This migrates the browser-only studio draft into
// the reviewed source of truth after the 23 September 2026 export.
export const WRITING_EN_FINAL_TEXTS = {
  "brand-home": lines(
    `Name: ${I18N.en.title}`,
    `Main line: ${I18N.en.homeTagline}`,
    `Button: ${I18N.en.homeCta}`,
    `Secondary line: ${I18N.en.homeSecondary}`,
  ),
  "first-launch-written": lines(
    I18N.en.firstWelcome,
    I18N.en.firstGuidePrompt,
    `Button: ${I18N.en.firstGuideCta}`,
  ),
  "written-guide": guide("en"),
  faq: faq("en"),
  "audio-first-welcome": EN_FIRST_SESSION_AUDIO,
  "audio-returning-opening": EN_RETURNING_SESSION_AUDIO,
  "audio-closing": I18N.en.closingAudioText,
  "audio-grounding": I18N.en.groundText,
  "navigation-common": lines(
    `Navigation: ${I18N.en.navStart} · ${I18N.en.navGuide} · ${I18N.en.navFaq} · ${I18N.en.navNotes}`,
    `Home: ${I18N.en.homeCta}`,
    `End: ${I18N.en.sessionEndCta}`,
  ),
  "duration-setup": lines(
    I18N.en.durationPrompt,
    `${I18N.en.durationRecommendedValue} · ${I18N.en.durationRecommendedLabel}`,
    `${I18N.en.durationCustomLabel} · 3–60 min`,
    `Error: ${I18N.en.durationError}`,
  ),
  "live-practice": lines(
    I18N.en.practiceLiveCopy,
    I18N.en.remindPracticeCta,
    I18N.en.completePracticeCta,
    I18N.en.safetyStopCta,
  ),
  "closing-interface": lines(
    I18N.en.closingCopy,
    I18N.en.sessionContinuePracticeCta,
    I18N.en.sessionClosePracticeCta,
    I18N.en.sessionWriteCta,
    I18N.en.sessionEndCta,
    I18N.en.endMessage,
  ),
  "grounding-interface": lines(
    I18N.en.groundGuidanceLabel,
    I18N.en.groundEndGuidanceCta,
    I18N.en.groundBetterCta,
    I18N.en.groundMoreCta,
  ),
  "support-list": supportList("en"),
  "breathing-interface": lines(
    I18N.en.breathingIn,
    I18N.en.breathingOut,
    I18N.en.breathingEndCta,
  ),
  "reflection-notes": lines(
    I18N.en.reflectTitle,
    I18N.en.reflectPlaceholder,
    I18N.en.reflectSendLabel,
    I18N.en.reflectSaved,
    I18N.en.notesAddTodayCta,
    I18N.en.notesReadCta,
    I18N.en.notesEmpty,
    I18N.en.notesPrivacy,
  ),
  "permissions-errors": lines(
    I18N.en.listening,
    I18N.en.speaking,
    I18N.en.noMic,
    I18N.en.microphoneDisclosure,
    I18N.en.recognitionError,
    I18N.en.networkError,
    I18N.en.retryCta,
    I18N.en.durationError,
    I18N.en.reflectEmptyStatus,
  ),
  "safety-boundaries": lines(
    "SHORT VERSION",
    I18N.en.safetyShort,
    "",
    "FULL VERSION",
    I18N.en.safetyFull,
  ),
  "contact-support": lines(
    I18N.en.contactTitle,
    I18N.en.contactCta,
    I18N.en.contactBoundary,
  ),
};

function originalWebsiteCopy() {
  return lines(
    "ORIGINAL WEBSITE COPY · ARCHIVED 1 AUGUST 2026",
    "",
    "METADATA",
    "Title: Emerge",
    "Description: A voice-based and embodied emotional release practice.",
    "",
    "HERO",
    "Voice-based and embodied emotional release",
    "",
    "Emerge",
    "",
    "A simple practice to release your emotions.",
    "",
    "When emotion hits, the mind often reaches for distraction. Emerge offers another reflex: speak what is true, get out of the thinking mind, and let the feeling move through you.",
    "",
    "A private space for emotional release. Minimal, direct, and built for the moment you need it.",
    "",
    "MAIN STATEMENT",
    "Give your emotions a safe space to be released.",
    "",
    "Emerge is made for the moment when you feel too full, too tense, too charged, or too caught in your head.",
    "",
    "Instead of scrolling away from the feeling, you enter a short voice-based practice that helps you connect to yourself and make emotional space within you.",
    "",
    "The experience is inspired by repetition practices such as Meisner: simple, embodied, and focused on what is alive right now.",
    "",
    "PRACTICE PRINCIPLE 1",
    "Move from analysis into feeling",
    "",
    "Emotions shift when they are expressed, not endlessly analyzed. Emerge helps you leave the loop of thinking and come back to direct experience.",
    "",
    "PRACTICE PRINCIPLE 2",
    "Release without performing",
    "",
    "No perfect wording, no pressure to make sense, no need to explain yourself. Just a contained space to express what is there and let the pressure soften.",
    "",
    "CLOSING STATEMENT",
    "Don't ignore your emotions. Turn toward yourself, say what is there, and let something open.",
    "",
    "CREDIT",
    "Created by Alexia Perineau",
  );
}

export const WRITING_CATEGORIES = [
  { id: "foundation", label: "Fondations" },
  { id: "audio", label: "Guidances audio" },
  { id: "experience", label: "Parcours dans l’app" },
  { id: "safety", label: "Confiance et sécurité" },
  { id: "launch", label: "Bêta et lancement" },
];

export const WRITING_PRIORITIES = {
  now: {
    label: "À écrire maintenant",
    shortLabel: "Maintenant",
    description: "Le cœur de la voix et de la compréhension d’Emerge.",
  },
  beta: {
    label: "Avant la bêta",
    shortLabel: "Bêta",
    description: "Les textes nécessaires pour une expérience complète et sûre.",
  },
  later: {
    label: "Pour le lancement",
    shortLabel: "Plus tard",
    description: "Les textes publics à préparer après validation du produit.",
  },
};

export const WRITING_STATUSES = [
  { id: "write", label: "À écrire" },
  { id: "review", label: "À revoir" },
  { id: "draft", label: "Brouillon" },
  { id: "final", label: "Validé" },
];

export const WRITING_FR_TRANSLATION_REVISION = 2;

export const WRITING_FR_TRANSLATIONS = {
  faq: `1. Pourquoi rester avec la même phrase ?
Tu répètes afin de :
- lâcher la pensée, puisque tu n'as plus besoin de décider quoi dire, ce qui te permet d'être davantage en contact avec tes émotions ;
- te concentrer sur une seule émotion et l'approfondir, ce qui est la meilleure façon de la traverser.

2. Quand dois-je changer de phrase ?
Seulement lorsqu'une autre phrase apparaît d'elle-même et semble plus honnête dans ton corps.

3. Et si ma phrase ne correspond plus à ce que je ressens, mais qu'aucune nouvelle phrase n'est apparue ?
Ce n'est pas un problème de continuer à dire une phrase qui ne correspond plus exactement à ce que tu ressens. Le fait de la dire t'a aidé à laisser sortir quelque chose et à évoluer ; rester avec elle peut donc encore être bénéfique. Le but est de relâcher, pas d'exprimer parfaitement ce que tu ressens.

4. Et si je ne sais pas ce que je ressens ?
Dans ce cas, décris une sensation corporelle. Par exemple : « Je sens de la chaleur dans mes mains », « Je sens des picotements dans mon ventre » ou « Je sens quelque chose dans ma poitrine ».

5. Et si je ressens plusieurs choses à la fois ?
Concentre-toi simplement sur ce qui semble le plus présent. Tu pourras toujours revenir aux autres émotions plus tard.

6. Est-ce que je dois bouger ?
Oui, fais circuler tes émotions dans ton corps et exprime-les par le mouvement. Tu peux aussi rester dans une position de repos si cela te semble juste, mais invite tout de même ton corps à bouger. Essaie de le laisser bouger sans restriction.

7. Et si cela devient trop intense ?
La pratique peut être intense et permettre d'aller très profondément dans ce que tu ressens. Cependant, si c'est trop, appuie sur le bouton d'aide : une guidance t'aidera à revenir au calme.

8. Pourquoi devrais-je faire cette pratique ?
Fais-la pour toi et pour ton entourage. Traverser tes émotions peut rendre la vie de chacun plus sincère, plus paisible, plus connectée et plus présente.

9. Est-ce une thérapie ?
Non. Emerge est une pratique guidée d'expression émotionnelle. Ce n'est ni un soin médical, ni une psychothérapie, ni un service d'urgence.`,
  "audio-closing": `Allonge-toi ou assieds-toi confortablement. Ferme les yeux. Laisse à ton corps un moment pour intégrer. Inspire profondément, puis expire par la bouche. Reste aussi longtemps que tu en as besoin.`,
  "audio-returning-opening": `Ferme les yeux. Inspire profondément, puis expire par la bouche. Tourne ton attention vers l'intérieur. Comment te sens-tu ?`,
  "audio-grounding": `Fais une pause. Trouve la position la plus confortable possible. Laisse ton corps devenir aussi lourd qu'il en a besoin. Pose tes mains sur ta poitrine. Observe ta respiration. Laisse l'expiration s'allonger un peu. Sens le support sous ton corps. Laisse ton corps se déposer à son propre rythme. Reste ici aussi longtemps que tu en as besoin.`,
  "written-guide": `Exprime tes émotions, sans les expliquer ni les analyser, afin qu'elles puissent circuler en profondeur.

Comment faire :

1. Porte ton attention sur ton corps.

2. Dis une phrase simple qui exprime ce que tu ressens, sans donner d'explication.

3. Écoute l'app te la répéter, puis répète-la à ton tour.

Par exemple : tu dis « Je suis triste », l'app dit « Tu es triste », tu répètes « Je suis triste », l'app dit « Tu es triste », etc.

4. Continue à répéter. Bouge ton corps. Lâche prise.

5. Lorsque tes émotions changent, tu peux changer ce que tu dis pour que ta phrase corresponde à ton nouvel état. Ne cherche pas à changer : laisse le changement se produire, s'il se produit. Accepte de rester un moment avec la même émotion.

6. Répète ou change de phrase autant de fois que tu le souhaites. N'essaie pas de faire parfaitement. Ce qui compte, c'est que ce que tu dis t'aide à lâcher prise, même si cela ne correspond pas exactement à ce que tu ressens.

Pendant toute la pratique, invite ton corps à bouger. Ne retiens rien. Exprime-toi pleinement, dis ce que tu as envie de dire, concentre-toi, répète, avance avec courage, fais face à ce qui se présente, lâche prise, sois toi-même !

La pratique t'invite à ressentir toutes les émotions, y compris les plus difficiles. Si tu restes avec elles suffisamment longtemps, elles finiront probablement par évoluer. Mais si tout devient trop intense et que tu as besoin de t'arrêter et de t'ancrer, appuie sur le bouton d'aide : une guidance t'accompagnera dans un retour en douceur.`,
  "audio-first-welcome": `Bienvenue dans ta première session de Miur.
Fais confiance au processus, même si, au début, tu ressens simplement de l'ennui. Je te promets que si tu traverses patiemment ce moment, tu trouveras une véritable libération. Il te faudra aussi du courage. Tu auras peut-être besoin de faire face à des choses difficiles. Dans ce cas, là encore, fais confiance au processus. Tu finiras par traverser ce qui se présente. Surtout, sois libre. Ne juge pas tes émotions. Tourne ton attention vers l'intérieur et ressens.
Voici comment cela fonctionne. Écoute ce qui se passe à l'intérieur de toi. Dis une phrase qui exprime ce que tu ressens. Cela peut être n'importe quoi, de « Je me sens triste » à « J'ai envie d'exploser », « Je me sens grandir » ou « Je suis enthousiaste ». Juste après ta phrase, la voix de l'app te la répétera. Répète-la à ton tour, puis continue cet aller-retour.
Répéter la même phrase te permettra d'approfondir ton émotion, ce qui est nécessaire pour la relâcher. Cela t'aidera également à sortir du mental, qui te maintient souvent dans une impasse.
Lorsque ton émotion a changé et qu'une autre phrase apparaît, passe simplement à la répétition de cette nouvelle phrase.
Ne cherche pas à changer ton émotion ou ta phrase, même si tu t'ennuies. Le changement doit se produire spontanément.
Pendant la pratique, bouge ton corps. Cela t'aidera vraiment, alors laisse-le bouger librement. Tu peux pratiquer dans la position de ton choix : au sol, sur une chaise ou debout.
Si tu ressens le besoin de t'arrêter immédiatement et de revenir au calme, appuie sur le bouton d'aide.
À la fin de ta pratique, une très courte guidance t'aidera à la clôturer. L'app t'invitera ensuite à écrire sur ton expérience.
Maintenant, commençons.
Ferme les yeux. Inspire profondément, puis expire par la bouche. Tourne ton attention vers l'intérieur. Comment te sens-tu ?`,
};

export const WRITING_ITEMS = [
  {
    id: "brand-home",
    category: "foundation",
    priority: "now",
    kind: "Écran",
    title: "Promesse et homepage",
    objective: "Faire sentir en quelques mots qu’Emerge est un espace profond, direct et accueillant, sans expliquer toute la méthode.",
    formatHint: "4 micro-textes · très courts",
    prompts: [
      "Quelle sensation doit rester après trois secondes sur l’écran ?",
      "Que promet Emerge sans promettre un résultat médical ?",
      "Le ton est-il aussi élégant à voix haute qu’à l’écrit ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(
        `Nom : ${I18N.fr.title}`,
        `Phrase centrale : ${I18N.fr.homeTagline}`,
        `Bouton : ${I18N.fr.homeCta}`,
        `Phrase secondaire : ${I18N.fr.homeSecondary}`,
      ),
      en: lines(
        `Name: ${I18N.en.title}`,
        `Main line: ${I18N.en.homeTagline}`,
        `Button: ${I18N.en.homeCta}`,
        `Secondary line: ${I18N.en.homeSecondary}`,
      ),
    },
  },
  {
    id: "first-launch-written",
    category: "foundation",
    priority: "now",
    kind: "Écran",
    title: "Premier lancement · accueil écrit",
    objective: "Accueillir sans intimider et faire comprendre que le guide est important avant la première session.",
    formatHint: "2 phrases + 1 bouton",
    prompts: [
      "La personne se sent-elle bienvenue plutôt qu’obligée ?",
      "Comprend-elle pourquoi lire le guide sans avoir peur de mal faire ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(I18N.fr.firstWelcome, I18N.fr.firstGuidePrompt, `Bouton : ${I18N.fr.firstGuideCta}`),
      en: lines(I18N.en.firstWelcome, I18N.en.firstGuidePrompt, `Button: ${I18N.en.firstGuideCta}`),
    },
  },
  {
    id: "written-guide",
    category: "foundation",
    priority: "now",
    kind: "Guide",
    title: "Guide écrit complet",
    objective: "Permettre à une personne de pratiquer correctement dès sa première session, avec assez de précision sans transformer le guide en cours théorique.",
    formatHint: "Lecture cible · 2 à 4 minutes",
    prompts: [
      "Le rôle de la répétition est-il parfaitement compris ?",
      "Le mouvement du corps et le changement spontané de phrase sont-ils clairs ?",
      "La personne sait-elle quoi faire si elle se sent dépassée ?",
    ],
    initialStatus: "review",
    initial: {
      fr: guide("fr"),
      en: guide("en"),
    },
  },
  {
    id: "faq",
    category: "foundation",
    priority: "now",
    kind: "FAQ",
    title: "Questions fréquentes",
    objective: "Répondre aux hésitations qui empêchent de pratiquer, sans répéter le guide mot pour mot.",
    formatHint: "6 à 10 questions · réponses courtes",
    prompts: [
      "Chaque réponse résout-elle une vraie hésitation ?",
      "Quelles questions apparaîtront après une première session réelle ?",
      "Les limites d’Emerge sont-elles formulées calmement et clairement ?",
    ],
    initialStatus: "review",
    initial: {
      fr: faq("fr"),
      en: faq("en"),
    },
  },
  {
    id: "audio-first-welcome",
    category: "audio",
    priority: "now",
    kind: "Audio",
    title: "Audio · accueil première fois",
    objective: "Accueillir, expliquer brièvement la pratique et conduire directement à la première phrase sans audio-guide séparé.",
    formatHint: "Durée cible · 60 à 90 secondes",
    prompts: [
      "La personne sent-elle immédiatement qu’elle peut ralentir ?",
      "La personne comprend-elle la répétition et le changement de pronoms ?",
      "La fin conduit-elle naturellement à la première phrase ?",
    ],
    initialStatus: "review",
    initial: { fr: "", en: EN_FIRST_SESSION_AUDIO },
  },
  {
    id: "audio-returning-opening",
    category: "audio",
    priority: "now",
    kind: "Audio",
    title: "Audio · ouverture habituelle",
    objective: "Faire passer rapidement une personne habituée de sa journée à son corps, puis à sa première phrase.",
    formatHint: "Durée cible · 10 à 25 secondes",
    prompts: [
      "Peut-on entrer dans la pratique sans aucune explication superflue ?",
      "La dernière phrase ouvre-t-elle naturellement l’écoute ?",
      "Le rythme laisse-t-il le temps de fermer les yeux ou de bouger ?",
    ],
    initialStatus: "review",
    initial: { fr: "", en: EN_RETURNING_SESSION_AUDIO },
  },
  {
    id: "audio-closing",
    category: "audio",
    priority: "now",
    kind: "Audio",
    title: "Audio · closing et intégration",
    objective: "Ramener progressivement l’attention vers le corps et la pièce, sans casser ce qui vient de se passer ni imposer une interprétation.",
    formatHint: "Durée cible · 60 à 120 secondes",
    prompts: [
      "La transition commence-t-elle sans effet de rupture ?",
      "Les silences laissent-ils le temps au corps de suivre ?",
      "La fin ouvre-t-elle agréablement sur la suite de la journée ?",
    ],
    initialStatus: "review",
    initial: {
      fr: I18N.fr.closingAudioText,
      en: I18N.en.closingAudioText,
    },
  },
  {
    id: "audio-grounding",
    category: "audio",
    priority: "now",
    kind: "Audio",
    title: "Audio · aide et grounding",
    objective: "Soutenir une personne possiblement dépassée avec une voix très simple, lente, concrète et non alarmante.",
    formatHint: "Durée cible · 60 à 180 secondes",
    prompts: [
      "Chaque instruction est-elle faisable immédiatement ?",
      "Le texte évite-t-il toute pression à aller mieux ?",
      "La fin prépare-t-elle clairement les deux choix de soutien ?",
    ],
    initialStatus: "review",
    initial: {
      fr: I18N.fr.groundText,
      en: I18N.en.groundText,
    },
  },
  {
    id: "navigation-common",
    category: "experience",
    priority: "beta",
    kind: "Interface",
    title: "Navigation et mots communs",
    objective: "Créer un vocabulaire stable et évident dans toute l’app.",
    formatHint: "Micro-copy · 1 à 4 mots",
    prompts: [
      "Le même geste porte-t-il toujours le même verbe ?",
      "Les mots français et anglais ont-ils la même chaleur ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(
        `Navigation : ${I18N.fr.navStart} · ${I18N.fr.navGuide} · ${I18N.fr.navFaq} · ${I18N.fr.navNotes}`,
        `Accueil : ${I18N.fr.homeCta}`,
        `Fin : ${I18N.fr.sessionEndCta}`,
      ),
      en: lines(
        `Navigation: ${I18N.en.navStart} · ${I18N.en.navGuide} · ${I18N.en.navFaq} · ${I18N.en.navNotes}`,
        `Home: ${I18N.en.homeCta}`,
        `End: ${I18N.en.sessionEndCta}`,
      ),
    },
  },
  {
    id: "duration-setup",
    category: "experience",
    priority: "beta",
    kind: "Écran",
    title: "Choix de la durée",
    objective: "Faire commencer la session avec le moins de réflexion possible tout en rendant les choix parfaitement clairs.",
    formatHint: "1 phrase + libellés",
    prompts: [
      "Le choix recommandé paraît-il naturel sans être autoritaire ?",
      "L’option personnalisée est-elle compréhensible instantanément ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(
        I18N.fr.durationPrompt,
        `${I18N.fr.durationRecommendedValue} · ${I18N.fr.durationRecommendedLabel}`,
        `${I18N.fr.durationCustomLabel} · 3–60 min`,
        `Erreur : ${I18N.fr.durationError}`,
      ),
      en: lines(
        I18N.en.durationPrompt,
        `${I18N.en.durationRecommendedValue} · ${I18N.en.durationRecommendedLabel}`,
        `${I18N.en.durationCustomLabel} · 3–60 min`,
        `Error: ${I18N.en.durationError}`,
      ),
    },
  },
  {
    id: "live-practice",
    category: "experience",
    priority: "beta",
    kind: "Écran",
    title: "Pratique en cours",
    objective: "Rassurer sans retenir le regard sur l’écran et rendre les trois sorties possibles émotionnellement distinctes.",
    formatHint: "1 phrase + 3 boutons",
    prompts: [
      "La phrase centrale laisse-t-elle toute émotion exister ?",
      "Les boutons sont-ils clairs sans rompre l’état de pratique ?",
      "Le soutien paraît-il accessible sans devenir alarmant ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(
        I18N.fr.practiceLiveCopy,
        I18N.fr.remindPracticeCta,
        I18N.fr.completePracticeCta,
        I18N.fr.safetyStopCta,
      ),
      en: lines(
        I18N.en.practiceLiveCopy,
        I18N.en.remindPracticeCta,
        I18N.en.completePracticeCta,
        I18N.en.safetyStopCta,
      ),
    },
  },
  {
    id: "closing-interface",
    category: "experience",
    priority: "beta",
    kind: "Écrans",
    title: "Closing, intégration et fin",
    objective: "Nommer les étapes de fin avec douceur et permettre de continuer, réfléchir ou terminer sans ambiguïté.",
    formatHint: "Titres + 5 actions",
    prompts: [
      "Le mot intégration correspond-il réellement à l’expérience ?",
      "Continuer la pratique reste-t-il possible sans dominer le closing ?",
      "Reflect et End sont-ils cohérents avec le ton de l’app ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(
        I18N.fr.closingCopy,
        I18N.fr.sessionContinuePracticeCta,
        I18N.fr.sessionClosePracticeCta,
        I18N.fr.sessionWriteCta,
        I18N.fr.sessionEndCta,
        I18N.fr.endMessage,
      ),
      en: lines(
        I18N.en.closingCopy,
        I18N.en.sessionContinuePracticeCta,
        I18N.en.sessionClosePracticeCta,
        I18N.en.sessionWriteCta,
        I18N.en.sessionEndCta,
        I18N.en.endMessage,
      ),
    },
  },
  {
    id: "grounding-interface",
    category: "experience",
    priority: "beta",
    kind: "Écran",
    title: "Aide · guidance terminée",
    objective: "Après le grounding, proposer deux choix très simples à une personne qui peut encore être vulnérable.",
    formatHint: "1 statut + 3 actions",
    prompts: [
      "Les deux choix sont-ils compréhensibles avec très peu d’énergie mentale ?",
      "Aucun mot ne culpabilise-t-il la personne qui a encore besoin d’aide ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(
        I18N.fr.groundGuidanceLabel,
        I18N.fr.groundEndGuidanceCta,
        I18N.fr.groundBetterCta,
        I18N.fr.groundMoreCta,
      ),
      en: lines(
        I18N.en.groundGuidanceLabel,
        I18N.en.groundEndGuidanceCta,
        I18N.en.groundBetterCta,
        I18N.en.groundMoreCta,
      ),
    },
  },
  {
    id: "support-list",
    category: "safety",
    priority: "beta",
    kind: "Écran",
    title: "Liste de soutien supplémentaire",
    objective: "Donner quelques actions concrètes, douces et réalistes sans présenter une liste écrasante ni remplacer une aide professionnelle.",
    formatHint: "1 introduction + 5 à 7 actions",
    prompts: [
      "Chaque proposition est-elle accessible immédiatement ?",
      "L’ordre commence-t-il par les options les plus simples ?",
      "La liste convient-elle à quelqu’un qui se sent dépassé ?",
    ],
    initialStatus: "review",
    initial: {
      fr: supportList("fr"),
      en: supportList("en"),
    },
  },
  {
    id: "breathing-interface",
    category: "experience",
    priority: "beta",
    kind: "Écran",
    title: "Respiration guidée",
    objective: "Rendre le rythme 5 secondes / 5 secondes évident sans demander de lire pendant l’exercice.",
    formatHint: "3 micro-textes",
    prompts: [
      "Les mots peuvent-ils être compris d’un seul regard ?",
      "Le bouton de sortie est-il calme mais trouvable ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(I18N.fr.breathingIn, I18N.fr.breathingOut, I18N.fr.breathingEndCta),
      en: lines(I18N.en.breathingIn, I18N.en.breathingOut, I18N.en.breathingEndCta),
    },
  },
  {
    id: "reflection-notes",
    category: "experience",
    priority: "beta",
    kind: "Écrans",
    title: "Reflection et My Notes",
    objective: "Inviter à écrire sans transformer la fin de session en devoir ni en analyse forcée.",
    formatHint: "1 question + actions et états",
    prompts: [
      "La question ouvre-t-elle sans diriger la réponse ?",
      "La personne comprend-elle que l’écriture est facultative ?",
      "Les actions de sauvegarde sont-elles rassurantes ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(
        I18N.fr.reflectTitle,
        I18N.fr.reflectPlaceholder,
        I18N.fr.reflectSendLabel,
        I18N.fr.reflectSaved,
        I18N.fr.notesAddTodayCta,
        I18N.fr.notesReadCta,
        I18N.fr.notesEmpty,
      ),
      en: lines(
        I18N.en.reflectTitle,
        I18N.en.reflectPlaceholder,
        I18N.en.reflectSendLabel,
        I18N.en.reflectSaved,
        I18N.en.notesAddTodayCta,
        I18N.en.notesReadCta,
        I18N.en.notesEmpty,
      ),
    },
  },
  {
    id: "permissions-errors",
    category: "experience",
    priority: "beta",
    kind: "Système",
    title: "Permissions, états et erreurs",
    objective: "Expliquer un problème technique sans jargon et toujours donner une prochaine action claire.",
    formatHint: "Messages de 1 phrase",
    prompts: [
      "Chaque erreur dit-elle ce qui s’est passé et quoi faire ensuite ?",
      "Le ton reste-t-il humain sans minimiser le problème ?",
      "Que voit-on si le réseau disparaît au milieu d’une session ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(
        I18N.fr.listening,
        I18N.fr.speaking,
        I18N.fr.noMic,
        I18N.fr.durationError,
        I18N.fr.reflectEmptyStatus,
      ),
      en: lines(
        I18N.en.listening,
        I18N.en.speaking,
        I18N.en.noMic,
        I18N.en.durationError,
        I18N.en.reflectEmptyStatus,
      ),
    },
  },
  {
    id: "safety-boundaries",
    category: "safety",
    priority: "beta",
    kind: "Document",
    title: "Cadre, limites et sécurité",
    objective: "Dire clairement ce qu’Emerge est et n’est pas, et orienter vers une aide adaptée sans rendre l’expérience anxiogène.",
    formatHint: "Version courte + version complète",
    prompts: [
      "Le texte évite-t-il toute promesse thérapeutique ou médicale ?",
      "La conduite à tenir en cas de danger immédiat est-elle explicite ?",
      "Où ce texte doit-il apparaître pour être réellement vu ?",
    ],
    initialStatus: "write",
    initial: { fr: "", en: WRITING_EN_FINAL_TEXTS["safety-boundaries"] },
  },
  {
    id: "contact-support",
    category: "safety",
    priority: "beta",
    kind: "Écran",
    title: "Contact et aide utilisateur",
    objective: "Permettre de poser une question ou signaler un problème avec une formulation simple et accueillante.",
    formatHint: "1 question + 1 action",
    prompts: [
      "La personne sait-elle quel type de réponse elle peut attendre ?",
      "Le contact ne ressemble-t-il pas à une assistance d’urgence ?",
    ],
    initialStatus: "review",
    initial: {
      fr: lines(I18N.fr.contactTitle, I18N.fr.contactCta),
      en: lines(I18N.en.contactTitle, I18N.en.contactCta),
    },
  },
  {
    id: "privacy-policy",
    category: "launch",
    priority: "later",
    kind: "Document",
    title: "Politique de confidentialité",
    objective: "Expliquer précisément le traitement de la voix, des transcriptions, des notes et des données techniques.",
    formatHint: "Document public · validation juridique",
    prompts: [
      "Quelles données quittent l’iPhone et pendant combien de temps ?",
      "Comment supprimer toutes ses données ?",
      "Quels prestataires tiers interviennent réellement ?",
    ],
    initialStatus: "write",
    initial: { fr: "", en: "" },
  },
  {
    id: "app-store",
    category: "launch",
    priority: "later",
    kind: "Store",
    title: "Page App Store",
    objective: "Présenter clairement l’expérience et sa différence sans surpromesse ni vocabulaire thérapeutique.",
    formatHint: "Nom · sous-titre · description · mots-clés",
    prompts: [
      "Quelle transformation concrète peut-on promettre honnêtement ?",
      "Qu’est-ce qui distingue Emerge en une phrase ?",
      "Les captures et le texte racontent-ils la même expérience ?",
    ],
    initialStatus: "write",
    initial: { fr: "", en: "" },
  },
  {
    id: "website",
    category: "launch",
    priority: "later",
    kind: "Site",
    title: "Site de présentation · texte source",
    objective: "Préserver le wording du premier site Emerge, puis s’en servir comme matière première pour la future version publique sans perdre le texte original.",
    formatHint: "Homepage + méthode + sécurité + contact",
    prompts: [
      "Que doit comprendre une personne qui ne voit qu’un seul écran ?",
      "Quelles phrases de cette première version doivent absolument survivre ?",
      "Quelle preuve ou quel retour pourra rassurer sans exagérer ?",
    ],
    initialStatus: "write",
    initial: { fr: "", en: originalWebsiteCopy() },
  },
  {
    id: "beta-invite",
    category: "launch",
    priority: "later",
    kind: "Bêta",
    title: "Invitation et accueil des bêta-testeurs",
    objective: "Expliquer ce que les testeurs vont essayer, comment se préparer et comment partager leurs retours.",
    formatHint: "Invitation + message TestFlight + rappel",
    prompts: [
      "Le testeur sait-il ce qui est encore expérimental ?",
      "Quelles conditions rendent le test vocal utile ?",
      "Comment demander un retour honnête sans orienter ?",
    ],
    initialStatus: "write",
    initial: { fr: "", en: "" },
  },
  {
    id: "ux-questionnaire",
    category: "launch",
    priority: "later",
    kind: "Recherche",
    title: "Questionnaire UX",
    objective: "Mesurer compréhension, fluidité, sécurité et valeur émotionnelle sans suggérer les réponses.",
    formatHint: "Questionnaire court + entretien",
    prompts: [
      "Quelles décisions produit chaque question doit-elle éclairer ?",
      "Que faut-il demander immédiatement après la session ?",
      "Qu’est-ce qui mérite plutôt une conversation ouverte ?",
    ],
    initialStatus: "write",
    initial: { fr: "", en: "" },
  },
  {
    id: "instagram",
    category: "launch",
    priority: "later",
    kind: "Réseaux",
    title: "Instagram · bio et premiers contenus",
    objective: "Installer l’univers d’Emerge avec une voix reconnaissable avant de chercher à publier beaucoup.",
    formatHint: "Bio + 6 publications fondatrices",
    prompts: [
      "Quels sujets donnent immédiatement la personnalité d’Emerge ?",
      "Quelle place laisser à la pédagogie, à l’esthétique et au vécu ?",
      "Comment éviter le ton wellness générique ?",
    ],
    initialStatus: "write",
    initial: { fr: "", en: "" },
  },
];
