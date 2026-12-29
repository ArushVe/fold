#!/bin/zsh
cd "${0:A:h}"
if [[ ! -x processor || Process.swift -nt processor ]]; then
  if [[ -d /Library/Developer/CommandLineTools/usr/bin ]]; then
    export DEVELOPER_DIR=/Library/Developer/CommandLineTools
  fi
  swiftc Process.swift -o processor || exit 1
fi
exec python3 server.py --open
