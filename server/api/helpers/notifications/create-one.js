const { resolveEmailLanguage, getEmailTexts } = require('../../../utils/email-texts');

const valuesValidator = (value) => {
  if (!_.isPlainObject(value)) {
    return false;
  }

  if (!_.isPlainObject(value.user) && !_.isString(value.userId)) {
    return false;
  }

  if (!_.isPlainObject(value.action)) {
    return false;
  }

  return true;
};

const strong = (text) => `<strong>${_.escape(text)}</strong>`;

const cardUrl = (card) => `${process.env.BASE_URL}/cards/${card.id}`;

// The notification center always gets every notification, but emails follow the
// user's preferences: mentions, assignments, and activity on subscribed cards
// (comments, moves, description changes).
const buildAndSendEmail = async (
  board,
  card,
  action,
  actorUser,
  notifiableUser,
  isCardSubscriber,
) => {
  const language = resolveEmailLanguage(
    notifiableUser.language,
    sails.config.custom.defaultLanguage,
  );
  const texts = getEmailTexts(language);

  let template;
  let reason;
  let extraParams = {};

  const isSubscriptionEmail = isCardSubscriber && notifiableUser.notifySubscribedCardsByEmail;

  switch (action.type) {
    case Action.Types.COMMENT_CARD: {
      const isMentioned = sails.helpers.comments
        .parseMentionedUserIds(action.data.text)
        .includes(notifiableUser.id);

      if (isMentioned && notifiableUser.notifyMentionsByEmail) {
        template = texts.mention;
        extraParams = { text: sails.helpers.comments.formatText(action.data.text) };
        reason = texts.reasons.mention;
      } else if (isSubscriptionEmail) {
        template = texts.comment;
        reason = texts.reasons.subscription;
      } else {
        return;
      }

      break;
    }
    case Action.Types.ADD_MEMBER_TO_CARD:
      if (notifiableUser.id !== action.data.member.id || !notifiableUser.notifyAssignmentsByEmail) {
        return;
      }

      template = texts.assignment;
      reason = texts.reasons.assignment;
      break;
    case Action.Types.MOVE_CARD:
      if (!isSubscriptionEmail) {
        return;
      }

      template = texts.move;
      extraParams = {
        fromList: strong(action.data.fromList.name),
        toList: strong(action.data.toList.name),
      };
      reason = texts.reasons.subscription;
      break;
    case Action.Types.UPDATE_DESCRIPTION:
      if (!isSubscriptionEmail) {
        return;
      }

      template = texts.description;
      reason = texts.reasons.subscription;
      break;
    default:
      return;
  }

  const subject = template.subject({ actor: actorUser.name, card: card.name });
  const content = {
    heading: template.heading,
    body: template.body({
      ...extraParams,
      actor: strong(actorUser.name),
      card: strong(card.name),
      board: strong(board.name),
    }),
    buttonUrl: cardUrl(card),
    buttonLabel: texts.viewCard,
    footerReason: reason(sails.config.custom.serviceName),
    language,
  };

  await sails.helpers.utils.sendEmail.with({
    to: notifiableUser.email,
    subject,
    html: sails.helpers.utils.buildEmailHtml.with({ ...content, subject }),
    text: sails.helpers.utils.buildEmailText.with(content),
  });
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
    board: {
      type: 'ref',
      required: true,
    },
    list: {
      type: 'ref',
      required: true,
    },
    card: {
      type: 'ref',
      required: true,
    },
    actorUser: {
      type: 'ref',
      required: true,
    },
    // Whether the user is notified as a subscriber of the card, rather than only
    // because they are mentioned in a comment.
    isCardSubscriber: {
      type: 'boolean',
      defaultsTo: false,
    },
  },

  async fn(inputs) {
    const { values } = inputs;

    if (values.user) {
      values.userId = values.user.id;
    }

    const notification = await Notification.create({
      ...values,
      actionId: values.action.id,
      cardId: values.action.cardId,
    }).fetch();

    sails.sockets.broadcast(`user:${notification.userId}`, 'notificationCreate', {
      item: notification,
    });

    if (sails.hooks.smtp.isActive()) {
      let notifiableUser;
      if (values.user) {
        notifiableUser = values.user;
      } else {
        notifiableUser = await sails.helpers.users.getOne(notification.userId);
      }

      buildAndSendEmail(
        inputs.board,
        inputs.card,
        values.action,
        inputs.actorUser,
        notifiableUser,
        inputs.isCardSubscriber,
      ).catch((error) => {
        sails.log.error(`Failed to send notification email: ${error.stack || error}`);
      });
    }

    sails.helpers.utils.sendWebhooks.with({
      event: 'notificationCreate',
      data: {
        item: notification,
        included: {
          projects: [inputs.project],
          boards: [inputs.board],
          lists: [inputs.list],
          cards: [inputs.card],
          actions: [values.action],
        },
      },
      user: inputs.actorUser,
    });

    return notification;
  },
};
