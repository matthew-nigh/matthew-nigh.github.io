#!/usr/bin/env bash
set -euo pipefail

preview_ref=refs/heads/site-previews
tracking_ref=refs/remotes/origin/site-previews

# ls-remote exits 2 when the branch is absent. Other failures must stop deploys.
fetch_previews() {
  local status
  if git ls-remote --exit-code --heads origin "$preview_ref" >/dev/null; then
    git fetch --no-tags origin "+$preview_ref:$tracking_ref" || exit $?
  else
    status=$?
    if [[ "$status" != 2 ]]; then
      exit "$status"
    fi
    return 1
  fi
}

if [[ "$1" == assemble ]]; then
  if fetch_previews; then
    mkdir -p dist/preview
    git archive "$tracking_ref" | tar -x -C dist/preview
  fi
  exit
fi

operation=$1
number=$2
if [[ ! "$operation" =~ ^(store|remove)$ || ! "$number" =~ ^[1-9][0-9]*$ ]]; then
  echo 'Expected store or remove and a positive PR number.' >&2
  exit 1
fi

starting_ref=HEAD
if fetch_previews; then
  starting_ref=$tracking_ref
elif [[ "$operation" == remove ]]; then
  exit
fi

worktree=$(mktemp -d)
git worktree add --detach "$worktree" "$starting_ref"
trap 'git worktree remove --force "$worktree"' EXIT
if [[ "$starting_ref" == HEAD ]]; then
  git -C "$worktree" switch --orphan site-previews
fi

folder="pr-$number"
rm -rf -- "$worktree/$folder"
if [[ "$operation" == store ]]; then
  cp -R -- "$3" "$worktree/$folder"
fi

git -C "$worktree" add -A
if ! git -C "$worktree" diff --cached --quiet; then
  git -C "$worktree" \
    -c user.name='github-actions[bot]' \
    -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
    commit -m "$operation preview for PR #$number"
  git -C "$worktree" push origin "HEAD:$preview_ref"
fi
