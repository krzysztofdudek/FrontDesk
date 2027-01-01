#!/usr/bin/env bash
# front-desk.sh <claude|codex|copilot> <start|child|end>
# Hands a moment of a session to the command front-desk, which has all the words. It never holds a session up: after seven
# seconds it lets go, before the ten that the program gives a hook, and ends the command with all that it started. Bash 3.2
# of macOS has to run it, and macOS has no `timeout`.
host=$1 moment=$2
program=$(command -v front-desk) || program=$HOME/.local/bin/front-desk

# One line of JSON. {} says that there is nothing to say, and anything else than JSON that the command gave no answer.
answer=
if [ -x "$program" ]; then
  pid=
  # With job control the command leads its own process group, so one signal reaches all of it. It says its number first.
  {
    read -r -t 7 pid
    IFS= read -r -t 7 answer
  } < <(exec 2>/dev/null; set -m; sh -c 'echo "$$"; exec "$0" "$@"' "$program" hook "$moment" "$host" <&0 &)
  case $answer in '{'*'}') printf '%s\n' "$answer"; exit 0 ;; esac
  [ -z "$pid" ] || kill -KILL -- "-$pid" 2>/dev/null
elif [ ! -e "$HOME/.oma/front-desk/config/computer.json" ] && [ ! -e "$HOME/.config/front-desk/computer.json" ]; then
  exit 0
fi

# A helper asks whoever started it anyway, and a turn that ends is let go.
[ "$moment" = start ] || exit 0
text='This computer has a page for questions to the owner, Front Desk, but its command front-desk did not answer in time. Before you ask the owner anything, type front-desk status: when it ends with 0, ask on the page, else ask in the chat.'
if [ "$host" = copilot ]; then printf '{"additionalContext":"%s"}\n' "$text"
else printf '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' "$text"; fi
