#!/usr/bin/env bash
# Runs the CAP-030 acceptance pack (UAT-CAP-030.md) and compares each step's
# output with the "Expected" block in that file, byte for byte.
#
# The commands and the expected text are read from the pack itself, so this
# script runs exactly what the pack says. It does not judge for you: after
# each step it prints the pack's "Judge:" line, and the answer (accept,
# accept with notes, or hold) is still yours. Read limits L1 to L9 in the
# pack before you answer.
#
# Usage:
#   bash memory-bank/plans/uat/run-UAT-CAP-030.sh
# Options, as environment variables:
#   UAT_DIR=/some/new/dir   where the three test books go
#                           (default ~/capdesk-uat-030; it must not exist yet)
#   CAP030_SRC=/path        the capdesk checkout to build and run
#                           (default /tmp/capdesk-cap030, the candidate)
#
# It writes only inside UAT_DIR, plus `dist/` in the checkout (the pack's
# own build step). It never touches your real book or your shell history.
# To start over: rm -rf ~/capdesk-uat-030

set -u

here=$(cd "$(dirname "$0")" && pwd)
pack="$here/UAT-CAP-030.md"
[ -f "$pack" ] || { echo "cannot find $pack" >&2; exit 2; }

uat_dir=${UAT_DIR:-$HOME/capdesk-uat-030}
if [ -e "$uat_dir" ]; then
  echo "$uat_dir already exists. Remove it first (rm -rf $uat_dir) or set UAT_DIR to a new folder." >&2
  exit 2
fi

work=$(mktemp -d "${TMPDIR:-/tmp}/uat-cap030.XXXXXX")
steps="$work/steps"
mkdir -p "$steps" "$work/out"

# Pull each step's commands (first ```sh block), expected output (first
# ```text block) and Judge line out of the pack: Setup, then U1 to U7.
awk -v d="$steps" '
  /^## Setup$/          { step = "setup"; print step > (d "/order"); mode = ""; next }
  /^### U[0-9]+ /       { step = $2;      print step > (d "/order"); mode = ""; next }
  /^## /                { step = ""; mode = ""; next }
  step == ""            { next }
  mode == "" && /^```sh$/   && !have_sh[step]   { mode = "sh";   next }
  mode == "" && /^```text$/ && !have_text[step] { mode = "text"; next }
  mode != "" && /^```$/ {
    if (mode == "sh") have_sh[step] = 1; else have_text[step] = 1
    mode = ""; next
  }
  mode == "sh"   { print > (d "/" step ".sh");       next }
  mode == "text" { print > (d "/" step ".expected"); next }
  /^Judge:/      { print > (d "/" step ".judge") }
' "$pack"

for s in $(cat "$steps/order"); do
  if [ ! -s "$steps/$s.sh" ] || [ ! -e "$steps/$s.expected" ]; then
    echo "could not read step $s from the pack; nothing was run" >&2
    exit 2
  fi
done

# Optional overrides, applied to the setup lines that set them.
if [ -n "${UAT_DIR:-}" ]; then
  sed -i.bak "s|^U=~/capdesk-uat-030\$|U=$uat_dir|" "$steps/setup.sh"
  grep -qx "U=$uat_dir" "$steps/setup.sh" || { echo "could not set UAT_DIR in the setup step" >&2; exit 2; }
fi
if [ -n "${CAP030_SRC:-}" ]; then
  sed -i.bak "s|^SRC=/tmp/capdesk-cap030\$|SRC=$CAP030_SRC|" "$steps/setup.sh"
  grep -qx "SRC=$CAP030_SRC" "$steps/setup.sh" || { echo "could not set CAP030_SRC in the setup step" >&2; exit 2; }
  echo "Note: with CAP030_SRC set, the first setup line shows that checkout's commit, not a6c897ba."
fi

# One shell runs every step in order, as one terminal would, so the
# variables, functions and folder that setup makes carry to U1 to U7.
driver="$work/driver.sh"
{
  echo 'unset HISTFILE'
  for s in $(cat "$steps/order"); do
    echo "{ . '$steps/$s.sh'; } > '$work/out/$s.txt' 2>&1"
  done
} > "$driver"

echo "Running the CAP-030 pack from $pack"
echo "Test books go in $uat_dir"
echo
bash "$driver"

pass=0; fail=0; failed=""
for s in $(cat "$steps/order"); do
  name=$s; [ "$s" = setup ] && name=Setup
  if cmp -s "$steps/$s.expected" "$work/out/$s.txt"; then
    echo "PASS  $name: output matches the pack exactly"
    pass=$((pass + 1))
  else
    echo "FAIL  $name: output differs from the pack (- expected, + got):"
    diff -u "$steps/$s.expected" "$work/out/$s.txt" | sed -n '3,$p' | sed 's/^/      /'
    fail=$((fail + 1)); failed="$failed $name"
  fi
  if [ -s "$steps/$s.judge" ]; then
    fold -s -w 76 "$steps/$s.judge" | sed 's/^/      /'
  fi
  echo
done

echo "Result: $pass of $((pass + fail)) steps match the pack.${failed:+ Differ:$failed.}"
echo "Each step's full output is in $work/out/ (setup.txt, U1.txt ... U7.txt)."
[ -f "$uat_dir/hostile.md" ] && echo "U7's block is $uat_dir/hostile.md, if you want to open it in your markdown viewer."
echo
echo "Matching output is not the acceptance. Read limits L1 to L9 in the pack, then"
echo "answer accept, accept with notes, or hold (name the step), with your name,"
echo "the date and your shell."
[ "$fail" -eq 0 ]
