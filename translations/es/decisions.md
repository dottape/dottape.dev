# Registro de decisiones

**15 de diciembre de 2026.** La [v0.2](/spec/v0.2/) sustituye a la [v0.1](/spec/v0.1/) como borrador de trabajo. Tras la aprobación del núcleo para los prototipos quedan [seis propuestas](/open-questions/) por revisar con la comunidad.

Estado de M1 y M2 a 14 de diciembre de 2026. **Aprobado** indica que el responsable del proyecto eligió esa orientación. **Propuesto** indica que aún puede sustituirse durante la revisión. **Abierto** indica que no hay elección. Un requisito del borrador puede expresar un principio aprobado cuya codificación sigue abierta.

## Orientación aprobada

| Área | Decisión | Alcance |
| --- | --- | --- |
| Propósito cultural | Ayudar a artistas y responsables de selección a elegir lo esencial para una historia y dar al oyente tiempo para decidir qué merece su atención | Dos caras finitas y un punto de giro favorecen la escucha consciente. Ni una trama ni una representación visual del casete son obligatorias |
| Autoría visual | Dar al creador espacio para diseñar la cinta y contar parte de la historia mediante imágenes y un libreto ordenado | El diseño viaja con la edición. Las dedicatorias privadas quedan aparte |
| Duración del casete | Quien crea la edición elige C30, C60 o C90 y compone el paso de una cara a otra | Cada cara dura 15, 30 o 45 minutos respectivamente. Cada canción debe caber entera en una cara. El tiempo sobrante se queda en esa cara |
| Posición de escucha | Reanudar en un único punto de la cinta. Al darle la vuelta se conserva la posición física | Solo se puede navegar mediante avance rápido y rebobinado. La reproducción al revés y el cambio automático de cara opcional son funciones distintas |
| Independencia | Definir un casete digital portátil con dos caras finitas y una secuencia que se conserva | Leer la secuencia no exige un reproductor, proveedor de cuentas, sistema de pagos ni libro mayor concreto |
| Plataformas de reproducción | Admitir Android, dispositivos Apple, ordenadores y un reproductor web con WebAssembly | Una batería común de conformidad debería probar las mismas cintas en todas las plataformas. La aplicación se desarrolla aparte |
| Compresión | Conservar ZIP STORE y estudiar FLAC sin pérdidas y Opus compacto | La RFC 0005 propone detalles de codificación y verificación. La v0.1 experimental sigue admitiendo solo PCM WAV |
| Titularidad certificada | Usar un NFT para acreditar la titularidad de una copia certificada individual y vincular pruebas de autoría y permisos de reproducción | Comprobar por separado quién creó el material, quién tiene la copia y quién puede reproducirla y en qué condiciones |
| Federación | Admitir nodos independientes con DotTape como custodio del registro. La pérdida de cualquier nodo debe dejar accesible la edición completa publicada | DT-07 cubre la publicación federada. Las cintas autónomas pueden seguir circulando directamente |
| Unstream | Añadir un nodo opcional de demostración al reproductor existente | Los dos nodos de demostración dependen de Cloudflare. El formato no exige ni el nodo ni el reproductor |
| Tarifas de los nodos | Quien publica elige un único nodo de venta y una sola tarifa por edición. DotTape es gratuito | El nodo de venta remunera a las réplicas con su comisión según acuerdos previos. La fuente de descarga nunca afecta al reparto |
| Autoría | Admitir lanzamientos originales y recopilaciones, conservar los créditos, distinguir ediciones y copias y proteger las dedicatorias privadas | Tras una transferencia, la dedicatoria sigue en manos del destinatario original. El comprador nunca recibe el historial de escucha ni los permisos del titular anterior |
| Copias privadas | La copia permanece en el dispositivo hasta que se envía una invitación expresa. No se incluye en el catálogo público ni se acuña un NFT automáticamente. La entrega federada exige dos nodos independientes y autorizados que alojen el contenido cifrado | En el lanzamiento, el modo «Solo DotTape» exige el consentimiento expreso tras un aviso sobre la disponibilidad y conservar el original en el dispositivo. Autorizar al segundo operador antes de copiar los datos |
| Invitaciones personales | Un destinatario, un solo uso, siete días. Escucha privada por defecto. Descargar y volver a compartir requieren permisos independientes | Recuperación desde un dispositivo autorizado o con un código personal de recuperación. Si no se dispone de ninguno de los dos, quien envía la invitación solo puede emitir otra si conserva los archivos y los permisos necesarios |
| Publicación | Dar una nueva identidad de edición a las revisiones de contenidos publicados | Siguen abiertos la sintaxis de los identificadores y el criterio de cambio editorial |
| Documentación | Conservar la especificación versionada en Markdown independiente y generar el sitio público desde esa fuente | El ADR 0001 recoge las herramientas de M0 y el destino del alojamiento estático |
| Alcance | Definir el archivo v0.1 experimental e implementar un analizador y un validador para navegador con vista previa de audio opcional | La publicación, el despliegue y los cambios de DNS requieren autorización aparte |

