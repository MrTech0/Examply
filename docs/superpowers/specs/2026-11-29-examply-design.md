# Examply · Diseño de la primera versión

## Objetivo y alcance

Examply es una web pública para preparar certificaciones mediante práctica con corrección inmediata y simulacros cronometrados. La primera versión se centra en el AZ-900 y se publica como sitio estático en GitHub Pages. Cualquiera podrá abrirla sin iniciar sesión. Las respuestas, las marcas y el progreso se gestionan en el navegador.

Una persona puede completar cinco simulacros con preguntas distintas, retomar un intento en curso y revisar el resultado del intento recién terminado. La revisión de intentos anteriores queda fuera del alcance. El idioma inicial propuesto es el español, con los nombres oficiales de los servicios de Azure.

## Formato y banco de preguntas

El PDF de Microsoft Learn aportado para el diseño dedica las páginas 606–612 a la guía del AZ-900 con las habilidades medidas a partir del 20 de julio de 2026. La página 37 establece 45 minutos para los exámenes de Fundamentos y señala que el número de preguntas varía entre los exámenes de certificación. Las 50 preguntas son una decisión de Examply. [Guía de estudio de Microsoft Learn](https://learn.microsoft.com/es-es/credentials/certifications/resources/study-guides/az-900).

| Dominio | Rango oficial | Por sesión | En el banco |
| --- | ---: | ---: | ---: |
| Conceptos de la nube | 25–30 % | 14 (28 %) | 70 |
| Arquitectura y servicios de Azure | 35–40 % | 19 (38 %) | 95 |
| Administración y gobernanza de Azure | 30–35 % | 17 (34 %) | 85 |
| **Total** | | **50** | **250** |

- Habrá cinco conjuntos fijos de 50 preguntas. Cada pregunta pertenece a un solo conjunto. Cada simulacro cubre los tres dominios. El banco completo cubre todas las habilidades del temario.
- Cada práctica toma 50 preguntas del banco con el reparto de la tabla, sin repetir preguntas dentro de ese intento. Una pregunta de práctica puede aparecer en el simulacro al que pertenece.
- Cada pregunta tiene un identificador estable, un dominio, una habilidad, un enunciado, opciones, la solución, una explicación para cada opción y enlaces específicos a documentación oficial de Microsoft. Las preguntas serán originales. Durante la revisión editorial, las variantes que solo cambien nombres o cifras contarán como duplicados.
- Para la primera versión se proponen preguntas de selección única y múltiple. En selección múltiple se indicará cuántas opciones debes elegir. Una pregunta cuenta como acierto cuando la selección coincide exactamente con la solución.
- La preparación de las 250 preguntas forma parte del proyecto. La guía de estudio delimita la cobertura y la documentación oficial de Microsoft fundamenta la corrección. La revisión editorial comprobará que cada opción se puede evaluar con las fuentes citadas y que la explicación enlaza a la sección que la respalda.

## Cómo funciona un intento

### Navegación común

Puedes ir a la pregunta anterior o siguiente, dejar una pregunta sin responder y marcarla como pendiente. Puedes volver directamente a cualquiera de las preguntas marcadas. Como regla propuesta, al quedar respondida se retira su marca. La selección y el orden del intento se conservan al navegar o recargar.

### Práctica

La sesión se hace a tu ritmo. Seleccionar opciones prepara la respuesta. Cuando la selección está completa puedes confirmarla. Al confirmarla se registra y se muestra la corrección. Si es incorrecta, aparece de inmediato por qué esa elección falla y por qué la solución encaja. Si es correcta, puedes abrir la explicación voluntariamente. La respuesta confirmada queda fijada y puede consultarse al retroceder. Las respuestas que queden sin confirmar al finalizar cuentan como preguntas sin responder.

### Simulacro

El reloj empieza al iniciar el intento. Puedes revisar, cambiar o borrar tus respuestas hasta entregar o agotar los 45 minutos. Se guarda la última selección, incluso cuando está incompleta. Si al finalizar faltan opciones por elegir en una pregunta de selección múltiple, cuenta como sin responder. La corrección se muestra después de entregar. Al volver a la página, se calcula el tiempo restante a partir de la hora límite guardada. Si ya venció, se corrigen las respuestas guardadas antes del vencimiento.

Se indicará cuáles de los cinco simulacros se han completado. La opción de iniciar un simulacro nuevo permite elegir entre los pendientes. Un simulacro se considera completado al entregarlo o al vencer el tiempo. Tras completar los cinco, se podrá elegir uno para repetirlo de forma explícita.

### Resultado y revisión

El resultado muestra los aciertos sobre 50, las preguntas incorrectas y las que quedaron en blanco. El desglose por dominio usa como denominador el número de preguntas de ese dominio. La revisión del intento recién completado incluye tu respuesta, la solución, la explicación y los enlaces a Microsoft. El resultado detallado está disponible mientras se consulta ese intento y se descarta al salir de la revisión o recargar.

## Guardado en el navegador

- Se propone un solo intento en curso por perfil de navegador. Al volver, se puede retomar con la pregunta actual, las marcas y las respuestas guardadas. Para iniciar otro intento, se ofrece retomar el existente o descartarlo de forma explícita.
- Se guardará un registro con versión de formato en `localStorage`. Contendrá el intento activo y los identificadores de los simulacros completados. Una actualización de la web conservará los identificadores de los simulacros. Los datos de intento estarán acotados a ese perfil y sitio. Borrar los datos del sitio o restablecer el perfil elimina el progreso local. [Documentación de `localStorage`](https://developer.mozilla.org/es/docs/Web/API/Window/localStorage).
- El intento guarda una copia de las 50 preguntas y de sus reglas al iniciarse. Así puede reanudarse y corregirse con la misma versión si el banco cambia durante el intento. El modo simulacro guarda además la hora límite.
- Al entregar, se quita el intento activo y, en simulacro, se añade su marca de completado en una misma escritura. Los detalles corregidos quedan en memoria durante la revisión. Una sola pestaña puede editar el intento a la vez. Si otra pestaña se abre, informa de que el intento ya está abierto. Cuando se libera el control, se puede retomar desde una pestaña distinta con el estado guardado vigente.
- Si el navegador impide guardar, se podrá hacer la sesión en la pestaña actual y se informará de que se perderá al cerrarla o recargarla.

## Opciones técnicas consideradas

| Opción | Ventaja | Coste |
| --- | --- | --- |
| TypeScript, HTML, CSS y Vite | Pocas dependencias de ejecución | Mantener directamente las actualizaciones de la interfaz conforme cambian las respuestas, las marcas y el tiempo |
| React, TypeScript, CSS y Vite | Componentes reutilizables y hojas de estilo propias | Definir y mantener el tema y los controles comunes desde el inicio |
| React, TypeScript, Tailwind CSS, shadcn/ui y Vite | Componentes reutilizables, controles comunes listos para adaptar y un tema compartido | Dependencias de interfaz y mantenimiento del código de los componentes incorporados |

Se recomienda **React, TypeScript y Vite**, con **Tailwind CSS y shadcn/ui** para la interfaz. React permite reutilizar piezas entre práctica y simulacro. TypeScript ayuda a mantener coherentes los contratos entre las preguntas, los intentos y la interfaz. Tailwind aplica los estilos a partir de un tema compartido. shadcn/ui aporta el código de los controles que se incorporen al repositorio. Vite prepara los archivos estáticos para que GitHub Pages los publique bajo la ruta del repositorio. [Componentes de React](https://react.dev/learn/describing-the-ui) · [shadcn/ui con Vite](https://ui.shadcn.com/docs/installation/vite) · [Despliegue de Vite en GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages).

### Responsabilidades del código

- **Reglas del intento.** Módulos de TypeScript independientes de React para seleccionar las preguntas, registrar o confirmar respuestas, aplicar el plazo del simulacro y calcular la corrección. Reciben la hora como dato al tomar decisiones temporales. Hay una sola representación de las respuestas, de la que se derivan el progreso y los resultados.
- **Interfaz.** Usamos los componentes de shadcn/ui que necesite el recorrido, por ejemplo botones y la confirmación de entrega. Los componentes propios de Examply, como la pregunta, el navegador de preguntas y el temporizador, presentan el estado del intento y traducen las acciones de la persona en operaciones del modo correspondiente. El código de los controles incorporados se mantiene en el repositorio y se revisan las diferencias al adoptar actualizaciones. [Modelo de distribución de shadcn/ui](https://ui.shadcn.com/docs#open-code).
- **Almacenamiento.** Un módulo carga, valida y guarda el registro del navegador. Las reglas reciben datos ya cargados. Los datos incompatibles o dañados tienen una vía de recuperación con un mensaje claro si no se puede reanudar el intento.
- **Contenido.** Archivos JSON versionados en el repositorio con la configuración de la certificación, sus dominios y habilidades, el banco y las asignaciones a simulacros. El AZ-900 aporta sus valores de duración y cobertura. Las reglas leen esos valores para permitir añadir otra certificación con el mismo formato.

## Criterios de experiencia de usuario y diseño visual

- La pregunta y sus opciones tienen la máxima prioridad visual. El modo actual, el avance, las preguntas pendientes y el tiempo restante en simulacro se pueden localizar durante el intento.
- Las acciones de confirmar, pasar de pregunta, marcar como pendiente y entregar se distinguen por su texto y jerarquía visual. Antes de entregar manualmente se informa de cuántas preguntas quedan sin responder.
- La interfaz se adapta a móvil y escritorio. Usará HTML semántico, controles de selección etiquetados, navegación por teclado, foco visible y contraste suficiente. Las marcas y la corrección se expresarán también con texto. Las actualizaciones del reloj evitarán interrumpir al lector de pantalla en cada segundo. [Criterios de accesibilidad WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- Se propone una base visual sobria con tipografía legible y espaciado consistente. Centralizaremos el tema en variables compartidas para colores y tipografía, con nombres que indiquen su función. Los tamaños y estados de un control común se definirán como variantes de ese componente. La dirección gráfica concreta y el recorrido se pueden revisar con wireframes. [Variables de tema de shadcn/ui](https://ui.shadcn.com/docs/theming).

## Verificación antes de publicar

- Validar el catálogo en la compilación. Confirmar 250 identificadores únicos, 50 preguntas por conjunto, reparto de 14/19/17, asignación de cada pregunta a un solo simulacro, soluciones válidas y referencias oficiales. La revisión editorial comprueba las duplicaciones de contenido y la correspondencia entre las explicaciones y sus fuentes.
- Probar con Vitest las reglas de selección, confirmación y cálculo de resultados. Incluir casos de preguntas omitidas, respuesta múltiple y cambios en el instante del vencimiento. [Documentación de Vitest](https://vitest.dev/guide/).
- Verificar en navegador que se pueden marcar y retomar preguntas, recargar la página sin perder el intento y volver a un simulacro después de que venza el plazo. Playwright permite adelantar el reloj en esa comprobación. Revisar también el recorrido con teclado y en pantalla estrecha. [Reloj de Playwright](https://playwright.dev/docs/clock).
- Con la interfaz aprobada, comparar capturas de referencia de una pregunta y su corrección en móvil y escritorio. Usar contenido, reloj y entorno de navegador controlados para que las diferencias reflejen cambios de diseño. [Comparación de capturas en Playwright](https://playwright.dev/docs/test-snapshots).
