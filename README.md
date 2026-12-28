# PreGrade AI

Prototipo independiente de pregradeo de cartas coleccionables. Inicialmente Pokémon TCG.

## Ejecutar
Abrir `index.html` en un navegador moderno. La medición funciona sin servicios externos; la identificación requiere Internet para TCGdex y, opcionalmente, Tesseract.js. Para publicar el sitio estático, activar GitHub Pages en Settings > Pages > Deploy from a branch > main > / (root).

## MVP 0.3
- Cargar imágenes del anverso y reverso.
- Proponer automáticamente el contorno de cartas verticales sobre fondo mate y uniforme, con ajuste robusto de líneas y rectificación por homografía.
- Proponer márgenes mediante perfiles de contraste RGB en varias líneas de muestreo. Revisar el contorno y confirmar los márgenes antes de guardar.
- Corrección manual de los márgenes o de las cuatro esquinas cuando la detección falla.
- Registrar el método de medición y la versión del programa en los nuevos registros.
- Registrar manualmente daños de esquinas, bordes y superficie.
- Guardar registros localmente, registrar resultado PSA y exportar JSON.

## Identificación de cartas (0.3)
- Buscar por nombre y/o número en TCGdex, en inglés o español (España y Latinoamérica).
- Tras cargar y rectificar el anverso, pulsar Leer foto del anverso. OCR local de la zona superior e inferior con Tesseract.js 6.0.1 (descarga desde CDN).
- Confirmar la ficha exacta mediante comparación visual y elegir la variante física manualmente. No se detecta automáticamente la variante holográfica.
- Guardar identificador, idioma, rareza y variante junto con las mediciones. Los registros anteriores siguen siendo compatibles.
- La búsqueda y el OCR pueden fallar o no cubrir ciertas ediciones. Se mantiene la introducción manual. Las fotos no se envían a TCGdex; el navegador descarga código OCR de terceros, datos de idioma y referencias del catálogo. No constituye autenticación.
- Pruebas unitarias de normalización, extracción de número y orden de candidatos con datos sintéticos. Pendiente de prueba integral en navegador y fotografías reales.

## Límites
No autentica cartas ni predice una nota PSA todavía. No hay garantía ni afiliación con PSA. Las mediciones dependen de la captura y de los puntos marcados. No usar el centrado como nota global. Cartas sin marco claro requieren otro método. El algoritmo es heurístico, no IA entrenada; una detección aceptada puede ser incorrecta. Utilizar fondo contrastante, sin otros objetos, carta completa y vertical. No interpretar la detección como probabilidad de acierto PSA. Prototipo pendiente de pruebas en teléfonos y con cartas reales.

## Validación futura
Recopilar con consentimiento pares de imágenes previas y resultados reales de PSA. Separar entrenamiento y evaluación por carta física; medir error y cobertura de intervalos en conjunto independiente. No ofrecer garantía comercial hasta validar cobertura, costes y condiciones legales.

Las imágenes se procesan en el dispositivo; el historial local guarda mediciones y observaciones, no fotografías. La exportación contiene datos ingresados por el usuario. No subir datos personales ni fotografías de clientes a este repositorio público.

## Corrección 0.3.1
- Detección de contorno con seis umbrales de contraste y consenso geométrico entre candidatos.
- Pruebas sintéticas: borde plateado sobre fondo oscuro, distractores de contraste bajo y rechazo de imagen vacía.
- Las cartas full art pueden no tener marco interior medible. Se mantiene el ajuste manual y OCR tras rectificar el contorno. No interpretar ausencia de medición como daño o calificación.
- Pendiente de prueba con archivo fotográfico original y navegador móvil.

## Corrección 0.3.2
- Detector adicional de componentes conectados con máscaras de luminancia y color dorado, consenso geométrico y comprobación de proximidad a los bordes de imagen.
- Prueba local Node.js del nuevo detector con dos imágenes aportadas por el usuario (no publicadas): Maushold, contorno detectado; Mega Rayquaza ex, imagen demasiado ajustada al borde derecho, rechazo preventivo.
- Las capturas de catálogo no permiten evaluar daños reales. Las fundas y reflejos pueden causar detecciones incorrectas. El detector sigue siendo heurístico y necesita confirmación humana. Integración en navegador pendiente de comprobación.

