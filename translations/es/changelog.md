# Novedades de DotTape

Consulta el [registro de novedades de la comunidad](https://community.dottape.dev/changelog) en inglés para ver otras actualizaciones y la [hoja de ruta](/roadmap/) para conocer los próximos pasos.

## Portal para desarrolladores · 21 de diciembre de 2026

En el [portal para desarrolladores](https://developers.dottape.dev/es/) puedes consultar las [guías de los kits](https://developers.dottape.dev/es/guides/) y usar el [playground de la API](https://developers.dottape.dev/es/playground/) generado a partir de OpenAPI sin iniciar sesión. [Registra una aplicación](https://developers.dottape.dev/es/apps/) con tu cuenta .tape para empezar las pruebas de inmediato. Solo tú y las personas que añadas como probadores podéis usar el entorno de pruebas de la aplicación. El paso a producción requiere aprobación manual.

Cuando una aplicación solicita acceso de solo lectura, puedes compartir únicamente un identificador específico de esa aplicación y ese entorno, añadir tu alias si te lo pide o denegar el acceso. Puedes revocar el acceso en cualquier momento en Aplicaciones conectadas.

Ambos entornos usan `https://auth.dottape.dev/oauth/authorize` para la autorización y `https://api.dottape.dev/v1/me` para leer el perfil. El identificador del cliente determina el entorno al iniciar sesión. La API verifica el token en cada solicitud del perfil.

## Open Analytics · 20 de diciembre de 2026

Con tu permiso, Studio comunica las exportaciones correctas y Playground los resultados de las verificaciones. Puedes consultar y borrar el [registro local de envíos](/privacy/).

[Open Analytics](/open-analytics/) cuenta una cinta como completada cuando cada cara reproducible termina de forma natural tras reproducirse al menos el 90 % de su contenido. Unstream Web cuenta juntas las cintas públicas y privadas sin identificarlas.
