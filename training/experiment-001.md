# Experimento de segmentación 001

Objetivo: detectar los píxeles correspondientes a cartas, no predecir notas PSA.

## Fuentes candidatas para ampliar el dataset
- https://universe.roboflow.com/pokecard-wnymp/pokemon-cards-gxvvs (243 imágenes anunciadas, keypoints).
- https://universe.roboflow.com/tcg-detector/pokemon-card-detection-7aaz7-mxbhx (576 imágenes anunciadas, segmentación).
- https://universe.roboflow.com/pokemon-ydskp/pokemon-cards-7vfdf (50 imágenes anunciadas, contorno y marco).
- https://universe.roboflow.com/pokecarddetection/pokecardreal (840 imágenes anunciadas).

No se descargaron estos conjuntos en el entorno de entrenamiento (fallo de conexión). Verificar licencias, derechos de imágenes, etiquetas y duplicados antes de usar.

## Entrenamiento local ejecutado
- 8 fotos aportadas por el usuario; polígonos aproximados marcados manualmente.
- 6 fotos originales para entrenamiento y 2 fotos originales reservadas para prueba.
- 96 transformaciones (rotación, escala, traslación y brillo), 102 ejemplos totales de entrenamiento.
- Red convolucional de segmentación pequeña, 96x96, PyTorch CPU, Adam, 15 épocas.
- IoU de prueba: Raikou ex 0.6969004; Umbreon VMAX 0.4172539; media 0.5570772.
- IoU es intersección/unión de máscara estimada y máscara anotada, no precisión de gradeo.
- No se publican fotos privadas ni pesos derivados de ellas. El modelo no está desplegado en la aplicación: la muestra y la calidad son insuficientes.

## Siguiente experimento
Descargar al menos 40 fotografías originales autorizadas con polígonos, separar por carta/escena antes de aumentar datos, incorporar fotos sin carta y casos de funda/cápsula, medir IoU y error de esquinas en un conjunto independiente. Entrenar una segmentación a mayor resolución. Mantener corrección manual. El modelo PSA requerirá pares de fotos antes del gradeo y calificaciones verificadas.
