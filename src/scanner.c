#include "tree_sitter/parser.h"

#include <string.h>

// Same order as `externals` in grammar.js.
enum TokenType {
  QUOTED_STRING,
  WRAPPED_SOURCE,
  SQLPLUS_COMMAND,
  KW_IN,
  KW_OR,
  KW_MOD,
  KW_WITHIN,
  KW_INNER,
  KW_OUTER,
  KW_LEFT,
  KW_RIGHT,
  KW_FULL,
  KW_CROSS,
  KW_NATURAL,
  DIVIDE,
  JSON_CONSTRUCTOR,
  OLD_VALUE,
  FLOAT,
  ERROR_SENTINEL,
};

#define MAX_WORD 16
#define LENGTH(array) (sizeof(array) / sizeof((array)[0]))

void *tree_sitter_plsql_external_scanner_create(void) { return NULL; }

void tree_sitter_plsql_external_scanner_destroy(void *payload) { (void)payload; }

unsigned tree_sitter_plsql_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_plsql_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

static inline void advance(TSLexer *lexer) { lexer->advance(lexer, false); }

static inline bool is_blank(int32_t c) {
  return c == ' ' || c == '\t' || c == '\f' || c == '\v' || c == 0xA0;
}

static inline bool is_line_end(int32_t c) { return c == '\n' || c == '\r'; }

static inline bool is_space(int32_t c) {
  return is_blank(c) || is_line_end(c) || c == 0x85 || c == 0x1680 || (c >= 0x2000 && c <= 0x200B) || c == 0x2028 ||
         c == 0x2029 || c == 0x202F || c == 0x205F || c == 0x2060 || c == 0x3000 || c == 0xFEFF;
}

static inline int32_t lower(int32_t c) { return c >= 'A' && c <= 'Z' ? c + ('a' - 'A') : c; }

static inline bool is_word_char(int32_t c) {
  int32_t l = lower(c);
  return (l >= 'a' && l <= 'z') || (c >= '0' && c <= '9') || c == '_' || c == '$' || c == '#' ||
         (c > 0x7F && !is_space(c));
}

static inline bool at_line_end(TSLexer *lexer) { return is_line_end(lexer->lookahead) || lexer->eof(lexer); }

// Returns the length of the word, and leaves `word` empty if it is too long to be a keyword.
static unsigned scan_word(TSLexer *lexer, char word[MAX_WORD]) {
  unsigned length = 0;
  for (; is_word_char(lexer->lookahead); length++) {
    if (length < MAX_WORD - 1) word[length] = lexer->lookahead > 0x7F ? '?' : (char)lower(lexer->lookahead);
    advance(lexer);
  }
  word[length < MAX_WORD ? length : 0] = '\0';
  return length;
}

// Returns the first character of the code that follows, 0 at the end of the file.
static int32_t skip_comments(TSLexer *lexer) {
  while (!lexer->eof(lexer)) {
    int32_t c = lexer->lookahead;
    if (c != '-' && c != '/' && !is_space(c)) return c;
    advance(lexer);
    if (c == '-') {
      if (lexer->lookahead != '-') return c;
      while (!at_line_end(lexer)) advance(lexer);
    } else if (c == '/') {
      if (lexer->lookahead != '*') return c;
      do {
        advance(lexer);
        while (lexer->lookahead != '*' && !lexer->eof(lexer)) advance(lexer);
        while (lexer->lookahead == '*') advance(lexer);
      } while (lexer->lookahead != '/' && !lexer->eof(lexer));
      advance(lexer);
    }
  }
  return 0;
}

static bool scan_plain_string(TSLexer *lexer) {
  advance(lexer);
  while (!lexer->eof(lexer)) {
    if (lexer->lookahead == '\'') {
      advance(lexer);
      if (lexer->lookahead != '\'') return true;
    }
    advance(lexer);
  }
  return false;
}

// q'[...]' and nq'{...}' with any delimiter, N'...'
static bool scan_quoted_string(TSLexer *lexer) {
  if (lower(lexer->lookahead) == 'n') {
    advance(lexer);
    if (lexer->lookahead == '\'') return scan_plain_string(lexer);
  }
  if (lower(lexer->lookahead) != 'q') return false;
  advance(lexer);
  if (lexer->lookahead != '\'') return false;
  advance(lexer);

  int32_t close = lexer->lookahead;
  switch (close) {
    case '[': close = ']'; break;
    case '(': close = ')'; break;
    case '{': close = '}'; break;
    case '<': close = '>'; break;
    default: if (is_space(close)) return false;
  }
  advance(lexer);
  while (!lexer->eof(lexer)) {
    bool closing = lexer->lookahead == close;
    advance(lexer);
    if (closing && lexer->lookahead == '\'') {
      advance(lexer);
      return true;
    }
  }
  return false;
}

