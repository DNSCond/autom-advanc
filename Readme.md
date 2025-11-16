# Automated Advancement (Automoderator-configurator)

[view the full documentation of automoderator here](https://www.reddit.com/r/reddit.com/wiki/automoderator/full-documentation/)

## what is this?

this is a bot that lets you add, and remove automoderator rules.
here is an example of a rule added. to add or remove rules simply use menu items.

```yaml
# rule-title: rule title
# created-At: Tue Aug 05 2025 15:23:34 GMT+0000 (Coordinated Universal Time)
# generated-for: u/antboiy
# generated-by: developers.reddit.com/apps/auto-advancement

type: submission
title (regex): 'title in python regex'
body (regex): 'body in python regex'
comment: |-
  the comment automoderator needs to make

  indenation will be handled for you
action: remove
moderators_exempt: false
action_reason: 'the reason of the action'
```

the `rule-title` is used for the delete command. do not title rules the same as another.

## changelog

### 0.0.6

- fixed is_top_level, actually
- toast will say what type of rule was just created

### 0.0.5

- fixed is_top_level, i think
- changed some behavior on the `---`

### 0.0.4

- started the changelog at 0.0.4
- added the delete function
