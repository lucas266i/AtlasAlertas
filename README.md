# AtlasAlertas

Observatorio informativo independiente en español: mapa mundial, fichas públicas de personas buscadas y cobertura temática internacional. No afiliado a organismos policiales ni judiciales.

## Ejecutar
Node.js 20 o posterior. No requiere instalar paquetes, API keys, ni base de datos.
```sh
npm test
npm run dev
```
Abrir http://localhost:4173.

## Vercel
Importar este repositorio en Vercel. El archivo `vercel.json` configura el sitio estático (`public`) y las funciones Node de `api/`. No se requiere un plan de pago para iniciar, sujeto a límites del plan de Vercel. GitHub aloja el código; Vercel sirve las consultas porque GitHub Pages no ejecuta funciones de servidor.

## Funcionamiento
- FBI: API oficial de personas buscadas, 3 páginas de 50 registros por lote; se filtran fichas activas elegibles. Cada apertura y actualización recorre automáticamente los lotes hasta la última página anunciada por el FBI (hasta 150 páginas, sujeto a disponibilidad). El mapa y directorio suman fichas sin duplicar identificadores, con estado de cobertura parcial si fallan lotes. No es un censo de todas las personas buscadas.
- DEA: consulta HTML del directorio oficial de todos los fugitivos en dea.gov. La consulta inicial muestra la primera página si el servidor permite el acceso, distingue importación parcial del total reportado por la fuente y proporciona el enlace para consultar todo el directorio. Las publicaciones y documentos se enlazan por separado y no se cuentan como fichas de captura; la estructura puede cambiar. Se muestran exclusivamente los campos presentes que pueden interpretarse de modo fiable.
- INTERPOL: enlace directo al buscador de notificaciones públicas y explicación de colores. El endpoint automatizado respondió 403 durante las pruebas; no se evita esta restricción. Las notificaciones privadas no se consultan.
- CIA, Europol, Naciones Unidas, Rewards for Justice: enlaces informativos oficiales, sin atribuir a esas instituciones una circular roja. Las sanciones, los avisos de desaparecidos y las solicitudes de información son distintos de las alertas de personas buscadas.
- Noticias: consulta por categoría de GDELT y fuentes RSS de Google News en ocho ediciones. Solo se muestran medio, fecha, tema y enlace a noticia; las noticias nunca se vinculan automáticamente con personas. El directorio incluye una muestra inicial real de 2.021 dominios distintos, obtenidos mediante consultas temáticas en varios idiomas, con fecha de recolección. Se amplía localmente en el navegador y no garantiza que todos los dominios estén accesibles o cubran todos los delitos.
- Actualización: al abrir, botón manual y cada diez minutos mientras la pestaña esté visible. El caché de Vercel puede retrasar la actualización hasta cinco minutos en fichas y diez en noticias. Los fallos de origen se muestran explícitamente. Durante la actualización se conserva la vista anterior hasta terminar el nuevo recorrido, y se reconstruye la lista con los datos que siguen publicados en la fuente. Las fichas no se archivan permanentemente en el navegador ni en el repositorio.
- La distribución geográfica utiliza solo nacionalidad publicada (cuando se reconoce el país) o país de la autoridad. No usa ubicación real, movimientos, direcciones o coordenadas de personas.
- Se evita asociar culpabilidad con una alerta. Los motivos son categorías generales derivadas de la ficha; el documento original contiene el contexto procesal. No se muestran detalles de ataques.
- Las fichas contienen datos publicados por los organismos, pueden cambiar y no constituyen un consejo para abordar o detener personas. Usa exclusivamente canales oficiales.

## Fuentes
- FBI Wanted API: https://www.fbi.gov/wanted/api
- DEA directorio completo: https://www.dea.gov/fugitives/all
- DEA publicaciones: https://www.dea.gov/resources/documents?f%5B0%5D=document_type%3A179
- INTERPOL notificaciones rojas y condiciones: https://www.interpol.int/es/Como-trabajamos/Notificaciones/Notificaciones-rojas/Ver-las-notificaciones-rojas
- GDELT DOC API: https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/
- Datos geográficos: Natural Earth (dominio público) mediante world-atlas 2 (https://github.com/topojson/world-atlas). El mapa es una representación simplificada y las fronteras no implican reconocimiento político.
