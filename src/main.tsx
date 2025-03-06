// Visit developers.reddit.com/docs to learn Devvit!

import { Devvit } from '@devvit/public-api';
import { parseAllDocuments } from 'yaml'
Devvit.configure({
  redditAPI: true,
});
function normalize_newlines(string: string) { return String(string).replace(/\r\n/g, '\n').replace(/\r/g, '\n'); }
function indent_codeblock(string: string) { return '    ' + normalize_newlines(string).replace(/\n/g, '\n    '); }

async function handlePostEvent(eventType: "on-subkit" | "on-edit", event: any, context: any) {
  const subreddit = await context.reddit.getCurrentSubreddit(), appUser = await context.reddit.getAppUser(), postId = event.post.id;
  let author; const authorId = event.author.id;
  if (authorId) {
    author = await context.reddit.getUserById(authorId);
  } else {
    console.log('no media autor');
    return;
  }
  if (author.id === appUser.id) {
    console.log('i do not reply to myself');
    return;
  }

  const subtredditSettings = await context.settings.get('subtredditSettings');
  if (subtredditSettings === undefined) { return; }
  const automod = parseYAML(subtredditSettings);
  if (automod.status !== 200) return;
  const rules = sortYaml(automod.array);
  //await context.reddit.submitComment({id: postId,text: `${indent_codeblock(JSON.stringify(, null, 2))}\n\nSucess?`});

  // Check if the user is a moderator
  const modPermissions = await author.getModPermissionsForSubreddit(subreddit.name);

  const title = event.post.title, id = event.post.id, body = event.post.body;
  const isModerator = modPermissions.length > 0, now = new Date;
  function runner(rule: any, is_removal: boolean) {
    if (!['submission', 'any'].includes(rule.type ?? 'any')) { return; }
    const exemptionGranted = rule.moderators_exempt !== false && is_removal && isModerator;
    if (exemptionGranted) { return; }
    for (const [checknameFull, check_value] of Object.entries(rule)) {
      const check = checknameFull.match(/([a-z\-]+)\s*\(([a-z\-,]+)\)/);
      if (!check) continue;
      const checkname = check[1];
      switch (checkname) {
        case 'title':

      }
    }
  }
  for (const rule of rules.removalRules) {
    runner(rule, true);
  }
  for (const rule of rules.otherRules) {
    runner(rule, false);
  }
}
function parseYAML(yamlString: string | undefined): any {
  try {
    const documents = parseAllDocuments(String(yamlString), { strict: true });
    const array = documents.map(d => d.toJS()); return { status: 200, array };
  } catch (error) {
    return { status: 400, error };
  }
}
function sortYaml(yamlObject: any): any {
  let index = 0; const removalRules = [], otherRules = [];
  for (const element of yamlObject) {
    const indexed = ++index;
    if ('remove, spam, filter'.split(/, /g).includes(String(yamlObject.action))) {
      removalRules.push({ index: Number(element['priority'] ?? indexed), yamlObject, });
    } else {
      otherRules.push({ index: Number(element['priority'] ?? indexed), yamlObject, });
    }
  }
  return {
    removalRules: removalRules.sort(function (a: { index: number }, b: { index: number }): any {
      return a['index'] - b['index'];
    }).map(o => o.yamlObject),
    otherRules: otherRules.sort(function (a: { index: number }, b: { index: number }): any {
      return a['index'] - b['index'];
    }).map(o => o.yamlObject),
  };
}
Devvit.addSettings([
  {
    type: "paragraph",
    name: "subtredditSettings",
    label: "Enter YAML rules",
    lineHeight: 10,
    onValidate: function (event) {
      const rules = parseYAML(event.value);
      if (rules.status === 400) {
        if (rules.error instanceof Error) {
          return `Error parsing rules: ${rules.error.message}`;
        } else {
          return "Error parsing rules";
        }
      }
    },
  }
]);

// Trigger for post submission
Devvit.addTrigger({
  event: 'PostSubmit',
  onEvent: async (event, context) => {
    await handlePostEvent('on-subkit', event, context);
  },
});

// Trigger for post editing
Devvit.addTrigger({
  event: 'PostUpdate',
  onEvent: async (event, context) => {
    await handlePostEvent('on-edit', event, context);
  },
});


export default Devvit;
