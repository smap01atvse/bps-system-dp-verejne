/** Locate a connection option without mistaking a braced password for options. */
export function isolatedUrl(url, target) {
  if (!url.startsWith("sqlserver://"))
    throw Error("SQL Server connection required");
  const masked = url.replace(/\{(?:[^}]|}})*\}/g, (m) => " ".repeat(m.length));
  const matches = [...masked.matchAll(/;database=([^;]*)(?=;|$)/gi)];
  if (
    matches.length !== 1 ||
    matches[0][1].toLowerCase() !== "bps_test" ||
    !/^bps_upgrade_test_[a-f0-9]{12}$/.test(target)
  )
    throw Error(
      "Only an isolated test source and generated upgrade target are permitted",
    );
  const m = matches[0];
  return (
    url.slice(0, m.index) +
    ";database=" +
    target +
    url.slice(m.index + m[0].length)
  );
}

export function assertTestDatabase(url) {
  if (!url.startsWith("sqlserver://"))
    throw Error("SQL Server connection required");
  const masked = url.replace(/\{(?:[^}]|}})*\}/g, (m) => " ".repeat(m.length));
  const matches = [...masked.matchAll(/;database=([^;]*)(?=;|$)/gi)];
  if (matches.length !== 1 || matches[0][1].toLowerCase() !== "bps_test")
    throw Error("Only one explicit bps_test database option is allowed");
}
