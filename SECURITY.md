# Security policy

## Reporting a problem in this tool

If you find a security problem in `dev-explained` itself (for example, the
inventory reading a real `.env` file, printing a secret, or the skill reaching
the network or changing your code), please do not open a public issue. Use
GitHub's **Report a vulnerability** button in the Security tab of this
repository (private vulnerability reporting).

Please include the version (`plugins/dev-explained/.claude-plugin/plugin.json`),
your operating system and Node version, and the smallest project that shows the
problem. Do not send real keys: use fake values.

## What this tool is and is not

- It reads the code in your local folder (or the project you attach in the
  Claude chat). It does not scan live sites and does not send requests to your
  app.
- It explains terms and points at what is missing. It is not a security
  review: for that, see [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety),
  and for a live app, a professional audit.
- Independent project, not affiliated with or endorsed by Anthropic.

## Em português

Para reportar uma falha na própria ferramenta, use o botão **Report a
vulnerability** na aba Security do repositório, sem abrir issue pública e sem
enviar chaves reais.
