// Texts of the notification emails. Subjects are plain text and get raw names; bodies are HTML
// and get names that are already escaped by the caller.

const TEXTS = {
  en: {
    htmlLang: 'en',
    openApp: (serviceName) => `Open ${serviceName}`,
    manageNotifications: 'Manage my email notifications',
    reasons: {
      mention: (serviceName) =>
        `You are receiving this email because you were mentioned in ${serviceName}.`,
      assignment: (serviceName) =>
        `You are receiving this email because a card was assigned to you in ${serviceName}.`,
      subscription: (serviceName) =>
        `You are receiving this email because you follow this card in ${serviceName}.`,
    },
    viewCard: 'View card',
    mention: {
      subject: ({ actor, card }) => `${actor} mentioned you in “${card}”`,
      heading: 'You were mentioned',
      body: ({ actor, card, board, text }) =>
        `<p>${actor} mentioned you in “${card}” (board ${board}):</p><p>“${text}”</p>`,
    },
    comment: {
      subject: ({ actor, card }) => `${actor} commented on “${card}”`,
      heading: 'New comment',
      body: ({ actor, card, board }) =>
        `<p>${actor} commented on “${card}” in the board ${board}.</p>`,
    },
    assignment: {
      subject: ({ actor, card }) => `${actor} assigned you “${card}”`,
      heading: 'New card assigned',
      body: ({ actor, card, board }) =>
        `<p>${actor} assigned you “${card}” in the board ${board}.</p>`,
    },
    move: {
      subject: ({ actor, card }) => `${actor} moved “${card}”`,
      heading: 'Card moved',
      body: ({ actor, card, board, fromList, toList }) =>
        `<p>${actor} moved “${card}” from ${fromList} to ${toList} in the board ${board}.</p>`,
    },
    description: {
      subject: ({ actor, card }) => `${actor} edited the description of “${card}”`,
      heading: 'Description edited',
      body: ({ actor, card, board }) =>
        `<p>${actor} edited the description of “${card}” in the board ${board}.</p>`,
    },
    boardShared: {
      subject: ({ board }) => `New board shared: ${board}`,
      heading: 'New board shared!',
      body: ({ actor, board }) => `<p>${actor} shared the following board with you: ${board}.</p>`,
      button: 'Open board',
    },
  },

  fr: {
    htmlLang: 'fr',
    openApp: (serviceName) => `Ouvrir ${serviceName}`,
    manageNotifications: 'Gérer mes notifications par e-mail',
    reasons: {
      mention: (serviceName) =>
        `Vous recevez cet e-mail car vous avez été mentionné(e) dans ${serviceName}.`,
      assignment: (serviceName) =>
        `Vous recevez cet e-mail car une carte vous a été assignée dans ${serviceName}.`,
      subscription: (serviceName) =>
        `Vous recevez cet e-mail car vous suivez cette carte dans ${serviceName}.`,
    },
    viewCard: 'Voir la carte',
    mention: {
      subject: ({ actor, card }) => `${actor} vous a mentionné dans « ${card} »`,
      heading: 'Vous avez été mentionné(e)',
      body: ({ actor, card, board, text }) =>
        `<p>${actor} vous a mentionné dans « ${card} » (tableau ${board}) :</p><p>« ${text} »</p>`,
    },
    comment: {
      subject: ({ actor, card }) => `${actor} a commenté « ${card} »`,
      heading: 'Nouveau commentaire',
      body: ({ actor, card, board }) =>
        `<p>${actor} a commenté « ${card} » dans le tableau ${board}.</p>`,
    },
    assignment: {
      subject: ({ actor, card }) => `${actor} vous a assigné « ${card} »`,
      heading: 'Nouvelle carte assignée',
      body: ({ actor, card, board }) =>
        `<p>${actor} vous a assigné « ${card} » dans le tableau ${board}.</p>`,
    },
    move: {
      subject: ({ actor, card }) => `${actor} a déplacé « ${card} »`,
      heading: 'Carte déplacée',
      body: ({ actor, card, board, fromList, toList }) =>
        `<p>${actor} a déplacé « ${card} » de ${fromList} vers ${toList} dans le tableau ${board}.</p>`,
    },
    description: {
      subject: ({ actor, card }) => `${actor} a modifié la description de « ${card} »`,
      heading: 'Description modifiée',
      body: ({ actor, card, board }) =>
        `<p>${actor} a modifié la description de « ${card} » dans le tableau ${board}.</p>`,
    },
    boardShared: {
      subject: ({ board }) => `Nouveau tableau partagé : ${board}`,
      heading: 'Nouveau tableau partagé !',
      body: ({ actor, board }) => `<p>${actor} vous a partagé le tableau suivant : ${board}.</p>`,
      button: 'Ouvrir le tableau',
    },
  },

  nl: {
    htmlLang: 'nl',
    openApp: (serviceName) => `${serviceName} openen`,
    manageNotifications: 'Mijn e-mailmeldingen beheren',
    reasons: {
      mention: (serviceName) => `Je ontvangt deze e-mail omdat je bent genoemd in ${serviceName}.`,
      assignment: (serviceName) =>
        `Je ontvangt deze e-mail omdat een kaart aan je is toegewezen in ${serviceName}.`,
      subscription: (serviceName) =>
        `Je ontvangt deze e-mail omdat je deze kaart volgt in ${serviceName}.`,
    },
    viewCard: 'Kaart bekijken',
    mention: {
      subject: ({ actor, card }) => `${actor} heeft je genoemd in “${card}”`,
      heading: 'Je bent genoemd',
      body: ({ actor, card, board, text }) =>
        `<p>${actor} heeft je genoemd in “${card}” (bord ${board}):</p><p>“${text}”</p>`,
    },
    comment: {
      subject: ({ actor, card }) => `${actor} heeft gereageerd op “${card}”`,
      heading: 'Nieuwe reactie',
      body: ({ actor, card, board }) =>
        `<p>${actor} heeft gereageerd op “${card}” op het bord ${board}.</p>`,
    },
    assignment: {
      subject: ({ actor, card }) => `${actor} heeft je “${card}” toegewezen`,
      heading: 'Nieuwe kaart toegewezen',
      body: ({ actor, card, board }) =>
        `<p>${actor} heeft je “${card}” toegewezen op het bord ${board}.</p>`,
    },
    move: {
      subject: ({ actor, card }) => `${actor} heeft “${card}” verplaatst`,
      heading: 'Kaart verplaatst',
      body: ({ actor, card, board, fromList, toList }) =>
        `<p>${actor} heeft “${card}” verplaatst van ${fromList} naar ${toList} op het bord ${board}.</p>`,
    },
    description: {
      subject: ({ actor, card }) => `${actor} heeft de beschrijving van “${card}” gewijzigd`,
      heading: 'Beschrijving gewijzigd',
      body: ({ actor, card, board }) =>
        `<p>${actor} heeft de beschrijving van “${card}” gewijzigd op het bord ${board}.</p>`,
    },
    boardShared: {
      subject: ({ board }) => `Nieuw bord gedeeld: ${board}`,
      heading: 'Nieuw bord gedeeld!',
      body: ({ actor, board }) =>
        `<p>${actor} heeft het volgende bord met je gedeeld: ${board}.</p>`,
      button: 'Bord openen',
    },
  },
};

const FALLBACK_LANGUAGE = 'en';

// Accepts "nl", "nl-NL" or "nl_nl"; returns the language we have texts for, or null.
const toEmailLanguage = (code) => {
  if (typeof code !== 'string') {
    return null;
  }

  const language = code.trim().split(/[-_]/)[0].toLowerCase();

  return Object.keys(TEXTS).includes(language) ? language : null;
};

// The user's own language wins, then the instance default (DEFAULT_LANGUAGE). A language without
// email texts (the user may have picked one the app UI no longer offers) falls through to the
// next option instead of producing an email in an unexpected language.
const resolveEmailLanguage = (userLanguage, defaultLanguage) =>
  toEmailLanguage(userLanguage) || toEmailLanguage(defaultLanguage) || FALLBACK_LANGUAGE;

const getEmailTexts = (language) => TEXTS[toEmailLanguage(language) || FALLBACK_LANGUAGE];

module.exports = { resolveEmailLanguage, getEmailTexts };
