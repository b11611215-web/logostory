#!/bin/bash
# 맥: 이 파일을 더블클릭하면, 같은 와이파이에 있는 휴대폰에서 게임을 할 수 있어요.
# 창에 나오는 "휴대폰 주소"를 휴대폰 브라우저에 입력하세요.
cd "$(dirname "$0")"
PHONE=1 OPEN_BROWSER=1 /usr/bin/perl tools/server.pl 8000
