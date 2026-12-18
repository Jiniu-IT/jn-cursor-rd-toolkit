"use strict";

function stripSqlComments(sql) {
  return String(sql || "")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .replace(/#[^\n]*/g, " ");
}

function firstKeyword(sql) {
  const cleaned = stripSqlComments(sql).trim();
  const match = cleaned.match(/^([A-Za-z]+)/);
  return match ? match[1].toUpperCase() : "";
}

function classifySql(sql) {
  const cleaned = stripSqlComments(sql).trim();
  if (!cleaned) {
    return "other";
  }
  const upper = cleaned.toUpperCase();
  const keyword = firstKeyword(cleaned);
  if (keyword === "SELECT" || keyword === "SHOW" || keyword === "DESC" || keyword === "DESCRIBE" || keyword === "EXPLAIN") {
    return "select";
  }
  if (keyword === "WITH") {
    if (/\b(CREATE|ALTER|DROP|TRUNCATE|RENAME|COMMENT)\b/.test(upper)) {
      return "ddl";
    }
    if (/\b(INSERT|UPDATE|DELETE|REPLACE)\b/.test(upper)) {
      return "dml";
    }
    return "select";
  }
  if (keyword === "CREATE" || keyword === "ALTER" || keyword === "DROP" || keyword === "TRUNCATE" || keyword === "RENAME" || keyword === "COMMENT") {
    return "ddl";
  }
  if (keyword === "INSERT" || keyword === "UPDATE" || keyword === "DELETE" || keyword === "REPLACE") {
    return "dml";
  }
  return "other";
}

function hasDdl(sql) {
  const parts = stripSqlComments(sql)
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return classifySql(sql) === "ddl";
  }
  return parts.some((part) => classifySql(part) === "ddl");
}

module.exports = {
  classifySql,
  hasDdl,
};