// Everything up to a line with nothing but a slash, or the end of the file.
static bool scan_wrapped_source(TSLexer *lexer) {
  bool has_content = false;
  while (!lexer->eof(lexer)) {
    lexer->mark_end(lexer);
    while (is_blank(lexer->lookahead)) advance(lexer);
    if (lexer->lookahead == '/') {
      advance(lexer);
      while (is_blank(lexer->lookahead)) advance(lexer);
      if (at_line_end(lexer)) return has_content;
    }
    while (!at_line_end(lexer)) {
      if (!is_space(lexer->lookahead)) has_content = true;
      advance(lexer);
    }
    advance(lexer);
  }
  lexer->mark_end(lexer);
  return has_content;
}

// SQL*Plus accepts abbreviations of at least `min` letters.
static const struct {
  const char *name;
  unsigned min;
} COMMANDS[] = {
  {"accept", 3},    {"append", 6},     {"archive", 7},   {"attribute", 9}, {"break", 5},  {"btitle", 3},
  {"clear", 2},     {"column", 3},     {"compute", 4},   {"connect", 4},   {"copy", 4},   {"define", 3},
  {"describe", 4},  {"disconnect", 4}, {"edit", 4},      {"exit", 4},      {"get", 3},    {"help", 4},
  {"host", 2},      {"password", 5},   {"pause", 3},     {"print", 3},     {"prompt", 3}, {"quit", 4},
  {"remark", 3},    {"repfooter", 4},  {"repheader", 4}, {"set", 3},       {"show", 3},   {"shutdown", 8},
  {"spool", 3},     {"start", 3},      {"startup", 7},   {"store", 5},     {"timing", 4}, {"ttitle", 3},
  {"undefine", 5},  {"variable", 3},   {"whenever", 8},
};

static const char *const STATEMENTS[] = {
  "alter",  "analyze", "begin",  "call",     "comment",   "commit", "create",   "declare", "delete",
  "drop",   "exec",    "execute", "grant",   "insert",    "lock",   "merge",    "purge",   "rename",
  "revoke", "rollback", "savepoint", "select", "truncate", "update", "with",
};

static bool is_command(const char *word) {
  size_t length = strlen(word);
  for (unsigned i = 0; i < LENGTH(COMMANDS); i++) {
    if (length >= COMMANDS[i].min && strncmp(word, COMMANDS[i].name, length) == 0) return true;
  }
  return false;
}

static bool is_statement(const char *word) {
  for (unsigned i = 0; i < LENGTH(STATEMENTS); i++) {
    if (strcmp(word, STATEMENTS[i]) == 0) return true;
  }
  return false;
}

// SET TRANSACTION, SET ROLE and SET CONSTRAINTS are SQL.
static bool is_sql_set(const char *command, const char *argument) {
  return strcmp(command, "set") == 0 && (strcmp(argument, "transaction") == 0 || strcmp(argument, "role") == 0 ||
                                         strncmp(argument, "constraint", 10) == 0);
}

// A command takes its whole line, and the next one after a hyphen at the end.
static void scan_command_line(TSLexer *lexer) {
  int32_t previous = ' ', last = ' ';
  while (!lexer->eof(lexer)) {
    int32_t c = lexer->lookahead;
    if (is_line_end(c)) {
      if (last != '-' || previous != ' ') return;
      last = ' ';
      if (c == '\r') {
        advance(lexer);
        if (lexer->lookahead != '\n') continue;
      }
    } else if (!is_blank(c)) {
      previous = last;
      last = c;
    } else if (last != '-') {
      last = ' ';
    }
    advance(lexer);
    if (!is_space(c)) lexer->mark_end(lexer);
  }
}

static bool scan_command(TSLexer *lexer, const char *word) {
  if (!is_command(word)) return false;
  int32_t next = lexer->lookahead;
  if (!is_space(next) && next != ';' && next != '&' && !lexer->eof(lexer)) return false;
  lexer->mark_end(lexer);
  while (is_blank(lexer->lookahead)) advance(lexer);
  if (lexer->lookahead == '.' || lexer->lookahead == '(') return false;
  if (lexer->lookahead == ':') {
    advance(lexer);
    if (lexer->lookahead == '=') return false;
  }
  char argument[MAX_WORD];
  if (scan_word(lexer, argument) > 0) lexer->mark_end(lexer);
  if (is_sql_set(word, argument)) return false;
  scan_command_line(lexer);
  return true;
}

// 5. is a number of its own, but 1..5 is a range and 1.5 is left to the lexer.
static bool scan_trailing_point(TSLexer *lexer) {
  while (lexer->lookahead >= '0' && lexer->lookahead <= '9') advance(lexer);
  if (lexer->lookahead != '.') return false;
  advance(lexer);
  lexer->mark_end(lexer);
  return lexer->lookahead != '.' && !is_word_char(lexer->lookahead);
}

