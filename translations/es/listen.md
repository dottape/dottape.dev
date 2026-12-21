# Escucha con Unstream

Unstream es la primera aplicación oficial para escuchar archivos `.tape`. En el casete *On the way home*, cuatro notas de la cara A reciben respuesta en la cara B. Tú decides cuándo darle la vuelta a la cinta.

[Abrir Unstream](https://unstream.app/?tape=demo)

## Escucha la respuesta

La demo se abre en pausa. Pulsa **Reproducir**. Cuando el contador de la cara A marque **00:20**, elige **Dar la vuelta** y vuelve a pulsar **Reproducir**. El cabezal sigue en el mismo sitio. En este C30, eso te sitúa en **14:40** de la cara B, justo a tiempo para oír la respuesta.

Mientras escuchas, prueba a avanzar o rebobinar la cinta. Oirás la grabación a 6×. Si lo haces desde la pausa, la cinta se mueve en silencio a 120×. Estas velocidades son propias de la versión Blueprint de Unstream.

## Escucha tu propia cinta

Elige **Abrir .tape** en Unstream o prueba un [casete de ejemplo](/examples/). El [entorno de pruebas](/playground/) es la herramienta de referencia de DotTape para verificar archivos. Su vista previa de audio funciona de forma independiente de Unstream.

Ambos reproductores abren archivos v0.1 y casetes experimentales v0.2 `portable-alpha1`. Para la v0.2, cada contribución debe permitir la escucha local y el navegador debe admitir el códec del casete (Opus o FLAC). En estos casetes, el avance rápido y el rebobinado son silenciosos.

Abre los archivos ilustrados v0.2 `portable-alpha2` en [Playground](/playground/). Comprueba la compatibilidad con otros reproductores antes de compartirlos.

La verificación se realiza en tu dispositivo. Solo cuando eliges escuchar la cinta en Unstream, el entorno de pruebas pasa una copia en memoria al reproductor integrado. Confirma la operación en el reproductor para que compruebe la cinta y pulsa **Reproducir**. No se sube ningún archivo al servidor. Si cancelas, el archivo y los resultados siguen en el entorno de pruebas. Para escuchar en otra pestaña, vuelve a seleccionar el archivo.

## TapeKit

[Unstream](https://unstream.app/) desarrolló estas bibliotecas para DotTape y se encarga de su mantenimiento. Puedes crear tu propio reproductor y escuchar archivos locales sin iniciar sesión.

Para crear un reproductor, consulta las [guías de los kits](https://developers.dottape.dev/es/guides/). Para ofrecer el inicio de sesión opcional con una cuenta, sigue la [guía de registro de aplicaciones](https://developers.dottape.dev/es/guides/register-an-app/) y prueba el [playground de la API](https://developers.dottape.dev/es/playground/).

- [TapeKit Swift](https://github.com/dottape/tapekit-swift) — Lee las dos caras y extrae el audio y las ilustraciones en iOS y macOS.
- [TapeKit Kotlin](https://github.com/dottape/tapekit-kotlin) — Accede a las muestras PCM y las imágenes del libreto en Android para un subconjunto de archivos v0.1.
- [TapeKit Qt](https://github.com/dottape/tapekit-qt) — Importa archivos locales en Windows y Linux con Qt 6.8, TapeKit JS y Node 24.
- [TapeKit JS](https://github.com/dottape/tapekit-js) — Valida archivos y lee el audio codificado y las imágenes con TypeScript y Node 24.

Para ofrecer el inicio de sesión opcional con una cuenta .tape, usa [Account Kit](https://github.com/dottape/account-kit) con OAuth y PKCE. Cada repositorio documenta sus funciones y se distribuye bajo la licencia Apache-2.0.

## Integrar el reproductor

La [especificación abierta](/spec/v0.2/) permite que cualquiera desarrolle reproductores, editores y validadores compatibles. El reproductor alojado en Unstream tiene sus propias reglas. En producción, solo `https://dottape.dev` y `https://unstream.app` pueden integrarlo o controlarlo.

El reproductor compacto no necesita JavaScript en la página que lo aloja. Reserva al menos 320 píxeles de ancho y ofrece un enlace directo por si se bloquea el marco.

```html
<iframe title="Unstream — On the way home"
  src="https://unstream.app/embed/v1/?tape=demo&amp;layout=compact&amp;skin=blueprint&amp;theme=auto&amp;lang=en"
  width="100%" height="360" loading="lazy"
  allow="fullscreen" referrerpolicy="no-referrer"></iframe>
```

Para usar los controles opcionales, cada vez que se cargue el marco envía `hello` mediante `postMessage` al origen exacto `https://unstream.app`. Espera la respuesta `ready` correspondiente. Comprueba el origen del remitente, la ventana `contentWindow` del marco, el espacio de nombres `unstream`, la versión numérica `1` y el identificador de la solicitud. Usa `setTheme` para cambiar entre `auto`, `light` y `dark` sin recargar el reproductor. Envía `loadFile` solo cuando lo pida expresamente quien escucha. La primera reproducción debe iniciarse desde el propio reproductor.

[Consulta la guía de Unstream Embed v1](https://unstream.app/developers/embed/)