## Corrección 0.3.3
- Seis fotos privadas de regresión (no incluidas): el detector 0.3.2 rechazó cinco y agrupó dos cartas horizontales como una sola. Pruebas Node.js con píxeles redimensionados a 480 px; no equivalen a una prueba integral de navegador.
- Detectar componentes oscuros y horizontales; rechazar múltiples candidatos separados y no confundir componentes del fondo que llegan al límite con cartas recortadas.
- Detector local de gradiente opcional: tras cargar una carta sin funda ni cápsula, marcar la casilla correspondiente y pulsar Detectar automáticamente. Encontró un contorno aproximado en Raikou ex 033/103. El borde inferior necesita revisión. No usar con protectores; puede confundir el plástico con la carta.
- Las otras cuatro fotos con protectores no arrojaron un contorno fiable en la prueba normal. La foto de dos cartas se rechazó explícitamente. No se validaron los márgenes interiores ni la predicción PSA.

## Versión 0.4.0 — IA en la aplicación principal
- Cargar una foto inicia automáticamente Cornelius 2.12 (ONNX Runtime Web WASM, ejecución local). No requiere descargar o seleccionar un archivo manualmente.
- Modelo externo fijado a la revisión 42e9b8dca7ecb09edd13039332ef82620973d238 de https://huggingface.co/HanClinto/cornelius, SHA-256 650da3cc3e9ac778c6951de631f824ec1e63bdabf3aaa39a35d7435af625612e. Verificación antes de ejecutar, caché si el navegador la permite y dos URLs de descarga del mismo modelo.
- Si falla la carga o la geometría neuronal, se usa el detector anterior cuando está disponible. La detección de múltiples cartas sigue siendo heurística, y la IA solo propone una carta. Revisar las esquinas en la imagen original, pulsar Revisar márgenes y confirmar la medición; ajuste manual disponible. No mide daños ni predice PSA.
- Los registros guardan el motor de detección y mantienen el almacenamiento histórico v1. Las fotos no se publican ni se envían al proveedor de modelos.
- Cornelius, HanClinto, AGPL-3.0; ONNX Runtime, MIT. Código de integración en este repositorio público; pesos externos no redistribuidos aquí. Revisar las obligaciones de licencia y disponibilidad de código fuente correspondiente antes de comercializar o distribuir una versión integrada. No se ha concedido una licencia comercial alternativa.
- Comprobados sintaxis JS y validaciones unitarias de coordenadas, orden, recorte y sharpness. Descarga de pesos desde el entorno de desarrollo bloqueada por DNS; inferencia real y despliegue en móvil aún no verificados. El navegador necesita Internet en la primera carga. El laboratorio anterior queda como herramienta opcional, no requisito.

## Versión 0.5.0 — visión y comparación de referencia

