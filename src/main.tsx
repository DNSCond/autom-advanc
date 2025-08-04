// Visit developers.reddit.com/docs to learn Devvit!
import { Devvit } from '@devvit/public-api';
import { parseAllDocuments } from 'yaml';
import { YAML_NO_QUOTE, YAML_QUOTE_SINGLE, YamlEditor, YAML_BLOCK_LITERAL } from './yamldoc.js';
import { indent_codeblock } from 'anthelpers';

Devvit.configure({ redditAPI: true, });

Devvit.addMenuItem({
  location: 'subreddit',
  label: 'create autonmod rule (posts)',
  forUserType: 'moderator',
  async onPress(_event, context: Devvit.Context) {
    const wikipageName = 'config/automoderator', { reddit } = context,
      subredditName = await context.reddit.getCurrentSubredditName();
    try {
      const wikiPage = await reddit.getWikiPage(subredditName, wikipageName),
        { content } = wikiPage;
      parseAllDocuments(content);
    } catch (error) {
      context.ui.showToast(`something went wrong. perhaps try creating the automoderator page? if you have nothing to add then just add ---`);
      return;
    }
    //createAutonmodRule
    context.ui.showForm(createAutonmodPostRule);
  },
});

const createAutonmodPostRule = Devvit.createForm(
  {
    fields: [
      {
        type: 'string',
        name: 'ruleTitle',
        label: '# rule title:',
        helpText: 'does not corrosponds to anything in automoderator code',
      },
      {
        type: 'string',
        name: 'title',
        label: 'title (regex):',
        helpText: 'corrosponds to `title (regex):` in automoderator code',
      },
      {
        type: 'string',
        name: 'body',
        label: 'body (regex):',
        helpText: 'corrosponds to `body (regex):` in automoderator code',
      },
      {
        type: 'paragraph',
        name: 'comment',
        label: 'comment: |',
        helpText: 'corrosponds to the `comment:` block in automoderator code',
      },
      {
        type: 'select',
        name: 'action',
        label: 'action:',
        helpText: 'corrosponds to the `action:` block in automoderator code',
        options: [
          { label: 'remove Post', value: 'remove' },
          { label: 'mark as spam (`action: spam`)', value: 'spam' },
          { label: 'filter Post', value: 'filter' },
          { label: 'report Post', value: 'report' },
        ],
        defaultValue: [],
        multiSelect: false,
      },
      {
        type: 'string',
        name: 'action_reason',
        label: 'action_reason:',
        helpText: 'corrosponds to `action_reason:` in automoderator code',
      },
      {
        type: 'boolean',
        name: 'moderators_exempt',
        label: 'moderators_exempt: false?',
        helpText: 'corrosponds to `moderators_exempt:` in automoderator code. if checked will add `moderators_exempt: false` to the rule',
      },
    ], title: 'Automoderator Rule Settings',
    description: 'Your\'e about add a `type: submission` rule',
    acceptLabel: 'Create',
  },
  async function (event, context: Devvit.Context) {
    const wikipageName = 'config/automoderator', { reddit } = context,
      subredditName = await context.reddit.getCurrentSubredditName(),
      currentUser = await context.reddit.getCurrentUsername();
    if (currentUser === undefined) return context.ui.showToast(`there is no currentUser`);
    const wikiPage = await reddit.getWikiPage(subredditName, wikipageName);
    const docs = YamlEditor.parseAll(wikiPage.content);
    const newDoc = docs.appendDoc(null);
    newDoc.setKey('type', 'submission', YAML_NO_QUOTE);
    if ((event.values.title ?? '').length > 0) {
      newDoc.setKey('title (regex)', event.values.title, YAML_QUOTE_SINGLE);
    }
    if ((event.values.body ?? '').length > 0) {
      newDoc.setKey('body (regex)', event.values.body, YAML_QUOTE_SINGLE);
    }
    if ((event.values.comment ?? '').length > 0) {
      newDoc.setKey('comment', event.values.comment, YAML_BLOCK_LITERAL);
    }

    const actions = (event.values.action ?? []);
    if (actions.length === 1) {
      newDoc.setKey('action', event.values.action[0], YAML_NO_QUOTE);
    } else if (actions?.length === 0 || actions?.length === undefined) {
      // none
    } else {
      context.ui.showToast(`you can only pick one action!`);
    }

    if (event.values.moderators_exempt) {
      newDoc.setKey('moderators_exempt', false);
    }

    if ((event.values.action_reason ?? '').length > 0) {
      newDoc.setKey('action_reason', event.values.action_reason, YAML_QUOTE_SINGLE);
    }

    let ruleTitle: string = 'rule-title: ', ruleTitleOnly;
    if ((event.values.ruleTitle ?? '').length > 0) {
      ruleTitle += ruleTitleOnly = String(event.values.ruleTitle);
    } else ruleTitle += ruleTitleOnly = 'untitled Rule';
    ruleTitle = `${ruleTitle}\ncreated-At: ${Date()}\ngenerated-for: u/${currentUser}`;
    ruleTitle += `\ngenerated-by: developers.reddit.com/apps/auto-advancement`;
    newDoc.setDocumentComment(ruleTitle);

    const content = docs.toString();
    await reddit.updateWikiPage({
      subredditName, page: wikipageName, content,
      reason: `action_reason: u/${currentUser} added the rule "${ruleTitleOnly}"`,
    });
    context.ui.showToast(`Done!`);

    const subredditId = (await context.reddit.getCurrentSubreddit()).id,
      subject = `u/${currentUser} added "${ruleTitleOnly}" in the automod config`,
      bodyMarkdown = subject + ' by u/auto-advancement\n\n' + indent_codeblock(content);
    await context.reddit.modMail.createModNotification({
      subject, bodyMarkdown, subredditId,
    });
  }
);

