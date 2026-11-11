# Uso de Blob e imágenes

Los documentos editables (catálogo, precios, promociones, local, historia y hero) usan la caché persistente de Next durante 24 horas. Guardar desde el administrador invalida la etiqueta del documento. Las lecturas simultáneas en una instancia comparten la misma operación; ante un error hay una pausa de un minuto antes de volver a consultar Blob. El administrador conserva la lectura estricta para no reemplazar datos reales con valores de respaldo.

Cada lectura fría usa un `head` y un `fetch` versionado. Se conserva el `head` para detectar la versión después de sobrescribir un JSON y evitar leer contenido viejo del CDN. Seis documentos consultados continuamente durante 30 días pasarían de 4.320 a 180 ciclos periódicos de lectura por caché: hasta un 95,8 % menos. Guardados, despliegues, regiones, fallos y expulsiones de caché agregan lecturas. No es una garantía de consumo mensual.

Las API públicas de catálogo y precios permiten caché CDN de 60 segundos y otros 60 de revalidación. El navegador comparte respuestas durante 60 segundos. Por estas capas, una visita puede tardar unos minutos en reflejar un cambio del administrador. Las consultas administrativas no usan esta caché pública. Los pedidos siguen recalculándose en el servidor.

Las nuevas fotos del catálogo, local, historia, banners y popup se convierten en el navegador a WebP, conservando transparencia y orientación, antes de enviar bytes a Vercel. El lado mayor queda en 1.600 píxeles como máximo (los logos pueden usar menos) y la salida no supera 450 KiB. Si hace falta, se baja calidad y resolución; si falla, no se envía el original. Las rutas de imágenes rechazan archivos de más de 1 MiB. Los videos y sus portadas mantienen su flujo específico.

Cada archivo nuevo tiene una URL distinta y un año de caché en Blob. Las variantes de Next Image duran al menos 30 días. Los carruseles dejan de avanzar fuera de pantalla o con la pestaña oculta, y montan sólo las fotos cercanas a la visible. No sobrescribir imágenes en la misma URL: usar el administrador para obtener una URL nueva.

Se comprimieron 36 JPG/JPEG incluidos en `public`, manteniendo rutas y formato: 27.587.994 a 9.831.830 bytes (64,4 % menos). Las imágenes subidas anteriormente a Blob no se migraron ni borraron: las vistas que usan Next Image optimizan su entrega, pero el original ocupa el mismo espacio. Para reducir ese espacio, reemplazar cada foto desde el administrador. La limpieza de fotos reemplazadas del catálogo requiere un inventario de referencias antes de borrar archivos; no se ejecuta automáticamente.

El contador de correos sigue usando lecturas y escrituras por envío; no se le aplica la caché de contenidos porque necesita consultar el consumo reciente. Tampoco se ha cambiado la codificación de los videos. Conviene revisar operaciones simples, avanzadas y transferencia en Vercel después de desplegar: comprimir bytes reduce almacenamiento y transferencia, pero cada subida sigue siendo una operación.

Validación local sin acceso a Blob: `node --test tests/storage-efficiency.test.cjs` y `npx tsc --noEmit`. La compilación de producción se verificó con las credenciales de Blob y Google desactivadas en el proceso de prueba.

Referencias: [uso y precios de Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing), [caché de Next 15](https://nextjs.org/docs/15/app/api-reference/functions/unstable_cache), [Next Image](https://nextjs.org/docs/15/app/api-reference/components/image).
