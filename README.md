# PreGrade AI

Prototipo independiente de pregradeo de cartas coleccionables. Inicialmente Pokémon TCG.

## Ejecutar
Abrir `index.html` en un navegador moderno. Sin dependencias externas. Para publicar el sitio estático, activar GitHub Pages en Settings > Pages > Deploy from a branch > main > / (root).

## MVP 0.2
- Cargar imágenes del anverso y reverso.
- Proponer automáticamente el contorno de cartas verticales sobre fondo mate y uniforme, con ajuste robusto de líneas y rectificación por homografía.
- Proponer márgenes mediante perfiles de contraste RGB en varias líneas de muestreo. Revisar el contorno y confirmar los márgenes antes de guardar.
- Corrección manual de los márgenes o de las cuatro esquinas cuando la detección falla.
- Registrar el método de medición y la versión del programa en los nuevos registros.
- Registrar manualmente daños de esquinas, bordes y superficie.
- Guardar registros localmente, registrar resultado PSA y exportar JSON.

## Límites
No autentica cartas ni predice una nota PSA todavía. No hay garantía ni afiliación con PSA. Las mediciones dependen de la captura y de los puntos marcados. No usar el centrado como nota global. Cartas sin marco claro requieren otro método. El algoritmo es heurístico, no IA entrenada; una detección aceptada puede ser incorrecta. Utilizar fondo contrastante, sin otros objetos, carta completa y vertical. No interpretar la detección como probabilidad de acierto PSA. Prototipo pendiente de pruebas en teléfonos y con cartas reales.

## Validación futura
Recopilar con consentimiento pares de imágenes previas y resultados reales de PSA. Separar entrenamiento y evaluación por carta física; medir error y cobertura de intervalos en conjunto independiente. No ofrecer garantía comercial hasta validar cobertura, costes y condiciones legales.

Las imágenes se procesan en el dispositivo; el historial local guarda mediciones y observaciones, no fotografías. La exportación contiene datos ingresados por el usuario. No subir datos personales ni fotografías de clientes a este repositorio público.
