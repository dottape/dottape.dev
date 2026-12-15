# Aviso de privacidad

15 de diciembre de 2026 · dottape.dev

Puedes leer las propuestas, probar el formato y preparar una respuesta sin cuenta. **Copiar un borrador no lo publica.** Cualquier persona puede leer y copiar un comentario publicado.

## Quién trata tus datos

Walter Franchetti, en Italia, es el responsable del tratamiento de DotTape. Para una solicitud privada sobre tus datos o una decisión de moderación, usa el enlace de correo en la [página de contacto de Walter Franchetti](https://wa.lter.it/). Indica «Privacidad DotTape» en el asunto.

Este aviso cubre el sitio y la [comunidad de DotTape](/community/). Los responsables de otros reproductores y nodos deciden cómo tratan los datos de sus servicios.

## Cuando visitas el sitio

- **[DotTape Studio](https://studio.dottape.dev/es/).** El navegador procesa el audio y los títulos en tu dispositivo. Studio no envía las grabaciones al servidor ni guarda borradores. El archivo descargado incluye el audio, los títulos de las canciones y el nombre indicado para la publicación.
- **Conexión y seguridad.** Cloudflare entrega las páginas y puede tratar tu dirección IP, la hora, la ruta solicitada, datos del navegador y señales de seguridad. Puede usar cookies técnicas para comprobar la conexión. Tenemos un interés legítimo en mantener el sitio disponible y prevenir abusos.
- **Preferencias.** Cuando eliges un idioma, el navegador lo guarda en tu dispositivo y lo comunica a DotTape mediante una cookie propia durante un máximo de 180 días. Sin esta cookie, la página de inicio usa las preferencias de idioma del navegador. En modo personal, el [Playground](/playground/) guarda en el dispositivo la cara, la posición y el sentido de reproducción asociados a la huella de la edición. En modo invitado la posición permanece en memoria. Puedes eliminar las preferencias borrando los datos del sitio en el navegador.
- **Archivos y reproductor.** La comprobación se realiza en tu dispositivo. Al cargar el reproductor integrado Unstream, el navegador contacta con unstream.app y comunica datos de conexión. Solo si eliges abrir tu archivo en ese reproductor, el navegador le pasa una copia completa, incluidos los metadatos internos, sin el nombre del archivo ni su fecha de modificación. El archivo queda fuera de las conversaciones.
- **Borradores.** Puedes copiar el texto al portapapeles de tu dispositivo. Si lo pegas en otro servicio, también se aplican sus reglas.

## Mediciones del ecosistema

El [observatorio](/open-analytics/) consulta informes públicos de nodos y proveedores y, cuando tiene autorización, estadísticas agregadas de GitHub y Cloudflare. Los proveedores procesan las solicitudes según sus propias políticas de privacidad. Para estas mediciones DotTape no añade cookies de seguimiento, identificadores de visitantes ni huellas digitales del navegador. Tampoco reconstruye sesiones ni vincula visitas entre sitios.

Separamos el país, la sección de la ruta y el dominio de referencia en GitHub. Excluimos los parámetros de consulta y los identificadores dinámicos. Si alguna categoría tiene menos de 10 observaciones, omitimos todo el desglose de ese intervalo. En la clasificación de páginas, cada ruta pública autorizada debe alcanzar 10 solicitudes GET HTML correctas por cuarto de hora. Cloudflare nos proporciona recuentos diarios agregados de visitantes sin las direcciones IP correspondientes.

Cuando se abre correctamente una página en dottape.dev, leemos la cabecera `Referer` del navegador, que puede faltar o ser inexacta. Solo contamos dominios externos autorizados, sin guardar la URL ni asociar el dominio a un país, una página o un oyente. Normalmente eliminamos los contadores temporales en 48 horas. Al finalizar cada día UTC solo publicamos los dominios con al menos 10 solicitudes válidas, sin total de procedencias. Estas medidas limitan las deducciones sin garantizar el anonimato. Para la música se aplican las reglas específicas que figuran a continuación.

## Recuento opcional de escuchas y descargas públicas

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

Lo siguiente se aplica cuando la función está disponible en una RFC. El formulario indica si el comentario se publicará también en GitHub.

**Cuenta.** Para prestar el servicio solicitado tratamos tu seudónimo, identificador, método de acceso, sesión y datos de verificación. El acceso por correo requiere una dirección para enviar el código mediante Cloudflare. GitHub puede facilitar nombre de usuario, imagen, correo, identificador y credenciales de autorización. Ciframos los tokens OAuth almacenados. Vincular tu cuenta de GitHub es opcional. Tu dirección de correo es privada.

**Conversaciones.** Para publicar tu aportación mostramos el seudónimo, el texto, la fecha y cualquier referencia a GitHub. Registramos el voto individual para que puedas cambiarlo y publicamos solo los totales. Las denuncias y las decisiones de moderación son privadas. Evita contratos, datos de otras personas y material inédito.

**Moderación.** Por nuestro interés legítimo en proteger la conversación enviamos a [OpenAI](https://developers.openai.com/api/docs/guides/your-data) el seudónimo y el texto, incluso de los comentarios importados. Los comentarios que superan el control pueden aparecer automáticamente. Una persona revisa los resultados dudosos, los errores y las denuncias. Puedes solicitar una revisión en el contacto indicado arriba.

**GitHub.** En los debates sincronizados aceptas también la publicación en [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Si accediste con GitHub, se utiliza tu perfil. Si accedes por correo, el bot del proyecto publica con tu seudónimo. Para mantener la continuidad del debate importamos autor, contenido, fecha, identificadores, enlaces y cambios de los debates públicos vinculados. Un comentario en GitHub puede aparecer allí antes de la revisión de DotTape. Eliminar copias externas puede requerir una solicitud aparte.

La gestión de la cuenta y la publicación en DotTape se basan en la ejecución del servicio solicitado. Para replicar tu aportación en GitHub pedimos tu consentimiento. Importamos respuestas públicas por nuestro interés legítimo en mantener la coherencia del debate. Puedes leer las RFC sin proporcionar datos de acceso.

## Gestionar un nodo

Para evaluar las solicitudes usamos el identificador de cuenta, el correo verificado como contacto privado, el nombre del operador, el origen HTTPS, las tarifas, la huella de la prueba, los resultados, las decisiones y las fechas. Solo el solicitante y los revisores autorizados ven el expediente. La prueba es pública en tu servidor durante la comprobación y caduca a los 15 minutos. La revisión caduca a los siete días. El registro suele eliminar los expedientes cerrados en el primer ciclo de limpieza tras 30 días desde el cierre. La cuenta sigue activa.

## Conservación y destinatarios

[Cloudflare](https://www.cloudflare.com/privacypolicy/) proporciona alojamiento, base de datos de la comunidad y envío de códigos. La cookie técnica de sesión dura como máximo siete días. El código de correo vale diez minutos. Una vez caducado, no se puede reutilizar. Los datos técnicos de seguridad, incluidos la IP y el navegador, sirven para prevenir e investigar abusos.

La base de datos de la comunidad opera y almacena los datos en la Unión Europea. Esta restricción se limita a esa base. Conservamos el perfil y las vinculaciones mientras la cuenta esté activa, los comentarios y votos mientras sean necesarios para documentar el debate y las pruebas de moderación para gestionar denuncias y disputas. Estudiamos las solicitudes de supresión respetando las obligaciones legales y la defensa de derechos. La caducidad de una credencial no borra de inmediato todos los registros.

Los proveedores pueden tratar datos fuera del Espacio Económico Europeo. Cuando sea necesario, las transferencias se basan en decisiones de adecuación o garantías apropiadas como cláusulas contractuales tipo. Puedes solicitar detalles y una copia de las garantías aplicables.

## Tus derechos

Puedes solicitar acceso, rectificación, supresión, limitación y, cuando corresponda, portabilidad. Puedes oponerte al tratamiento basado en el interés legítimo y retirar el consentimiento para el futuro cuando sea la base jurídica. Envía por privado solo lo necesario para identificar la cuenta o la aportación. Evita las incidencias públicas. Puedes reclamar ante la [autoridad italiana de protección de datos](https://www.garanteprivacy.it/) o tu autoridad de control local.
