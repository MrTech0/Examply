# Examply

Aplicación web para preparar exámenes de certificación tecnológica mediante prácticas y simulacros. El catálogo se organiza por área de estudio, proveedor y examen. El intento activo y los simulacros completados se guardan en el navegador.

- **Cloud → Microsoft → AZ-900** ofrece prácticas de 50 preguntas y cinco simulacros de 45 minutos. Los dos modos usan un banco compartido de 260 preguntas originales con explicaciones respaldadas por Microsoft Learn.
- **Redes → Cisco → CCST IT Support (100-140)** ofrece cinco simulacros de 50 preguntas y 50 minutos, con un banco separado de 52 preguntas para las prácticas sin límite de tiempo. El reparto por dominio lo define Examply sobre el [temario de Cisco](https://learningnetwork.cisco.com/s/ccst-it-support-exam-topics).

Cada intento mezcla 48 preguntas de selección, un ejercicio de ordenar acciones y uno de emparejar elementos. La corrección explica cada opción de selección y cada posición o pareja de los ejercicios.

## Ejecutar en local

Usa Node.js 26 LTS y la versión de pnpm indicada en el campo `packageManager` de `package.json`. Ejecuta estos comandos desde la carpeta que contiene `package.json` y `pnpm-lock.yaml`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Vite muestra en la terminal la dirección de la aplicación.

## Verificación

```sh
pnpm lint
pnpm fmt:check
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Oxlint comprueba reglas de corrección y de hooks de React. `pnpm test` comprueba el motor y los bancos de preguntas. `pnpm build` valida los tipos y el catálogo y genera `dist/`. Las pruebas Playwright recorren la interfaz en Chromium. Para usar Chrome ya instalado, configura `EXAMPLY_BROWSER_CHANNEL=chrome` en tu entorno.

`pnpm fmt` aplica el formato de Oxfmt a TypeScript, TSX y CSS en `src/`, incluido el orden de las clases de Tailwind en `className`. `pnpm fmt:check` comprueba el formato igual que GitHub Actions.

## Mantener el proyecto

- `src/exam` contiene las reglas del intento y el adaptador de almacenamiento local.
- `src/content/study-catalog.ts` define las áreas, los proveedores y los exámenes que aparecen en la navegación.
- `src/content/az-900` contiene la configuración y el banco, organizado por dominio. Cada simulacro contiene 14 preguntas de nube, 19 de arquitectura y servicios y 17 de administración y gobernanza.
- `src/content/ccst-it-support` contiene los bancos del CCST IT Support. Los conjuntos numerados identifican los simulacros y las preguntas con `set: null` pertenecen a práctica. Cada uno de los seis conjuntos cubre los 21 objetivos del temario.
- `src/components` contiene la interfaz de Examply. Sus controles compartidos se incorporaron con shadcn/ui 4.23.1. El tema de Tailwind CSS está en `src/index.css`.
- Las versiones directas están fijadas en `package.json` y `pnpm install --frozen-lockfile` reproduce las versiones de `pnpm-lock.yaml`.

El [documento de diseño](docs/superpowers/specs/2026-11-29-examply-design.md) describe la navegación, el estado de un intento y las reglas de corrección.

## Publicar en GitHub Pages

En **Settings → Pages**, selecciona **GitHub Actions** como origen. El [flujo de publicación](.github/workflows/pages.yml) compila, verifica y publica `dist/` cuando se actualiza `main`.
