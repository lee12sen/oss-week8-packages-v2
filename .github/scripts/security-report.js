// npm audit(audit.json) + Snyk(snyk.json) 결과를 하나의 Markdown 리포트로 만든다
const fs = require('fs');

const readJson = (file) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
};

const audit = readJson('audit.json');
const snyk = readJson('snyk.json');
const { GITHUB_SHA, GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
const L = [];

L.push('# 🔒 보안 스캔 리포트', '');
L.push(`- 실행 시각: ${new Date().toISOString()}`);
L.push(`- 커밋: \`${GITHUB_SHA ?? 'local'}\``);
if (GITHUB_RUN_ID) L.push(`- 실행 로그: ${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`);

// 1) npm audit
let auditTotal = 0;
L.push('', '## 1. npm audit', '');
if (!audit) {
  L.push('⚠️ audit.json을 읽지 못했습니다.');
} else {
  const c = audit.metadata?.vulnerabilities ?? {};
  auditTotal = c.total ?? 0;
  L.push('| critical | high | moderate | low | total |', '|---|---|---|---|---|');
  L.push(`| ${c.critical ?? 0} | ${c.high ?? 0} | ${c.moderate ?? 0} | ${c.low ?? 0} | **${auditTotal}** |`);
  const vulns = Object.values(audit.vulnerabilities ?? {});
  if (vulns.length) {
    L.push('', '| 패키지 | 심각도 | 영향 버전 | 내용 | 수정 방법 |', '|---|---|---|---|---|');
    for (const v of vulns) {
      const adv = (v.via ?? []).find((x) => typeof x === 'object');
      const desc = adv ? `[${adv.title}](${adv.url})` : `via ${(v.via ?? []).join(', ')}`;
      const fix = v.fixAvailable === true ? '`npm audit fix`'
        : v.fixAvailable ? `breaking 변경 필요 (${v.fixAvailable.name}@${v.fixAvailable.version})` : '없음';
      L.push(`| ${v.name} | ${v.severity} | ${v.range} | ${desc} | ${fix} |`);
    }
  }
}

// 2) Snyk
let snykTotal = 0;
L.push('', '## 2. Snyk', '');
if (!snyk) {
  L.push('⚠️ snyk.json이 없습니다. SNYK_TOKEN 시크릿을 확인하세요.');
} else if (snyk.error) {
  L.push(`⚠️ Snyk 오류: ${snyk.error}`);
} else {
  const projects = Array.isArray(snyk) ? snyk : [snyk];
  const uniq = new Map();
  for (const v of projects.flatMap((p) => p.vulnerabilities ?? [])) {
    uniq.set(`${v.id}|${v.packageName}@${v.version}`, v);
  }
  const vulns = [...uniq.values()];
  snykTotal = vulns.length;
  const n = (s) => vulns.filter((v) => v.severity === s).length;
  L.push('| critical | high | medium | low | total |', '|---|---|---|---|---|');
  L.push(`| ${n('critical')} | ${n('high')} | ${n('medium')} | ${n('low')} | **${snykTotal}** |`);
  if (vulns.length) {
    L.push('', '| 심각도 | 패키지 | 취약점 | 의존 경로 | 업그레이드로 해결 |', '|---|---|---|---|---|');
    for (const v of vulns) {
      L.push(`| ${v.severity} | ${v.packageName}@${v.version} | [${v.title}](https://security.snyk.io/vuln/${v.id}) | ${(v.from ?? []).join(' › ')} | ${v.isUpgradable ? '예' : '아니오'} |`);
    }
  }
}

const total = auditTotal + snykTotal;
L.push('', '---', total
  ? `**총 ${total}건 발견** → Dependabot PR 또는 의존성 업데이트로 조치하세요.`
  : '✅ 발견된 취약점이 없습니다.');

const md = L.join('\n');
fs.writeFileSync('security-report.md', md);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `total=${total}\n`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);