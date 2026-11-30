#!/usr/bin/env bash
# Protects `main` (production) and `dev` (staging) in the Merchsmith org repos with GitHub rulesets.
# Needs the org on GitHub Team (rulesets on private repos return 403 on Free) and a repo admin token (`gh auth`).
#
# Designed so the day-to-day flow does not change (feature → PR to dev → PR dev → main, as git-ship does):
#   main: no direct push (PR required) · 0 required approvals (you can merge your own PRs) · no force-push · no delete
#   dev:  no force-push · no delete (direct pushes still allowed)
#   Org admins can bypass both, for emergencies only.
#
# Idempotent: an existing ruleset with the same name is updated instead of duplicated.
# Usage: scripts/github-protect-branches.sh            (both repos)
#        scripts/github-protect-branches.sh --dry-run  (print the payloads only)
set -euo pipefail

ORG=Merchsmith
REPOS=(merchsmith-backend merchsmith-frontend)
DRY_RUN=${1:-}

main_ruleset() {
  cat <<'JSON'
{
  "name": "protect-main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/main"], "exclude": [] } },
  "bypass_actors": [ { "actor_id": 1, "actor_type": "OrganizationAdmin", "bypass_mode": "always" } ],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false,
        "allowed_merge_methods": ["merge", "squash", "rebase"]
    } }
  ]
}
JSON
}

dev_ruleset() {
  cat <<'JSON'
{
  "name": "protect-dev",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/dev"], "exclude": [] } },
  "bypass_actors": [ { "actor_id": 1, "actor_type": "OrganizationAdmin", "bypass_mode": "always" } ],
  "rules": [ { "type": "deletion" }, { "type": "non_fast_forward" } ]
}
JSON
}

apply() {
  local repo=$1 name=$2 payload=$3
  if [ "$DRY_RUN" = "--dry-run" ]; then
    echo "== $repo / $name"; echo "$payload"; return
  fi
  local id
  id=$(gh api "repos/$ORG/$repo/rulesets" --jq ".[] | select(.name==\"$name\") | .id" 2>/dev/null || true)
  if [ -n "$id" ]; then
    echo "$payload" | gh api -X PUT "repos/$ORG/$repo/rulesets/$id" --input - --jq '"updated \(.name) (\(.id))"'
  else
    echo "$payload" | gh api -X POST "repos/$ORG/$repo/rulesets" --input - --jq '"created \(.name) (\(.id))"'
  fi
}

for repo in "${REPOS[@]}"; do
  apply "$repo" protect-main "$(main_ruleset)"
  apply "$repo" protect-dev "$(dev_ruleset)"
done
