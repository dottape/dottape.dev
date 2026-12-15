# Cuestiones abiertas

Cada pregunta identifica pruebas que podrían cambiar el borrador. El orden refleja las dependencias entre decisiones.

## DotTape Network

¿Conviene reservar siempre la tercera plaza para una cinta rara? Empecemos por una sugerencia opcional. Comparemos cuántas sugerencias se aceptan, cuántas ediciones consiguen una segunda fuente y cuántas descargas siguen necesitando un nodo. Consulta el [plan de pruebas](/roadmap/) y comenta cada propuesta en su página.

- [RFC 0013 · Distribución P2P](/rfc/0013/)
- [RFC 0014 · Tres cintas](/rfc/0014/)
- [RFC 0015 · DotTracks](/rfc/0015/)
- [RFC 0016 · Verificación del servicio](/rfc/0016/)
- [RFC 0017 · Privacidad de los pares](/rfc/0017/)
- [RFC 0018 · Gobernanza de la red](/rfc/0018/)

## Revisión de la v0.2

[Lee la especificación experimental v0.2](/spec/v0.2/).

Revisa las seis propuestas para la v0.2. El formato del archivo v0.1 sigue igual. [Debatir las seis propuestas en GitHub](https://github.com/dottape/dottape.dev/issues/1).

- [RFC 0007 · Identidad de la edición](/rfc/0007/)
- [RFC 0008 · Duración exacta](/rfc/0008/)
- [RFC 0009 · Autoría](/rfc/0009/)
- [RFC 0010 · Entrega privada](/rfc/0010/)
- [RFC 0011 · Continuidad](/rfc/0011/)
- [RFC 0012 · Compatibilidad](/rfc/0012/)

## ¿Qué se conserva al cambiar de reproductor?

Pedir a un artista que identifique un tema que reaparezca en ambas caras de un álbum conceptual. Pedir a quien preparó una mixtape que marque el momento en que debería reconocerse una voz que vuelve. Reproducir ambas cintas en dos interfaces distintas, una sin imágenes. ¿Se percibe la conexión? ¿Qué pistas aportaron la secuencia, los créditos, una introducción hablada o la pausa entre caras?

## ¿Qué hace que una cinta siga siendo la misma edición?

La [RFC 0006](/rfc/0006/) propone una sola edición para las versiones firmadas en FLAC y Opus de la misma grabación y una nueva edición para una remasterización. ¿Qué pruebas deben vincular cada codificación con la grabación? ¿Podría una corrección firmada de los créditos preservar la edición? Comparar una J-card corregida y una copia reempaquetada.

## ¿Cómo deberían funcionar la duración y la compatibilidad?

¿Cómo puede una persona con movilidad reducida desplazar la cinta con precisión sin saltar directamente a un instante? Comparar los controles que hay que mantener pulsados con los que se activan y desactivan en cada pulsación junto a quienes usan teclado o tecnologías de asistencia. Comprobar si pueden detenerse en el mismo punto tras cambiar de cara, incluso en la cinta virgen.

El lector experimental rechaza campos desconocidos y versiones no compatibles. ¿Debería un perfil futuro permitir omitir una anotación desconocida? ¿Cómo distinguirla de una extensión obligatoria? Probar un lector antiguo con un nuevo crédito opcional y una nueva transición que altere la duración. Estudiar si JSON Schema 2020-12 ayudaría con la estructura y qué restricciones exigen comprobaciones aparte.

## ¿Cómo sobrevivirán las ediciones federadas a la pérdida de un nodo?

DT-07 exige un acceso independiente cuando falla un nodo. La opción [Solo DotTape](/rfc/0002/) prevista para las entregas privadas en el lanzamiento no lo garantiza. ¿Quién comprueba la independencia del almacenamiento, la localización, los permisos y el acceso a las claves antes de considerar federada una entrega? ¿Qué datos debería conservar DotTape? ¿Cuánto tiempo puede un lector confiar en las pruebas en caché durante una interrupción y cómo debería gestionar las retiradas y las reparaciones?

## ¿Cómo resolver una disputa sobre la tarifa?

[Quien publica](/glossary/#term-publisher) acepta una sola tarifa para el [nodo de venta](/glossary/#term-sales-node) elegido. ¿Qué pruebas privadas debería conservar cada operador para acreditar la versión y el reparto acordados, detectar ventas duplicadas y comprobar un reembolso parcial? ¿Quién resuelve la disputa si los registros discrepan y durante cuánto tiempo se deben conservar las pruebas?

## ¿Qué bytes pueden viajar?

Comparar el ZIP32 STORE experimental con formatos de listas de reproducción y paquetes de publicación existentes antes de una versión estable. Comprobar colisiones de extensiones y el registro de tipos multimedia de IANA antes de proponer un nombre. Probar las garantías sin conexión, tipos admitidos, sustitución de recursos y accesibilidad de imágenes, textos y material hablado. El ADR 0002 recoge las alternativas de perfil.

## ¿Qué puede abrir un lector con seguridad?

Definir un modelo de amenazas para cintas de remitentes desconocidos. Probar los límites de archivo y reglas de rutas del borrador con archivos hostiles. Antes de añadir contenidos más complejos o referencias, revisar el contenido activo en las notas, las redirecciones remotas y el consentimiento de red. Exigir una revisión de qué datos locales podrían salir del dispositivo. Esbozar una exportación que elimine el nombre del destinatario, los textos privados y cualquier imagen o metadato identificativo.

## ¿Qué tiene permiso para hacer un oyente?

Distinguir escucha previa, transmisión, descarga, uso en recopilaciones, redistribución, transferencia y uso derivado. Probar una pista en la que la base rítmica, la muestra y la interpretación tengan distintos titulares de derechos. ¿Cómo muestra el lector la falta de pruebas o las condiciones contradictorias? Determinar cómo conservar la atribución y la información sobre derechos colectivos sin dar por concedidos los permisos.

## ¿Qué demostraría la verificación?

La RFC 0003 necesita un modelo de confianza para autores, emisores y autoridades que conceden permisos. ¿Quién valida la identidad de cada colaborador y su autoridad sobre una grabación concreta? ¿Cómo resolver colaboradores omitidos, declaraciones contradictorias, tokens duplicados, custodia, claves perdidas y transferencias impugnadas? ¿Cómo debería vincular una copia certificada la huella experimental de la edición con un estado fiable del libro mayor, la firmeza de las transacciones y la revocación?

Según la [RFC 0003](/rfc/0003/), los permisos sin conexión vinculados al titular duran como máximo 24 horas desde su emisión y caducan antes si vence la autorización en la que se basan. La revocación inmediata exige comprobaciones en línea. ¿Cómo pueden los nodos desconectados hacer cumplir un límite compartido de reproducciones? ¿Cómo demostrar que una invitación privada se ha usado una sola vez y que la eliminación se ha aplicado a todas las copias de seguridad sin revelar el destinatario ni su historial de escucha?

## ¿Quién puede estabilizar el borrador?

Resolver las condiciones de contribución, las licencias separadas de código y texto, la autoridad de decisión, los recursos y el procedimiento de publicación. Definir qué pruebas de implementación independiente exige una versión estable.
