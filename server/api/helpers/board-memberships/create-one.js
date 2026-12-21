const { resolveEmailLanguage, getEmailTexts } = require('../../../utils/email-texts');

const valuesValidator = (value) => {
  if (!_.isPlainObject(value)) {
    return false;
  }

  if (!_.isPlainObject(value.board)) {
    return false;
  }

  if (!_.isPlainObject(value.user)) {
    return false;
  }

  return true;
};

module.exports = {
  inputs: {
    values: {
      type: 'ref',
      custom: valuesValidator,
      required: true,
    },
    project: {
      type: 'ref',
      required: true,
    },
    actorUser: {
      type: 'ref',
      required: true,
    },
    request: {
      type: 'ref',
    },
  },

  exits: {
    userAlreadyBoardMember: {},
  },

  async fn(inputs) {
    const { values } = inputs;

    if (values.role === BoardMembership.Roles.EDITOR) {
      delete values.canComment;
    } else if (values.role === BoardMembership.Roles.VIEWER) {
      if (_.isNil(values.canComment)) {
        values.canComment = false;
      }
    }

    const boardMembership = await BoardMembership.create({
      ...values,
      boardId: values.board.id,
      userId: values.user.id,
    })
      .intercept('E_UNIQUE', 'userAlreadyBoardMember')
      .fetch();

    sails.sockets.broadcast(
      `user:${boardMembership.userId}`,
      'boardMembershipCreate',
      {
        item: boardMembership,
      },
      inputs.request,
    );

    sails.sockets.broadcast(
      `board:${boardMembership.boardId}`,
      'boardMembershipCreate',
      {
        item: boardMembership,
      },
      inputs.request,
    );

    sails.helpers.utils.sendWebhooks.with({
      event: 'boardMembershipCreate',
      data: {
        item: boardMembership,
        included: {
          users: [values.user],
          projects: [inputs.project],
          boards: [values.board],
        },
      },
      user: inputs.actorUser,
    });

    if (sails.hooks.smtp.isActive()) {
      // The membership already exists; a failing email must not fail the request.
      try {
        const language = resolveEmailLanguage(
          values.user.language,
          sails.config.custom.defaultLanguage,
        );
        const texts = getEmailTexts(language);
        const boardUrl = `${process.env.BASE_URL}/boards/${values.board.id}`;

        const subject = texts.boardShared.subject({ board: values.board.name });
        const content = {
          heading: texts.boardShared.heading,
          body: texts.boardShared.body({
            actor: `<strong>${_.escape(inputs.actorUser.name)} (${_.escape(inputs.actorUser.email)})</strong>`,
            board: `<strong>${_.escape(values.board.name)}</strong>`,
          }),
          buttonUrl: boardUrl,
          buttonLabel: texts.boardShared.button,
          language,
        };

        await sails.helpers.utils.sendEmail.with({
          to: values.user.email,
          subject,
          html: sails.helpers.utils.buildEmailHtml.with({ ...content, subject }),
          text: sails.helpers.utils.buildEmailText.with(content),
        });
      } catch (error) {
        sails.log.error(`Failed to send board share email: ${error.stack || error}`);
      }
    }

    return boardMembership;
  },
};