La aplicación principal incorpora implementaciones propias en JavaScript, inspiradas en los métodos descritos por [Viridian](https://github.com/dylan7077/viridian) (MIT, Dylan Roberts) y [GemCheck](https://github.com/kevinmastascusa/GemCheck) (MIT anunciado en README, archivo LICENSE no verificado). No se ha copiado código Python de estos proyectos. Cornelius, de [CollectorVision](https://github.com/HanClinto/CollectorVision), se mantiene como dependencia neuronal externa de licencia AGPL-3.0. Revisar licencias y derechos de datos antes de comercializar.

- Comparación de la carta rectificada con la imagen exacta seleccionada en TCGdex: correlación de gradientes, búsqueda acotada de traslación y escalas por eje, rechazo por coincidencia baja o ambigua, transferencia de los márgenes detectados en la referencia. Solo anverso. No estima centrado si no hay marco detectable en la referencia; puede fallar por arte, reflejos o CORS. La ficha debe coincidir y las líneas requieren revisión humana. No es el motor ORB de Viridian.
- Calidad de imagen: varianza del Laplaciano, brillo, contraste y fracción de píxeles muy claros/oscuros. Umbrales experimentales, no mediciones calibradas de reflejo o enfoque físico.
- Inspección de ambas caras mediante nueve recortes de la imagen rectificada: cuatro esquinas, cuatro bordes y centro. No recupera detalle perdido por resolución o desenfoque.
- Reverso: fracción de píxeles claros neutros en cuatro bandas periféricas como señal visual para revisar posible blanqueamiento. Puede incluir reflejos, arte impreso o fondo, no confirma desgaste.
- Guarda métricas de inspección y método de referencia en el mismo historial local, sin fotos. No sustituye la revisión de daños, no predice notas, no autentica ni calcula valor de mercado.
- Pruebas unitarias: coincidencia de gradientes con traslación sintética de 2 y 4 px y campo uniforme (enfoque cero), sintaxis de los scripts e integración textual del HTML. No se ha verificado inferencia ONNX real, acceso a imágenes TCGdex desde navegador ni validación contra fotos reales. Las métricas y los umbrales son experimentales.

Los módulos Python completos de Viridian/GemCheck, OCR de cápsulas, embeddings globales de CollectorVision y modelos de gradeo no se importaron: requieren dependencias/recursos, permisos o validación que aún no están disponibles. La página sigue siendo estática y el detector clásico y la corrección manual permanecen disponibles.


## Versión 0.6.0 — admisión fotográfica y datos de validación

La aplicación principal exige confirmar el tipo de fotografía antes de habilitar la medición. El filtro inicial (photo-gate.js) busca componentes de tamaño y proporción de carta en tres máscaras de luminancia, y una franja roja compatible con etiqueta de cápsula. Es una heurística, no un clasificador neuronal. Puede equivocarse; la sugerencia es editable y todos los tipos requieren confirmación. Si el detector clásico detecta varias cartas, vuelve a bloquear la medición. No identifica automáticamente fundas, manos, capturas o cápsulas sin etiqueta visible.

| Tipo confirmado | Ruta |
|---|---|
| Una carta sin funda | Centrado; inspección ampliada. Evaluación manual global solo tras confirmar ambos lados sin funda. |
| Una carta con funda | Centrado limitado, sin evaluación de condición. |
| Varias cartas | Bloqueada; cargar una carta por imagen. |
| Carta encapsulada | Registro separado de etiqueta, certificadora, nota y certificado transcritos; sin validación de autenticidad. |
| Captura o referencia | Identificación manual por catálogo; sin pregradeo físico. |
| Inválida o sin clasificar | Bloqueada. |

### Regresión de siete imágenes privadas
Prueba local Node.js de las funciones de filtro, con RGBA reducido a un máximo de 360 px mediante Pillow. No es prueba integral de navegador ni de Cornelius. Las imágenes no están en el repositorio.
- Raikou ex 136/103 con funda: sin sugerencia fiable.
- Alcremie + Articuno: múltiples cartas (2 de 3 máscaras).
- Umbreon VMAX japonés con protector: sin sugerencia fiable.
- Charizard encapsulado: posible cápsula (franja roja).
- Pikachu encapsulado, etiqueta recortada: sin sugerencia fiable.
- Raikou ex 033/103 sin funda: sin sugerencia fiable.
- Maushold, captura de referencia: sin sugerencia fiable.

Las cinco imágenes indeterminadas requieren selección manual. Esta prueba no demuestra generalización. Pruebas de política: todos los tipos bloqueados no permiten medir, carta con funda permite centrado pero no condición, carta sin funda permite ambos según reglas de interfaz. Sintaxis de JS comprobada.

### Datos y siguientes fases
Se conserva la clave original del historial. Registro de cápsulas separado, sin fotos. Exportación JSON con etiquetas de las fotos actualmente cargadas, propuestas de esquinas normalizadas y su procedencia, mediciones, historial y cápsulas. No incluye imágenes, no certifica notas ni convierte esquinas automáticas en verdad de referencia. Guardar fotos originales de manera privada por separado.
1. Ampliar el clasificador de escena con datos etiquetados independientes y pruebas negativas.
2. Validar contornos neuronales y centrado; añadir recorte explícito de cartas múltiples y mejora de orientación.
3. OCR local de etiquetas de cápsulas y confirmación de campos; consulta externa de certificado por el usuario.
4. Dataset persistente con consentimiento, fotos antes del gradeo, etiquetas humanas y resultados oficiales verificados.
5. Entrenar/calibrar predicción PSA con separación por carta, sin garantía hasta validación suficiente.

No se ha comprobado la integración completa en navegador ni la inferencia neuronal. El filtro no autentica ni predice PSA.
