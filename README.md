# PreGrade AI

Prototipo independiente de pregradeo de cartas coleccionables. Inicialmente Pokémon TCG.

## Ejecutar
Abrir `index.html` en un navegador moderno. Sin dependencias externas. Para publicar el sitio estático, activar GitHub Pages en Settings > Pages > Deploy from a branch > main > / (root).

## MVP 0.1
- Cargar imágenes del anverso y reverso.
- Marcar cuatro esquinas exteriores para rectificar perspectiva mediante homografía.
- Marcar cuatro límites interiores del marco para calcular centrado horizontal y vertical.
- Registrar manualmente daños de esquinas, bordes y superficie.
- Guardar registros localmente, registrar resultado PSA y exportar JSON.

## Límites
No autentica cartas ni predice una nota PSA todavía. No hay garantía ni afiliación con PSA. Las mediciones dependen de la captura y de los puntos marcados. No usar el centrado como nota global. Cartas sin marco claro requieren otro método. Prototipo pendiente de pruebas en teléfonos y con cartas reales.

## Validación futura
Recopilar con consentimiento pares de imágenes previas y resultados reales de PSA. Separar entrenamiento y evaluación por carta física; medir error y cobertura de intervalos en conjunto independiente. No ofrecer garantía comercial hasta validar cobertura, costes y condiciones legales.

Las imágenes se procesan en el dispositivo; el historial local guarda mediciones y observaciones, no fotografías. La exportación contiene datos ingresados por el usuario. No subir datos personales ni fotografías de clientes a este repositorio público.
