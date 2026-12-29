# Aviso de privacidad

29 de diciembre de 2026 · dottape.dev

Puedes leer las propuestas y probar el formato sin cuenta. **Cualquier persona puede leer y copiar un comentario publicado.**

## Quién trata tus datos

Walter Franchetti, en Italia, es el responsable del tratamiento de DotTape. Para una solicitud privada sobre tus datos o una decisión de moderación, usa el enlace de correo en la [página de contacto de Walter Franchetti](https://wa.lter.it/). Indica «Privacidad DotTape» en el asunto.

Este aviso cubre el sitio y la [comunidad de DotTape](/community/). Los responsables de otros reproductores y nodos deciden cómo tratan los datos de sus servicios.

## Cuando visitas el sitio

- **[DotTape Studio](https://studio.dottape.dev/es/).** Por defecto, la edición y la exportación se realizan en tu navegador. Puedes crear una cinta sin cuenta y sin subir archivos. El archivo descargado incluye el audio, los títulos de las canciones y el nombre indicado para la publicación.
- **Conexión y seguridad.** Cloudflare entrega las páginas y puede tratar tu dirección IP, la hora, la ruta solicitada, datos del navegador y señales de seguridad. Puede usar cookies técnicas para comprobar la conexión. Tenemos un interés legítimo en mantener el sitio disponible y prevenir abusos.
- **Preferencias.** Cuando eliges un idioma, el navegador lo guarda en tu dispositivo y lo comunica a DotTape mediante una cookie propia durante un máximo de 180 días. Sin esta cookie, la página de inicio usa las preferencias de idioma del navegador. En modo personal, el [Playground](/playground/) guarda en el dispositivo la cara, la posición y el sentido de reproducción asociados a la huella de la edición. En modo invitado la posición permanece en memoria. Puedes eliminar las preferencias borrando los datos del sitio en el navegador.
- **Archivos y reproductor.** La comprobación se realiza en tu dispositivo. Al cargar el reproductor integrado Unstream, el navegador contacta con unstream.app y comunica datos de conexión. Solo si eliges abrir tu archivo en ese reproductor, el navegador le pasa una copia completa, incluidos los metadatos internos, sin el nombre del archivo ni su fecha de modificación. El archivo queda fuera de las conversaciones.
- **Borradores.** Puedes copiar el texto al portapapeles de tu dispositivo. Si lo pegas en otro servicio, también se aplican sus reglas.

## Proyectos privados en Studio · Piloto

Iniciar sesión con una cuenta .tape es opcional. Studio recibe un identificador exclusivo de Studio y una referencia a tu autorización. Iniciar sesión no transfiere tu trabajo.

Puedes guardar perfiles privados de creador y proyectos en Cloudflare D1. Un proyecto puede incluir títulos, duraciones, el orden de los temas en cada cara, créditos, textos del libreto y, si los añades, identificadores de canciones de Suno. Studio guarda el audio y las imágenes originales en un espacio privado de Cloudflare R2 solo si decides subirlos. Puedes eliminar tus perfiles, proyectos y archivos guardados.

Con una autorización independiente, un asistente conectado a Studio mediante el Model Context Protocol (MCP) puede listar los proyectos, leer su contenido y crear otros nuevos. Recibe los datos del proyecto que autorices a compartir. No puede acceder a los archivos originales, modificar o eliminar proyectos existentes ni publicar cintas. Antes de compartir un proyecto, consulta la política de privacidad del proveedor de tu asistente. Puedes autorizar el acceso durante un máximo de siete días y desconectar al asistente antes de que venza el permiso.

Si conectas Suno y DotTape al mismo asistente, autorizas cada servicio por separado. El asistente puede usar los títulos y las duraciones de las canciones elegidas y, si quieres, sus identificadores de Suno para preparar un proyecto en Studio. Revisa lo que compartes con cada servicio. Studio no tiene acceso a tu cuenta de Suno. Tú eliges los archivos de audio de tu dispositivo. Puedes desconectar cada servicio en la configuración del asistente.

Al eliminar tu cuenta .tape, también se inicia la eliminación de tus datos privados de Studio. Los archivos subidos sin un proyecto asociado se eliminan a partir de las 24 horas.

## Medición opcional de los anuncios de Meta

**La medición está desactivada por defecto.** En la página de la campaña puedes aceptarla o rechazarla. En ambos casos puedes usar todas las funciones de la página. La cookie `dottape.meta` recuerda tu elección durante 180 días solo en dottape.dev. Puedes cambiarla en cualquier momento en las [preferencias de publicidad al pie de la página de la campaña](/ph/#ad-settings). Si retiras tu consentimiento, cesarán los envíos futuros.

Con tu consentimiento, DotTape comunica a Meta Platforms Ireland las visitas a esa página y los clics en sus enlaces a Studio y Product Hunt para medir la eficacia de los anuncios. Tu navegador solicita la imagen del píxel de Meta sin cargar ningún script de Meta. Nuestro servidor envía el mismo evento mediante la API de conversiones. Un identificador aleatorio permite a Meta relacionar los dos envíos de cada evento.

Meta recibe el tipo y la hora del evento, la ruta de la página de la campaña, el identificador del evento, la dirección IP y el agente de usuario del navegador. Excluimos los parámetros de consulta de la URL, el audio y los datos del formulario para reservar el nombre de usuario. Según la configuración del navegador, Meta también puede recibir y usar sus propias cookies. Consulta la [política de privacidad de Meta](https://www.facebook.com/privacy/policy/).

## Mediciones del ecosistema

El [observatorio](/open-analytics/) consulta informes públicos de nodos y proveedores y, cuando tiene autorización, estadísticas agregadas de GitHub y Cloudflare. Los proveedores procesan las solicitudes según sus propias políticas de privacidad. Para estas mediciones DotTape no añade cookies de seguimiento, identificadores de visitantes ni huellas digitales del navegador. Tampoco reconstruye sesiones ni vincula visitas entre sitios.

Separamos el país, la sección de la ruta y el dominio de referencia en GitHub. Excluimos los parámetros de consulta y los identificadores dinámicos. Si alguna categoría tiene menos de 10 observaciones, omitimos todo el desglose de ese intervalo. En la clasificación de páginas, cada ruta pública autorizada debe alcanzar 10 solicitudes GET HTML correctas por cuarto de hora. Cloudflare proporciona el número diario de direcciones IP distintas, incluido el tráfico automatizado. El informe no contiene las direcciones.

Cuando el servicio está habilitado, leemos agregados diarios de Cloudflare Web Analytics solo para las páginas públicas autorizadas. Separamos el tipo de dispositivo, la familia del navegador, la del sistema operativo y el país. Excluimos las páginas de cuentas y autenticación. El servicio de identidad puede publicar cifras redondeadas tras comprobar los umbrales. No envía datos de cuentas individuales al observatorio. Al recibir una señal Global Privacy Control o Do Not Track, omitimos el recuento de procedencias y los informes opcionales de escucha y campaña. Las operaciones de red y el tratamiento de los proveedores siguen siendo independientes.

Cuando se abre correctamente una página en dottape.dev, leemos la cabecera `Referer` del navegador, que puede faltar o ser inexacta. Solo contamos dominios externos autorizados, sin guardar la URL ni asociar el dominio a un país, una página o un oyente. Normalmente eliminamos los contadores temporales en 48 horas. Al finalizar cada día UTC solo publicamos los dominios con al menos 10 solicitudes válidas, sin total de procedencias. Estas medidas limitan las deducciones sin garantizar el anonimato. Para la música se aplican las reglas específicas que figuran a continuación.

## Envíos opcionales de escucha y herramientas

En la web, las opciones están desactivadas por defecto y solo se aplican a la página abierta. En las Opciones de Unstream Web puedes elegir por separado si compartes los hitos de escucha y la exploración de contenidos editoriales, las importaciones correctas o los diagnósticos como los errores de reproducción. En Studio y Playground puedes compartir los resultados de las exportaciones o validaciones y las solicitudes de descarga de ejemplos. Todas las funciones siguen disponibles sin enviar datos. Los reproductores integrados omiten estos eventos. Global Privacy Control y Do Not Track prevalecen sobre el consentimiento.

Cada aplicación web envía los eventos autorizados sin cookies a `https://api.dottape.dev/api/analytics/events/v1`. El mensaje indica el tipo de evento, producto, plataforma, canal de distribución, versión del esquema y, para las escuchas, versión del método de recuento. El total agrupa cintas públicas y privadas. El mensaje excluye el carácter privado de la cinta, el nombre del archivo, su huella, el audio, los textos y los identificadores de cuenta, dispositivo o sesión. El reproductor guarda en memoria los intervalos escuchados. Se descartan los eventos sin conexión y los envíos fallidos sin volver a intentarlo.

El registro de envíos muestra tipos de evento, destino y resultados. La aceptación del servidor no garantiza la publicación. El registro permanece en la memoria del dispositivo. Puedes borrarlo cuando quieras o retirar el consentimiento para detener futuros envíos y borrar las entradas correspondientes. Al salir de la página se vacía el registro. Los datos ya enviados no se retiran.

**Unstream para iOS mediante TestFlight.** A partir de la compilación 17, los participantes internos y externos pueden activar los envíos de escucha en el último paso de la configuración inicial o más adelante en Ajustes → Estadísticas opcionales. La opción está desactivada por defecto. Solo este dispositivo recuerda tu permiso entre sesiones, para este canal de distribución y esta versión del método de medición. La elección no se sincroniza con tu cuenta.

Con tu permiso, la aplicación envía los nuevos hitos de escucha y las acciones editoriales, incluida la consulta de ilustraciones, a `https://api.dottape.dev/api/analytics/events/v1` por el canal `testflight`. Se excluyen la actividad anterior, las importaciones y los diagnósticos. Puedes consultar y borrar el registro local de envíos o retirar el permiso en cualquier momento.

Cloudflare trata datos de conexión, incluida la dirección IP, y registra la hora de recepción. Analytics Engine conserva los eventos durante tres meses. Los horarios y las combinaciones poco frecuentes pueden permitir la identificación indirecta. La base de estadísticas públicas solo conserva agregados que alcanzan el umbral. Consulta [Open Analytics](/open-analytics/) para conocer las reglas de publicación y conservación.

## Recuento independiente de temas de demos públicas y descargas

**El recuento de escuchas está desactivado por defecto.** En unstream.app eliges si quieres contar tus escuchas al insertar la primera cinta pública reconocida. Este navegador guarda tu respuesta en el dispositivo, incluso si rechazas el recuento. Si aceptas, el recuento es automático para las cintas públicas verificadas, incluidas las copias locales. Puedes desactivarlo en Opciones en cualquier momento para detener futuros envíos. Al borrar los datos del sitio se restablece la elección. Si el almacenamiento está bloqueado, solo se aplica a la página abierta.

Los reproductores integrados ofrecen una elección independiente en Opciones para cada cinta que se carga. No usan la preferencia guardada. Puedes escuchar en ambos casos.

Solo se admiten las demos públicas aprobadas. Cuando abres un archivo local o lo pasas a Unstream, el reproductor compara en tu dispositivo el SHA-256 del archivo completo con la lista aprobada y el catálogo público. Nunca envía el archivo, su nombre ni una huella desconocida para las estadísticas. Se excluyen las copias privadas y las vistas previas de Studio y del Playground.

Con tu consentimiento y una coincidencia exacta con la demo pública, Unstream envía a dottape.dev solo la huella del archivo, la cara y la posición del tema, una vez por escucha válida. El recuento no utiliza cookies ni identificadores de oyentes. Cloudflare recibe datos de conexión para la entrega y la seguridad. DotTape actualiza de inmediato los totales en UTC sin guardar informes individuales ni historiales de escucha.

Los dos [nodos públicos](/rfc/0002/) cuentan por separado las respuestas que sirven un archivo público completo, por edición, al margen de los ajustes del reproductor. Se excluyen las solicitudes HEAD, los intervalos de bytes y las comprobaciones técnicas. La entrega no demuestra que alguien guardara el archivo o lo escuchara. Una descarga repetida puede volver a contar.

[Open Analytics Live](https://stats.dottape.dev/es/) publica totales agregados exactos desde la primera escucha válida y la primera descarga pública completa. No publicamos identificadores de oyentes ni la hora exacta de cada evento. Cuando hay poca actividad, alguien que sepa cuándo escuchabas música podría deducir qué tema elegiste al observar cómo cambian las cifras. Los totales no miden oyentes únicos.

[Escuchas por reproductor](https://stats.dottape.dev/es/#players) muestra las escuchas válidas del periodo elegido, incluidas las de copias locales reconocidas. Hoy solo participa Unstream Web. La futura aplicación de escritorio de Unstream y cada reproductor de terceros necesitarán una autorización independiente. Los totales por reproductor se mantienen separados de los totales por nodo y edición. El reproductor no envía campos adicionales ni identificadores del dispositivo. El origen declarado no autentica a la aplicación ni a quien escucha.

[Descargas por nodo](https://stats.dottape.dev/es/#nodes) muestra cuántas descargas públicas completas ha servido cada nodo autorizado y su porcentaje del total del periodo elegido. No atribuimos las escuchas a los nodos de distribución, incluso cuando un archivo local coincide con una edición pública. Si hay poca actividad, alguien que sepa cuándo descargaste un archivo podría deducir qué nodo lo proporcionó.

Conservamos los recuentos horarios durante 32 días, los diarios durante 13 meses y los semanales durante un máximo de 52 semanas completas además de la actual. Conservamos los totales mensuales mientras la edición esté autorizada para el recuento a fin de mostrar el total histórico.

## Si decides participar

Puedes leer todas las RFC sin iniciar sesión. Alojamos [Openheard](https://community.dottape.dev/) para las aportaciones públicas. El debate integrado se conecta a community.dottape.dev y puede usar tu sesión.

**Cuenta.** Para prestar el servicio solicitado tratamos tu seudónimo, identificador, método de acceso, sesión y datos de verificación. El acceso por correo requiere una dirección para enviar el código mediante Cloudflare. GitHub puede facilitar nombre de usuario, imagen, correo, identificador y credenciales de autorización. Ciframos los tokens OAuth almacenados. Vincular tu cuenta de GitHub es opcional. Tu dirección de correo es privada.

Si eliges Apple o Google, el servicio recibe la solicitud de acceso y comparte con DotTape un identificador estable y una dirección de correo. Apple puede proporcionar una dirección de retransmisión privada que reenvía los mensajes a tu buzón. Si ya tienes una cuenta, inicia sesión y vincula el servicio desde tu perfil. La coincidencia de las direcciones de correo por sí sola no vincula las cuentas.

**Reserva de nombre de usuario.** Si reservas un nombre, guardamos el nombre, el identificador de tu cuenta y la fecha y hora de la reserva. Puedes indicar varios roles, un correo de contacto y un enlace a tu sitio o perfil para que el equipo de DotTape sepa quién participa y cómo contactar contigo sobre tu contribución. Estos datos opcionales son privados. Puedes modificarlos o eliminarlos en la página de reserva. Conservamos el nombre mientras la cuenta esté activa. La reserva no te suscribe a ningún boletín.

[Sitios, música y redes sociales](https://account.dottape.dev/links). Estos enlaces se guardan por separado de tus datos de contacto. Guardamos los enlaces y su visibilidad hasta que los elimines o se borre el perfil. Cualquiera puede ver tu nombre de usuario y las direcciones que decidas mostrar. Los propietarios pueden mostrar enlaces en el perfil publicado de su organización. Desmarca la casilla y guarda para ocultar un enlace. Al seguir un enlace se abre el servicio externo.

**Aplicaciones conectadas.** Cuando autorizas una aplicación registrada en el portal para desarrolladores, registramos la aplicación, los permisos que concedes y las posibles revocaciones. La aplicación recibe un identificador específico de esa aplicación y ese entorno. Solo recibe tu alias si lo autorizas. El entorno de pruebas usa un alias ficticio. Estos permisos no revelan tu correo electrónico ni el identificador de tu cuenta .tape. Puedes revisar o revocar el acceso en [Aplicaciones conectadas](https://developers.dottape.dev/es/apps/). La revocación impide nuevas lecturas sin borrar los datos que la aplicación ya recibió.

**Perfil de la comunidad.** Para publicar, usa el código de DotTape que recibes por correo. Openheard usa tu identificador, nombre y correo para gestionar el perfil. El foro y las solicitudes de nodos tienen sesiones y permisos independientes.

**Aportaciones públicas.** Cualquiera puede ver tu nombre visible, tus publicaciones, tus comentarios, las fechas de publicación y los archivos que adjuntes a tus aportaciones públicas. Inicia sesión para votar. Registramos tu elección y mostramos por separado los votos a favor y en contra. Openheard puede mostrar tu nombre y avatar entre los votos recientes a favor. El foro público no enumera a quienes votaron en contra. Openheard no copia las aportaciones en GitHub. Evita publicar contratos, datos personales y música inédita.

Para la comunidad, [Open Analytics](/open-analytics/) publica recuentos agregados de tableros, estados, publicaciones sobre las RFC, comentarios públicos, votos a favor y en contra y actualizaciones publicadas. Estas estadísticas excluyen los datos privados.

Openheard cuenta a diario los miembros de la comunidad. Cada inscripción cuenta una sola vez, incluidos los administradores. A partir de diez inscripciones mostramos un mínimo redondeado hacia abajo a la decena. Solo indicamos cuántas publicaciones públicas tienen al menos un comentario público y cuántas no tienen ninguno cuando ambos grupos alcanzan diez.

## Gestionar un nodo

Para evaluar las solicitudes usamos el identificador de cuenta, el correo verificado como contacto privado, el nombre del operador, el origen HTTPS, las tarifas, la huella de la prueba, los resultados, las decisiones y las fechas. Solo el solicitante y los revisores autorizados ven el expediente. La prueba es pública en tu servidor durante la comprobación y caduca a los 15 minutos. La revisión caduca a los siete días. El registro suele eliminar los expedientes cerrados en el primer ciclo de limpieza tras 30 días desde el cierre. La cuenta sigue activa.

## Conservación y destinatarios

[Cloudflare](https://www.cloudflare.com/privacypolicy/) proporciona alojamiento, bases de datos de la comunidad y envío de códigos. La cookie técnica de sesión de DotTape dura como máximo siete días. El código de correo vale diez minutos. Una vez caducado, no se puede reutilizar. Los datos técnicos de seguridad, incluidos la IP y el navegador, sirven para prevenir e investigar abusos.

Las bases de datos de la comunidad de DotTape y Openheard operan y almacenan los datos en la Unión Europea. Conservamos el perfil y las vinculaciones mientras la cuenta esté activa, los comentarios y votos mientras sean necesarios para documentar el debate y las pruebas de moderación para gestionar denuncias y disputas. Estudiamos las solicitudes de supresión respetando las obligaciones legales y la defensa de derechos. La caducidad de una credencial no borra de inmediato todos los registros.

Los proveedores pueden tratar datos fuera del Espacio Económico Europeo. Cuando sea necesario, las transferencias se basan en decisiones de adecuación o garantías apropiadas como cláusulas contractuales tipo. Puedes solicitar detalles y una copia de las garantías aplicables.

## Tus derechos

Puedes solicitar acceso, rectificación, supresión, limitación y, cuando corresponda, portabilidad. Puedes oponerte al tratamiento basado en el interés legítimo y retirar el consentimiento para el futuro cuando sea la base jurídica. Envía por privado solo lo necesario para identificar la cuenta o la aportación. Evita las incidencias públicas. Puedes reclamar ante la [autoridad italiana de protección de datos](https://www.garanteprivacy.it/) o tu autoridad de control local.
