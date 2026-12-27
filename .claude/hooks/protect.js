let raw = '';
process.stdin.on('data', d => (raw += d));
process.stdin.on('end', () => {
  let t;
  try { t = JSON.parse(raw).tool_input || {}; } catch { console.error('Blocked: unreadable hook input'); process.exit(2); }
  const root = (process.env.CLAUDE_PROJECT_DIR || process.cwd()).replace(/\\/g, '/').toLowerCase();
  const bad = [
    /(^|[\s"'\/=<>@:])\.env(?!\.example)(\.[\w-]+)*($|[\s"';|&)<>*])/,
    /[\w*-]\.(pem|key|p12|jks|keystore|xlsx|xls)($|[\s"';|&)<>])/,
    /(key|local)\.properties|google-services\.json|cfr_nashik_2026_mrsac_resources/,
    /(service-account|credentials)[\w.-]*\.json/,
    /server\/\.data($|[\/\s"'])/,
    /(^|[\s"'=<>])(\.\/)?data\//,
  ];
  for (const v of [t.file_path, t.path, t.glob, t.command]) {
    if (!v) continue;
    const s = String(v).replace(/\\/g, '/').toLowerCase().split(root + '/').join('');
    if (bad.some(r => r.test(s))) { console.error('Blocked: protected file'); process.exit(2); }
  }
});