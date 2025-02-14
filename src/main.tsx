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
  let author;
  const authorId = event.author.id;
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
  if (subtredditSettings === undefined) {
    return;
  }
  const rules = sortYaml(parseYAML(subtredditSettings));
  /*await context.reddit.submitComment({id: postId,text: `${indent_codeblock(JSON.stringify(, null, 2))}\n\nSucess?`});*/

  // Check if the user is a moderator
  const modPermissions = await author.getModPermissionsForSubreddit(subreddit.name);

  const isModerator = modPermissions.length > 0;

  for (const rule of rules) {
    if (!['submission', 'any'].includes(rule.type ?? 'any')) {
      continue;
    }
    if (!isModerator || rule.moderators_exempt === false) {

    }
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
    if ('remove, spam, report'.split(/, /g).includes(String(yamlObject.action)) && rule.moderators_exempt) {
      removalRules.push({ index: Number(element['priority'] ?? ++index), yamlObject, });
    } else {
      otherRules.push({ index: Number(element['priority'] ?? ++index), yamlObject, });
    }
  }
  return {
    removalRules: removalRules.sort(function (a: any, b: any): any {
      return a['index'] - b['index'];
    }).map(o => o.yamlObject),
    otherRules: otherRules.sort(function (a: any, b: any): any {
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
