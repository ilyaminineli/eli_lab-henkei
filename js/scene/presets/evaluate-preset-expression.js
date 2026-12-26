function tokenize(expression) {
  const tokens =
    expression.match(
      /[A-Za-z_][A-Za-z0-9_]*|(?:\d*\.\d+|\d+\.\d*|\d+)|[()+*/-]/g,
    ) ?? [];
  if (tokens.join("") !== expression.replace(/\s+/g, ""))
    throw new Error("Invalid preset expression: " + expression);
  return tokens;
}
export function evaluatePresetExpression(expression, values) {
  const tokens = tokenize(expression);
  let index = 0;
  function primary() {
    const token = tokens[index++];
    if (token === "(") {
      const value = sum();
      if (tokens[index++] !== ")")
        throw new Error("Unclosed preset expression.");
      return value;
    }
    if (token === "+" || token === "-") {
      const value = primary();
      return token === "-" ? -value : value;
    }
    if (token === undefined) throw new Error("Incomplete preset expression.");
    if (/^(?:\d*\.\d+|\d+\.\d*|\d+)$/.test(token)) return Number(token);
    if (!Object.hasOwn(values, token))
      throw new Error("Unknown preset value: " + token);
    const value = Number(values[token]);
    if (!Number.isFinite(value))
      throw new Error("Preset value is not numeric: " + token);
    return value;
  }
  function product() {
    let value = primary();
    while (tokens[index] === "*" || tokens[index] === "/") {
      const operator = tokens[index++];
      const right = primary();
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  }
  function sum() {
    let value = product();
    while (tokens[index] === "+" || tokens[index] === "-") {
      const operator = tokens[index++];
      const right = product();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }
  const result = sum();
  if (index !== tokens.length || !Number.isFinite(result))
    throw new Error("Invalid preset expression: " + expression);
  return result;
}