// A slash that is alone on its line runs the statement above it, unless the expression goes on below.
static bool scan_divide(TSLexer *lexer, bool first_on_line) {
  advance(lexer);
  if (lexer->lookahead == '*') return false;
  lexer->mark_end(lexer);
  if (!first_on_line) return true;
  while (is_blank(lexer->lookahead)) advance(lexer);
  if (!at_line_end(lexer)) return true;

  int32_t next = skip_comments(lexer);
  if (next == 0 || next == '@' || next == '/') return false;
  char word[MAX_WORD];
  scan_word(lexer, word);
  return !is_statement(word) && !is_command(word);
}

// The first four can follow every operand: as internal tokens they would clash with INTO, ORDER, MODEL and WITH and multiply the parse states.
// The others are names unless a join follows: FROM t inner WHERE inner.id = 1
static const struct {
  const char *word;
  enum TokenType token;
  const char *next[5];
} KEYWORDS[] = {
  {"in", KW_IN, {NULL}},
  {"or", KW_OR, {NULL}},
  {"mod", KW_MOD, {NULL}},
  {"within", KW_WITHIN, {"group"}},
  {"inner", KW_INNER, {"join"}},
  {"outer", KW_OUTER, {"join", "apply"}},
  {"left", KW_LEFT, {"join", "outer"}},
  {"right", KW_RIGHT, {"join", "outer"}},
  {"full", KW_FULL, {"join", "outer"}},
  {"cross", KW_CROSS, {"join", "apply"}},
  {"natural", KW_NATURAL, {"join", "inner", "left", "right", "full"}},
};

static bool is_followed_by(TSLexer *lexer, const char *const next[5]) {
  char word[MAX_WORD];
  skip_comments(lexer);
  scan_word(lexer, word);
  for (unsigned i = 0; i < 5 && next[i]; i++) {
    if (strcmp(word, next[i]) == 0) return true;
  }
  return false;
}

bool tree_sitter_plsql_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  (void)payload;
  bool recovering = valid_symbols[ERROR_SENTINEL];

  if (valid_symbols[WRAPPED_SOURCE] && !recovering) {
    lexer->result_symbol = WRAPPED_SOURCE;
    return scan_wrapped_source(lexer);
  }

  bool first_on_line = false;
  while (is_space(lexer->lookahead)) {
    if (is_line_end(lexer->lookahead)) first_on_line = true;
    lexer->advance(lexer, true);
  }

  int32_t first = lower(lexer->lookahead);
  if (valid_symbols[QUOTED_STRING] && (first == 'q' || first == 'n')) {
    lexer->result_symbol = QUOTED_STRING;
    if (!scan_quoted_string(lexer)) return false;
    lexer->mark_end(lexer);
    return true;
  }

  if (valid_symbols[DIVIDE] && first == '/') {
    lexer->result_symbol = DIVIDE;
    return scan_divide(lexer, first_on_line);
  }

  if (valid_symbols[FLOAT] && first >= '0' && first <= '9') {
    lexer->result_symbol = FLOAT;
    return scan_trailing_point(lexer);
  }

  bool command = valid_symbols[SQLPLUS_COMMAND] && !recovering;
  if (command && (first == '@' || first == '.') && (first_on_line || lexer->get_column(lexer) == 0)) {
    lexer->result_symbol = SQLPLUS_COMMAND;
    scan_command_line(lexer);
    return true;
  }

  if (first < 'a' || first > 'z') return false;
  char word[MAX_WORD];
  scan_word(lexer, word);
  if (valid_symbols[JSON_CONSTRUCTOR] && !recovering && strcmp(word, "json") == 0) {
    lexer->mark_end(lexer);
    lexer->result_symbol = JSON_CONSTRUCTOR;
    int32_t next = skip_comments(lexer);
    return next == '{' || next == '[';
  }
  // Whether OLD x is the old value of x or a column with an alias is up to the grammar.
  if (valid_symbols[OLD_VALUE] && !recovering && strcmp(word, "old") == 0) {
    lexer->mark_end(lexer);
    lexer->result_symbol = OLD_VALUE;
    int32_t next = skip_comments(lexer);
    return is_word_char(next) || next == '"' || next == '&';
  }
  for (unsigned i = 0; i < LENGTH(KEYWORDS); i++) {
    if (valid_symbols[KEYWORDS[i].token] && strcmp(word, KEYWORDS[i].word) == 0) {
      lexer->mark_end(lexer);
      lexer->result_symbol = KEYWORDS[i].token;
      return !KEYWORDS[i].next[0] || is_followed_by(lexer, KEYWORDS[i].next);
    }
  }
  lexer->result_symbol = SQLPLUS_COMMAND;
  return command && scan_command(lexer, word);
}
