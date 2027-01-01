#!/usr/bin/env bash
# Stops Prelegal on macOS.
exec "$(dirname "${BASH_SOURCE[0]}")/stop.sh" "$@"
