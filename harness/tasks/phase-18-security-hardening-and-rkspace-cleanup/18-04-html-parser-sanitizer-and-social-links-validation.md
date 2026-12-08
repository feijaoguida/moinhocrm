# Task 18-04 — Sanitizador HTML por Parser DOM e Validação de `socialLinks`

- **Fase:** Phase 18 — Security Hardening & RKSpace Platform Cleanup
- **Status:** Concluída
- **Spec:** `specs/008-security-hardening-and-rkspace-cleanup/spec.md` (SR-04)
- **Tasks SpecKit:** T161

## Objetivo
Substituir a sanitização HTML por expressões regulares por `sanitize-html` com parser real e restringir `socialLinks` no backend para apenas URLs `http://` ou `https://`.

## Critérios de Aceite
- `sanitizeRichHtml` usa `sanitize-html` mantendo *allowlist* estrita e `rel="noopener noreferrer"` para `target="_blank"`.
- `updateSiteSettingsSchema` rejeita esquemas não-HTTP(S) em `socialLinks`.
- Testes em `src/lib/security/sanitize.test.ts` cobrem casos avançados de XSS/mXSS e passam.

