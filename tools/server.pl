#!/usr/bin/perl
# 로고스토리용 아주 작은 웹 서버 (맥에 기본으로 깔린 Perl로 동작, 설치 필요 없음)
# 사용법: perl tools/server.pl [포트번호]
use strict;
use utf8;   # 이 파일 안의 한글을 글자로 읽기 (안 그러면 창에 한글이 깨져 보임)
use warnings;
use IO::Socket::INET;
use File::Basename qw(dirname);
use Cwd qw(abs_path);

my $root = abs_path(dirname(abs_path($0)) . '/..');
my $want = $ARGV[0] || 8000;
# PHONE=1 이면 같은 와이파이의 휴대폰에서도 접속할 수 있게 열어 둠 (휴대폰으로하기.command)
my $phone = ($ENV{PHONE} || '') eq '1';
my $host = $phone ? '0.0.0.0' : '127.0.0.1';
my ($srv, $port);
for my $p ($want .. $want + 20) {
  $srv = IO::Socket::INET->new(LocalAddr => $host, LocalPort => $p, Listen => 16, ReuseAddr => 1);
  if ($srv) { $port = $p; last }
}
die "빈 포트를 찾지 못했어요.\n" unless $srv;

my $url = "http://localhost:$port/";
binmode STDOUT, ':utf8';
$| = 1;
print "\n  로고스토리 서버가 켜졌어요: $url\n";
print "  퀴즈 검사 도구: ${url}tools/quiz-check.html\n";
if ($phone) {
  my $ip = '';
  for my $if (qw(en0 en1 en2)) { $ip = `ipconfig getifaddr $if 2>/dev/null`; chomp $ip; last if $ip }
  if ($ip) {
    print "  ─────────────────────────────────────────────\n";
    print "  📱 휴대폰 주소:  http://$ip:$port/\n";
    print "  ─────────────────────────────────────────────\n";
    print "  1) 휴대폰을 이 맥과 같은 와이파이에 연결하세요.\n";
    print "  2) 휴대폰 사파리(또는 크롬) 주소창에 위 주소를 그대로 입력하세요.\n";
    print "  (맥에서 '들어오는 연결을 허용할까요?' 창이 뜨면 '허용'을 누르세요.)\n";
  } else {
    print "  와이파이 주소를 찾지 못했어요. 맥이 와이파이에 연결되어 있는지 확인해 주세요.\n";
  }
}
print "  게임을 하는 동안 이 창을 닫지 마세요. 끝내려면 이 창을 닫으면 돼요.\n\n";
system('open', $url) if ($ENV{OPEN_BROWSER} || '') eq '1';

my %mime = (
  html => 'text/html; charset=utf-8', js => 'text/javascript; charset=utf-8',
  json => 'application/json; charset=utf-8', css => 'text/css; charset=utf-8',
  png => 'image/png', woff2 => 'font/woff2', txt => 'text/plain; charset=utf-8',
  md => 'text/plain; charset=utf-8', svg => 'image/svg+xml', ico => 'image/x-icon',
);
$SIG{PIPE} = 'IGNORE';

while (my $c = $srv->accept) {
  my $req = <$c>;
  unless (defined $req) { close $c; next }
  while (my $l = <$c>) { last if $l =~ /^\r?\n$/ }
  my ($m, $path) = $req =~ m{^(GET|HEAD) (\S+)};
  unless ($m) { print $c "HTTP/1.0 405 Method Not Allowed\r\nConnection: close\r\n\r\n"; close $c; next }
  $path =~ s/[?#].*//;
  $path =~ s/%([0-9A-Fa-f]{2})/chr(hex $1)/ge;
  $path .= 'index.html' if $path =~ m{/$};
  my $file = $root . $path;
  if ($path =~ m{\.\.} ) {
    print $c "HTTP/1.0 403 Forbidden\r\nConnection: close\r\n\r\n";
  } elsif (-d $file) {
    print $c "HTTP/1.0 301 Moved\r\nLocation: $path/\r\nConnection: close\r\n\r\n";
  } elsif (-f $file && open(my $fh, '<:raw', $file)) {
    local $/; my $data = <$fh>; close $fh;
    my ($ext) = $file =~ /\.(\w+)$/;
    my $type = $mime{lc($ext // '')} || 'application/octet-stream';
    print $c "HTTP/1.0 200 OK\r\nContent-Type: $type\r\nContent-Length: " . length($data)
      . "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
    print $c $data if $m eq 'GET';
  } else {
    my $body = "Not found: $path";
    print $c "HTTP/1.0 404 Not Found\r\nContent-Type: text/plain\r\nContent-Length: " . length($body)
      . "\r\nConnection: close\r\n\r\n$body";
  }
  close $c;
}