## Elecciones experimentales de la v0.1

El alcance aprobado cubre una prueba de concepto local. Estas decisiones quedan sujetas a revisión antes de una versión estable.

- **ADR 0002** elige un ZIP32 STORE autónomo con manifiesto JSON y grabaciones PCM WAV. Los contenidos por referencia siguen siendo una propuesta.
- **Edición ilustrada** añade el perfil experimental `illustrated` junto al existente `self-contained`. La portada y los elementos opcionales (lomo, contraportada, etiquetas y libreto) usan imágenes locales y texto legible. La codificación exacta sigue siendo experimental.
- **Caras del casete**. Con `design.faceTypes`, cada artista puede elegir una ilustración completa o una etiqueta superior para cada cara. Los identificadores de imagen y la J-card conservan sus funciones. Los lectores anteriores que rechazan campos desconocidos necesitan una actualización para abrir las ediciones que declaran estos tipos.
- **Orificios para los ejes**. La edición especifica sus coordenadas en la imagen original de cada cara. Así, el reproductor puede conservar la ilustración impresa y mostrar el mecanismo solo con el casete insertado.
- **RFC 0001** describe los límites en milisegundos enteros, el redondeo y la posición física. El Playground guarda el progreso localmente por huella de edición y cambia de cara una vez por cada activación del cambio automático.
- **RFC 0004** aporta la huella de edición, los compromisos SHA-256 sobre los contenidos y las firmas Ed25519 opcionales. El entorno de pruebas verifica las firmas con las claves incluidas. No autentica a sus titulares ni acredita derechos de escucha.

## Propuestas y cuestiones abiertas

- **ADR 0003, propuesto**, compara NEAR y Base para la acuñación inicial financiada por el proyecto. El prototipo utiliza Base Sepolia para los ejemplos de certificados. DotTape ha suspendido el acceso y la vinculación mediante cartera. Base Mainnet sigue siendo candidata. La adopción en producción, emisión y despliegue requieren decisiones separadas.
- **RFC 0002, propuesta**, asocia los identificadores de edición con réplicas independientes autorizadas y permite leer el registro mediante varios nodos. Siguen abiertas la estructura del registro, la estrategia de replicación y las políticas operativas. El nodo de demostración de DotTape usa un bucket privado de R2 detrás de un Worker en `tapes.dottape.dev`. Los demás nodos eligen su dominio y almacenamiento.
- **RFC 0003, propuesta**, separa contribuciones firmadas, pruebas de titularidad del NFT y autorizaciones de reproducción. Los modos, reglas de transferencia, plazos de caducidad y mecanismos técnicos propuestos están sujetos a revisión. No se ha elegido ninguna cadena de bloques.
- **RFC 0004, propuesta**, amplía el archivo local con vínculos externos del emisor, números de serie de las copias y metadatos NFT. El certificado de ejemplo es simulado.
- **Abiertas** siguen la tecnología de esquemas, las funciones obligatorias, las garantías de compatibilidad, la confianza en las claves, los números de serie, la gobernanza y las licencias. No se ha elegido lenguaje para el SDK ni registro de extensiones del formato.

## Cómo leer los registros

Una RFC solicita revisar un cambio concreto. Un ADR documenta una elección, su estado y consecuencias. Una decisión aprobada sobre herramientas no tiene autoridad sobre el formato. Solo la especificación versionada define los requisitos del borrador. Si un ejemplo contradice una regla, hay que informar de la discrepancia y revisar el ejemplo antes de modificar la regla.

## Revisión de la v0.2

