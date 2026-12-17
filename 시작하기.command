#!/bin/bash
# 맥: 이 파일을 더블클릭하면 게임이 브라우저에서 열려요.
cd "$(dirname "$0")"
OPEN_BROWSER=1 /usr/bin/perl tools/server.pl 8000
