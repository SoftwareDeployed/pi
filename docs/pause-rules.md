# Pause rules

[Auto-goal configuration](../config/auto-goal.json) is copied to `extensions/pi-auto-goal/config.json` under the profile directory on first setup. Edit the installed file and run `/reload`. The underlying fork defaults to no exceptions. Normal tasks still go to Jev (threshold 0.60, up to five continuations).

A step in a guided tour is complete even when there are more steps. A proposal awaiting a human decision should not be retried. These are **configuration**, not extension names built into the guard. Example for a different tool:

```json
{
  "pauseRules": [
    { "label": "Lesson step", "tools": ["teach_next"], "customTypes": ["lesson.step"] },
    { "label": "Awaiting sign-off", "tools": ["submit_change"], "resultIncludes": "submitted for review", "finalIncludesAny": ["awaiting approval", "was declined"] }
  ]
}
```

- Each rule requires a label and at least one exact successful tool name or extension custom message type. These sources are alternatives. Plain assistant prose never triggers a rule alone.
- A simple rule matches the last tool result or a subsequent custom message in the current turn. Errors and truncated responses do not qualify.
- `resultIncludes` is a case-sensitive substring of a successful result, for tools-only rules. Avoid broad matches on tools like `edit` or `bash`.
- `finalIncludesAny` requires a case-insensitive substring in the final answer as well. With this extra condition, evidence may come from earlier in the same user request, including automatic retries. The next user request resets scope.
- Matching is local, independent of tool trace collection. The guard shows the label, skips the model and consumes no continuation. Forced decisions and the continuation limit take precedence.
- Review status is inferred from tool output and the response, not a live approval API. Wording changes can miss a pause. Remove individual rules or use `"pauseRules": []` to turn off event matching. The judge prompt still explains user-paced steps.
