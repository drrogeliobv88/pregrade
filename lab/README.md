# PreGrade AI — laboratorio 0.4

Página experimental independiente: /pregrade/lab/. La aplicación principal permanece en 0.3.5.

## Candidatos y licencias
- Cornelius 2.12 (HanClinto, AGPL-3.0): https://huggingface.co/HanClinto/cornelius
- CollectorVision (AGPL-3.0; licencia comercial alternativa): https://github.com/HanClinto/CollectorVision
- Viridian (MIT, Dylan Roberts): https://github.com/dylan7077/viridian ; comparar por separado su centrado basado en imagen de referencia, sin asumir precisión profesional.
- TCG Card Detector (AGPL-3.0): https://huggingface.co/duclvQ/tcg-card-detector

No se redistribuyen pesos ni código de los modelos externos. El laboratorio carga un archivo ONNX proporcionado por el usuario o descargado explícitamente desde su fuente. Antes de incorporar un modelo a producción, revisar condiciones de licencia y datos. No se publica ninguna foto privada.

## Prueba
1. Abrir lab/index.html desde GitHub Pages. Descargar Cornelius 2.12 o cargar el ONNX manualmente. Se registra SHA-256 del archivo; el nombre local no certifica la versión.
2. Seleccionar las fotografías. Clasificar cada una como una carta completa, varias, sin carta, o recortada/oculta. Marcar sin funda solo si corresponde.
3. Para cada foto de una carta completa, marcar cuatro esquinas reales, no el protector, en sentido horario desde arriba a la izquierda.
4. Ejecutar ambos detectores, revisar las líneas y exportar JSON.
5. Comparar IoU media incluyendo rechazos como cero, error de esquinas normalizado y falsas aceptaciones en imágenes no aptas. No usar sharpness como probabilidad calibrada. Anotar también casos de cápsulas y fundas.

El motor neuronal usa ONNX Runtime Web 1.22.0 WASM y el contrato documentado por Cornelius (384x384 RGB NCHW, normalización ImageNet, corners y sharpness). Las fotos se procesan en el navegador, no se envían al catálogo. El entorno de ejecución actual no pudo descargar los pesos por error DNS; no existen resultados empíricos del modelo externo aún. Pruebas JS de sintaxis, IoU, error de esquinas y rechazo por sharpness superadas. Falta probar carga, inferencia real y UI móvil. El modelo no está incorporado al pregradeo comercial ni predice PSA.

## Próximos pasos
Probar fotografías independientes y comparar con referencia humana; incluir casos negativos, múltiples cartas, fundas y cápsulas. Después evaluar centrado contra una imagen de referencia como propone Viridian. No activar una garantía hasta tener validación de grado PSA.
