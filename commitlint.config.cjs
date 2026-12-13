module.exports = {
  extends: ["@commitlint/config-conventional"],
  defaultIgnores: false,
  plugins: [
    {
      rules: {
        "scope-not-blank": ({ header }) => [
          !/^\w+\(\s*\)!?: /.test(header),
          "scope must not be empty"
        ]
      }
    }
  ],
  rules: {
    "body-leading-blank": [2, "always"],
    "body-max-line-length": [0],
    "footer-leading-blank": [2, "always"],
    "footer-max-line-length": [0],
    "header-max-length": [0],
    "subject-case": [0],
    "subject-full-stop": [0],
    "scope-not-blank": [2, "always"],
    "type-case": [0],
    "type-enum": [0]
  }
};
