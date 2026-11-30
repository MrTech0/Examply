# MVP de Examply

> **For agentic workers:** Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkboxes.

**Objetivo** — entregar una web estática pública para practicar y simular el AZ-900.

**Arquitectura** — React presenta el intento. TypeScript concentra las reglas de navegación, corrección y tiempo. Un adaptador guarda el intento local y JSON contiene la configuración del examen y sus preguntas.

**Tecnologías** — React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Vitest, Playwright y GitHub Pages. Usar las últimas versiones estables compatibles y fijar la resolución con `pnpm-lock.yaml`.

**Diseño** — [Examply](../specs/2026-11-29-examply-design.md).

## Restricciones

- Práctica de 50 preguntas sin límite, corrección inmediata al confirmar y explicación optativa al acertar.
- Cinco simulacros de 50 preguntas disjuntas con 45 minutos y reparto de 14/19/17. El plazo corre con la pestaña cerrada.
- Las respuestas y marcas se guardan localmente en el navegador. La revisión detallada dura lo que el intento recién completado.
- Preguntas originales y referencias a documentación oficial de Microsoft. Interfaz accesible en español.

## Motor y almacenamiento

- [x] Probar en `src/exam/engine.test.ts` que una respuesta de práctica confirmada queda fijada, una selección incompleta cuenta en blanco y al llegar al plazo se rechazan cambios.
- [x] Implementar las reglas en `src/exam/engine.ts` con tipos en `src/exam/types.ts` y un adaptador de navegador en `src/exam/storage.ts`.
- [x] Probar y corregir el guardado de intentos activos, el cierre y el uso de los cinco simulacros.

## Catálogo y banco de preguntas

- [x] Añadir `src/content/az-900/config.ts` y tres archivos JSON independientes por dominio. Cada pregunta lleva conjunto, habilidad, opciones, solución, explicaciones y referencia oficial.
- [x] Validar en `src/content/catalog.test.ts` que existen 250 preguntas con identificadores únicos, que cada simulacro tiene su reparto completo y que las referencias y las soluciones tienen la forma esperada.

## Interfaz y publicación

- [x] Comprobar con Playwright las transiciones entre inicio, pregunta, corrección y resultado. Cubrir recarga, vencimiento, marcas y acceso con teclado.
- [x] Crear la interfaz con React, Tailwind y controles shadcn/ui. Mantener el acceso al almacenamiento y al tiempo fuera de los componentes de presentación.
- [x] Compilar con la ruta de proyecto de GitHub Pages, configurar el flujo de despliegue y documentar cómo ejecutar las comprobaciones.
- [x] Verificar la compilación, las pruebas del motor, la integridad del banco y el recorrido en navegador. Revisar la apariencia en móvil y escritorio.
