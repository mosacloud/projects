const { getEmailTexts } = require('../../../utils/email-texts');

module.exports = {
  inputs: {
    subject: {
      type: 'string',
      required: true,
    },
    heading: {
      type: 'string',
      required: true,
    },
    // The only HTML input: the caller escapes what it puts in it, and only `<p>`, `<strong>` and
    // `<br>` survive in the plain-text version. Everything else is plain text.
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
    // Why the user gets this notification email, as a full sentence in the email's language:
    // adds a footer with a link to their email notification settings.
    footerReason: {
      type: 'string',
    },
    // Language of the fixed texts around the content (button, footer, html lang).
    language: {
      type: 'string',
    },
  },

  sync: true,

  fn(inputs) {
    const baseUrl = process.env.BASE_URL || '';
    const texts = getEmailTexts(inputs.language);
    const buttonLabel = inputs.buttonLabel || texts.openApp(sails.config.custom.serviceName);

    const { emailLogoUrl, serviceName } = sails.config.custom;
    const logoUrl = emailLogoUrl || `${baseUrl}/logo-mosa.png`;
    // The mosa.cloud logo and footer belong together; a custom logo is a different brand.
    const logoAlt = emailLogoUrl ? serviceName : 'mosa.cloud';

    const buttonHtml = inputs.buttonUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:32px auto 0;">
          <tr>
            <td style="background-color:#0443F2;border-radius:4px;height:40px;">
              <a href="${_.escape(inputs.buttonUrl)}" style="display:inline-block;height:40px;line-height:40px;padding:0 20px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;">
                &#8599;&nbsp;&nbsp;${_.escape(buttonLabel)}
              </a>
            </td>
          </tr>
        </table>`
      : '';

    // `?modal=user-settings` makes the app open the profile modal.
    const footerReasonHtml = inputs.footerReason
      ? `<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #e5e7eb;font-size:13px;line-height:1.5;color:#666666;">
          ${_.escape(inputs.footerReason)}<br />
          <a href="${_.escape(baseUrl)}/?modal=user-settings" style="color:#0443F2;text-decoration:underline;">${texts.manageNotifications}</a>
        </p>`
      : '';

    const footerHtml = emailLogoUrl
      ? ''
      : `<!-- Footer -->
          <tr>
            <td align="center" style="padding:24px 32px;">
              <a href="https://mosa.cloud" style="font-size:12px;color:#666666;text-decoration:underline;">mosa.cloud</a>
            </td>
          </tr>`;

    return `<!DOCTYPE html>
<html lang="${texts.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${_.escape(inputs.subject)}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .email-outer { padding: 16px 0 !important; }
      .email-inner { width: 100% !important; border-radius: 0 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,sans-serif;">
  <!-- Preview text -->
  <div style="display:none;max-height:0;overflow:hidden;">${_.escape(inputs.subject)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;">
    <tr>
      <td align="center" class="email-outer" style="padding:32px 16px;">
        <!-- View in browser -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" class="email-inner" style="max-width:600px;width:100%;">
          <tr>
            <td align="center" style="padding:0 0 24px;">
              <p style="margin:0;font-size:12px;color:#6b7280;line-height:1.5;">
              </p>
            </td>
          </tr>
        </table>
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" class="email-inner" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:8px;overflow:hidden;">
          <!-- Logo -->
          <tr>
            <td align="center" style="padding:40px 32px;">
              <a href="${_.escape(baseUrl)}" style="text-decoration:none;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <img src="${_.escape(logoUrl)}" alt="${_.escape(logoAlt)}" height="48" style="display:block;border:0;height:48px;width:auto;" />
                    </td>
                  </tr>
                </table>
              </a>
            </td>
          </tr>
          <!-- Info banner -->
          <tr>
            <td style="padding:0 32px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="height:48px;padding:0 16px;background-color:#e7edfe;border-radius:4px;border:1px solid #b8c9fc;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="vertical-align:middle;padding-right:8px;">
                          <span style="font-size:16px;color:#0443F2;">&#9432;</span>
                        </td>
                        <td style="vertical-align:middle;">
                          <span style="font-size:14px;color:#0443F2;font-weight:500;">${_.escape(inputs.heading)}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body content -->
          <tr>
            <td style="padding:0 32px 32px;">
              <div style="color:#3a3a3a;font-size:14px;line-height:1.6;">
                ${inputs.body}
              </div>
              ${buttonHtml}
              ${footerReasonHtml}
            </td>
          </tr>
          <!-- Divider -->
          <tr>
            <td style="padding:0 32px;">
              <hr style="border:none;border-top:1px solid #e5e7eb;margin:0;" />
            </td>
          </tr>
          ${footerHtml}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  },
};