**15 de diciembre de 2026 · Aprobado por el responsable del proyecto para prototipos.** Adoptar el [núcleo de portable-alpha1](/spec/v0.2/) con recuento exacto de tramas estéreo a 48 kHz, ZIP32 STORE y una correspondencia por cada aparición de una pista en FLAC u Ogg Opus. Calcular huellas SHA-256 distintas para la edición, la representación y el archivo entregado. Mantener las firmas Ed25519 y la prueba de entrega opcional por separado. Así dos codificaciones pueden compartir una edición y un archivo dañado no supera la verificación. La reproducción v0.1 se mantiene sin cambios.

**Audio ilustrado · prototipo.** Conservar todo el diseño v0.1 independientemente del códec. El [perfil portable-alpha2](/spec/v0.2/) firma el mismo objeto, incluidos los textos del libreto y los enlaces a las pistas. Un perfil distinto permite a los lectores antiguos rechazarlo explícitamente. Los archivos alpha1 conservan sus funciones y huellas originales. Queda por verificar la compatibilidad con otros reproductores.

[Studio](https://studio.dottape.dev/es/) crea solo cintas v0.2 en tu dispositivo. El formato predeterminado es Ogg Opus por su tamaño reducido si el navegador lo admite. En caso contrario se usa FLAC sin pérdidas. También puedes elegir FLAC directamente. WAV sigue siendo un formato de entrada. La creación es independiente de la publicación y de los perfiles de artistas.

**Pruebas y límites.** Una decodificación local por separado con FFmpeg dio 45 minutos por cara para cada codificación de *Tidal Hours*. Las pruebas rechazan un exceso de una sola trama, pistas reordenadas, ilustraciones alteradas y firmas no válidas. En Chromium, Studio exportó una C90 de 109.111.857 bytes a partir de seis originales WAV canónicos, incluidos el audio Ogg Opus y los metadatos. Coinciden las seis huellas y se verificó la decodificación independiente. Falta probar otros reproductores. La [consulta](/governance/) es orientativa. No ha habido una votación sobre el lanzamiento ni se presupone consenso externo.

La propuesta distingue edición, codificación, ZIP y copia. El tiempo sigue las tramas originales. Una persona puede acreditar varias funciones. Cada uso exige permisos específicos. Siguen abiertos el límite experimental de 2 GiB, las correcciones y el cuórum de recuperación. El Playground guarda la posición en el navegador. El modo invitado la olvida al recargar.

[Revisión de la v0.2](/open-questions/). [Explora los debates](https://community.dottape.dev/).

## DotTape Network

**15 de diciembre de 2026 · Propuesta.** Las RFC 0013–0018 describen una [prueba voluntaria de escritorio](/roadmap/). Se mediría la recuperación con tres plazas por dispositivo. Una [simulación de DotTracks](/rfc/0015/) aplicaría un límite diario por cuenta. Quedan por definir el transporte, la ventana de verificación, el umbral de rareza y los valores. No se ha activado ningún servicio entre pares ni token.

## Prueba del registro de operadores

**15 de diciembre de 2026 · Prueba pública de demostración.** [El registro persistente](/rfc/0002/) incluye tres archivos de demostración públicos v0.1 en `tapes.dottape.dev` y `tapes.unstream.app`. Consulta `GET /api/registry/v1/catalog` en `dottape.dev` para conocer su estado actual. Aunque los buckets sean distintos, ambos nodos dependen de Cloudflare. El operador demuestra el control del origen exacto. El registro comprueba el estado del nodo y verifica cada archivo por separado. Integrar el reproductor requiere una autorización distinta. La prueba excluye los dispositivos de usuarios como nodos. [Red](https://network.dottape.dev/es/) muestra la renovación automática tras verificar de nuevo el dominio y los archivos completos. El [catálogo](https://registry.dottape.dev/es/) enumera las réplicas autorizadas. [Open Analytics Live](/open-analytics/) publica totales exactos por separado desde la primera descarga completa y la primera escucha con consentimiento. Las copias locales deben coincidir exactamente con un archivo público autorizado tras la comprobación en el dispositivo. Solo atribuimos las escuchas a los autores con un perfil público aprobado y un crédito explícito en el tema.

Las solicitudes de los operadores pasan por una revisión privada. El registro por sí solo no incorpora ediciones al catálogo ni autoriza su distribución.
