const { getEmailTexts } = require('../../../utils/email-texts');
const { htmlToText } = require('../../../utils/html-to-text');

// Plain-text counterpart of build-email-html.js, same inputs. Links are written `Label [url]`,
// as in the plain-text emails of Drive, Docs and Meet.
module.exports = {
  inputs: {
    heading: {
      type: 'string',
      required: true,
    },
    body: {
      type: 'string',
      required: true,
    },
    buttonUrl: {
      type: 'string',
    },
    buttonLabel: {
      type: 'string',
    },
    footerReason: {
      type: 'string',
    },
    language: {
      type: 'string',
    },
  },

  sync: true,

  fn(inputs) {
    const baseUrl = process.env.BASE_URL || '';
    const texts = getEmailTexts(inputs.language);
    const { emailLogoUrl, serviceName } = sails.config.custom;
    const buttonLabel = inputs.buttonLabel || texts.openApp(serviceName);

    const parts = [inputs.heading, htmlToText(inputs.body)];

    if (inputs.buttonUrl) {
      parts.push(`${buttonLabel} [${inputs.buttonUrl}]`);
    }

    if (inputs.footerReason) {
      parts.push(
        `${inputs.footerReason}\n${texts.manageNotifications} [${baseUrl}/?modal=user-settings]`,
      );
    }

    // Same condition as the footer of the HTML version.
    if (!emailLogoUrl) {
      parts.push('mosa.cloud [https://mosa.cloud]');
    }

    return parts.join('\n\n');
  },
};
