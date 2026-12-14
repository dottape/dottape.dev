# Registro de decisiones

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
| Autoría | Admitir lanzamientos originales y recopilaciones, conservar los créditos, distinguir ediciones y copias y proteger las dedicatorias privadas | Sigue abierto el almacenamiento privado de las copias |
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

- **ADR 0003, propuesto**, compara NEAR y Base para la acuñación inicial financiada por el proyecto. El ejemplo de Base Sepolia es ilustrativo. La adopción en producción, emisión y despliegue requieren decisiones separadas.
- **RFC 0002, propuesta**, asocia los identificadores de edición con réplicas independientes autorizadas y permite leer el registro mediante varios nodos. Siguen abiertas la estructura del registro, la estrategia de replicación y las políticas operativas.
- **RFC 0003, propuesta**, separa contribuciones firmadas, pruebas de titularidad del NFT y autorizaciones de reproducción. Los modos, reglas de transferencia, plazos de caducidad y mecanismos técnicos propuestos están sujetos a revisión. No se ha elegido ninguna cadena de bloques.
- **RFC 0004, propuesta**, amplía el archivo local con vínculos externos del emisor, números de serie de las copias y metadatos NFT. El certificado de ejemplo es simulado.
- **Abiertas** siguen la tecnología de esquemas, las funciones obligatorias, las garantías de compatibilidad, la confianza en las claves, los números de serie, la gobernanza y las licencias. No se ha elegido lenguaje para el SDK ni registro de extensiones del formato.

## Cómo leer los registros

Una RFC solicita revisar un cambio concreto. Un ADR documenta una elección, su estado y consecuencias. Una decisión aprobada sobre herramientas no tiene autoridad sobre el formato. Solo la especificación versionada define los requisitos del borrador. Si un ejemplo contradice una regla, hay que informar de la discrepancia y revisar el ejemplo antes de modificar la regla.
