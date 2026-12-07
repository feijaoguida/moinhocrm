# Task 14-03 — Página de Venda do SaaS na Raiz (`/`)

- **Fase:** Phase 14 — SaaS Root Landing & `moinhomaquinas` Migration
- **Status:** Concluída
- **Spec:** `specs/004-saas-landing-and-moinhomaquinas-migration/spec.md` (FR-03)
- **Tasks SpecKit:** T095–T098

## Objetivo
Construir a página de venda comercial da plataforma SaaS na raiz (`http://localhost:3000/` e `https://moinhocrm.vercel.app/`) com SSR, design profissional, acessibilidade WCAG AA, dados estritamente factuais e vitrine navegável conectada ao ambiente real da Moinho Máquinas (`/moinhomaquinas`).

## Entregáveis
- Módulo `src/modules/saas/landing-content.ts` contendo copy comercial verídica, pilares reais do produto, passos de onboarding, perfis de contratação sob consulta (`Starter`, `Profissional`, `Enterprise`), FAQ e builders JSON-LD factuais (`Organization`, `SoftwareApplication`, `FAQPage`).
- Componentes modulares em `src/components/saas/`:
  - `saas-header.tsx` (navegação, acesso ao painel `/admin/login` e CTA principal)
  - `saas-hero.tsx` (headline de conversão B2B, CTAs para demonstração e `/moinhomaquinas`, destaque visual da plataforma)
  - `saas-features.tsx` (6 pilares reais já implementados no CMS)
  - `saas-showcase.tsx` (vitrine ao vivo com links para `/moinhomaquinas`, `/moinhomaquinas/equipamentos` e `/moinhomaquinas/projetos` + modos de acesso path/subdomínio/domínio próprio)
  - `saas-how-it-works.tsx` (jornada de implantação em 3 etapas)
  - `saas-plans-overview.tsx` (formatos de contratação sob consulta alinhados a `planKey` e `allowCustomDomains`, sem checkout/preços fictícios)
  - `saas-faq.tsx` (perguntas frequentes reais)
  - `saas-footer.tsx` (rodapé institucional e links rápidos)
  - `saas-landing-page.tsx` (composição SSR integrada a `src/app/(public)/page.tsx`)

## Critérios de Aceite
- Acesso a `/` em `localhost:3000` e `moinhocrm.vercel.app` exibe a página de venda do SaaS completa, sem conteúdo da Moinho misturado fora da seção de vitrine.
- Nenhum número, depoimento, avaliação ou preço fictício é exibido (100% aderente à Constituição).
- Responsiva em mobile/tablet/desktop, contraste WCAG AA e compatível com `cacheComponents: true` (sem `force-dynamic`).
- `pnpm check` e `pnpm build` passam sem avisos ou erros.