/// ---

Devvit.addMenuItem({
  location: 'subreddit',
  label: 'create autonmod rule (comments)',
  forUserType: 'moderator',
  async onPress(_event, context: Devvit.Context) {
    const wikipageName = 'config/automoderator', { reddit } = context,
      subredditName = await context.reddit.getCurrentSubredditName();
    try {
      const wikiPage = await reddit.getWikiPage(subredditName, wikipageName),
        { content } = wikiPage;
      parseAllDocuments(content);
    } catch (error) {
      context.ui.showToast(`something went wrong. perhaps try creating the automoderator page? if you have nothing to add then just add ---`);
      return;//throw error;
    }
    //createAutonmodRule
    context.ui.showForm(createAutonmodCommentRule);
  },
});

const createAutonmodCommentRule = Devvit.createForm(
  {
    fields: [
      {
        type: 'string',
        name: 'ruleTitle',
        label: '# rule title:',
        helpText: 'does not corrosponds to anything in automoderator code',
      },
      {
        type: 'string',
        name: 'title',
        label: 'title (regex):',
        helpText: 'corrosponds to `title (regex):` in automoderator code',
      },
      {
        type: 'string',
        name: 'body',
        label: 'body (regex):',
        helpText: 'corrosponds to `body (regex):` in automoderator code',
      },
      {
        type: 'paragraph',
        name: 'comment',
        label: 'comment: |',
        helpText: 'corrosponds to the `comment:` block in automoderator code',
      },
      {
        type: 'select',
        name: 'action',
        label: 'action:',
        helpText: 'corrosponds to the `action:` block in automoderator code',
        options: [
          { label: 'remove Comment', value: 'remove' },
          { label: 'mark as spam (`action: spam`)', value: 'spam' },
          { label: 'report Comment', value: 'report' },
        ],
        defaultValue: [],
        multiSelect: false,
      },
      {
        type: 'select',
        name: 'is_top_level',
        label: 'is_top_level:',
        helpText: 'corrosponds to the `is_top_level:` block in automoderator code',
        options: [
          { label: 'match both top level and non top level', value: 'both' },
          { label: 'match top level comments only', value: 'true' },
          { label: 'match non top level only', value: 'flase' },
        ],
        defaultValue: ['both'],
        multiSelect: false,
        required: true,
      },
      {
        type: 'string',
        name: 'action_reason',
        label: 'action_reason:',
        helpText: 'corrosponds to `action_reason:` in automoderator code',
      },
      {
        type: 'boolean',
        name: 'moderators_exempt',
        label: 'moderators_exempt: false?',
        helpText: 'corrosponds to `moderators_exempt:` in automoderator code. if checked will add `moderators_exempt: false` to the rule',
      },
    ], title: 'Automoderator Rule Settings',
    description: 'Your\'e about add a `type: comment` rule',
    acceptLabel: 'Create',
  },
  async function (event, context: Devvit.Context) {
    const wikipageName = 'config/automoderator', { reddit } = context,
      subredditName = await context.reddit.getCurrentSubredditName(),
      currentUser = await context.reddit.getCurrentUsername();
    if (currentUser === undefined) return context.ui.showToast(`there is no currentUser`);
    const wikiPage = await reddit.getWikiPage(subredditName, wikipageName);
    const docs = YamlEditor.parseAll(wikiPage.content);
    const newDoc = docs.appendDoc(null);
    newDoc.setKey('type', 'comment', YAML_NO_QUOTE);
    if ((event.values.title ?? '').length > 0) {
      newDoc.setKey('title (regex)', event.values.title, YAML_QUOTE_SINGLE);
    }
    if ((event.values.body ?? '').length > 0) {
      newDoc.setKey('body (regex)', event.values.body, YAML_QUOTE_SINGLE);
    }
    if ((event.values.comment ?? '').length > 0) {
      newDoc.setKey('comment', event.values.comment, YAML_BLOCK_LITERAL);
    }
    if ((event.values.is_top_level ?? []).length > 0) {
      const selection = event.values.is_top_level[0]!;
      if (selection === 'true' || selection === 'false') {
        newDoc.setKey('is_top_level', selection, YAML_BLOCK_LITERAL);
      }
    }

    let report = false;
    const actions = (event.values.action ?? []);
    if (actions.length === 1) {
      newDoc.setKey('action', event.values.action[0], YAML_NO_QUOTE);
      if (event.values.action[0] === 'report') report = true;
    } else if (actions?.length === 0 || actions?.length === undefined) {
      // none
    } else {
      context.ui.showToast(`you can only pick one action!`);
    }

    if (event.values.moderators_exempt) {
      newDoc.setKey('moderators_exempt', false);
    }

    if ((event.values.action_reason ?? '').length > 0) {
      newDoc.setKey('action_reason', event.values.action_reason, YAML_QUOTE_SINGLE);
      if (report) {
        newDoc.setKey('report_reason', event.values.action_reason, YAML_QUOTE_SINGLE);
      }
    }

    let ruleTitle: string = 'rule-title: ', ruleTitleOnly;
    if ((event.values.ruleTitle ?? '').length > 0) {
      ruleTitle += ruleTitleOnly = String(event.values.ruleTitle);
    } else ruleTitle += ruleTitleOnly = 'untitled Rule';
    ruleTitle = `${ruleTitle}\ncreated-At: ${Date()}\ngenerated-for: u/${currentUser}`;
    ruleTitle += `\ngenerated-by: developers.reddit.com/apps/auto-advancement`;
    newDoc.setDocumentComment(ruleTitle);

    const content = docs.toString();
    await reddit.updateWikiPage({
      subredditName, page: wikipageName, content,
      reason: `action_reason: u/${currentUser} added the rule "${ruleTitleOnly}"`,
    });
    context.ui.showToast(`Done!`);

    const subredditId = (await context.reddit.getCurrentSubreddit()).id,
      subject = `u/${currentUser} added "${ruleTitleOnly}" in the automod config`,
      bodyMarkdown = subject + ' by u/auto-advancement\n\n' + indent_codeblock(content);
    await context.reddit.modMail.createModNotification({
      subject, bodyMarkdown, subredditId,
    });
  }
);

export default Devvit;
