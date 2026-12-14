# Cuestiones abiertas

Cada pregunta identifica pruebas que podrían cambiar el borrador. El orden refleja las dependencias entre decisiones.

## ¿Qué se conserva al cambiar de reproductor?

Pedir a un artista que identifique un tema que reaparezca en ambas caras de un álbum conceptual. Pedir a quien preparó una mixtape que marque el momento en que debería reconocerse una voz que vuelve. Reproducir ambas cintas en dos interfaces distintas, una sin imágenes. ¿Se percibe la conexión? ¿Qué pistas aportaron la secuencia, los créditos, una introducción hablada o la pausa entre caras?

## ¿Qué hace que una cinta siga siendo la misma edición?

¿Corregir un crédito crea una revisión? ¿Otra codificación de la misma grabación puede conservar su identidad? Comparar una J-card corregida, una remasterización y una copia reempaquetada. Registrar qué identificadores y vínculos de procedencia debería conservar el lector. Distinguir la identidad de la obra de la de una grabación concreta.

## ¿Cómo deberían funcionar la duración y la compatibilidad?

¿Cómo puede una persona con movilidad reducida desplazar la cinta con precisión sin saltar directamente a un instante? Comparar los controles que hay que mantener pulsados con los que se activan y desactivan en cada pulsación junto a quienes usan teclado o tecnologías de asistencia. Comprobar si pueden detenerse en el mismo punto tras cambiar de cara, incluso en la cinta virgen.

El lector experimental rechaza campos desconocidos y versiones no compatibles. ¿Debería un perfil futuro permitir omitir una anotación desconocida? ¿Cómo distinguirla de una extensión obligatoria? Probar un lector antiguo con un nuevo crédito opcional y una nueva transición que altere la duración. Estudiar si JSON Schema 2020-12 ayudaría con la estructura y qué restricciones exigen comprobaciones aparte.

## ¿Cómo sobrevivirán las ediciones federadas a la pérdida de un nodo?

DT-07 fija el resultado. La RFC 0002 propone un diseño. ¿Qué registros de ediciones y nodos debería conservar DotTape? ¿Quién verifica que dos réplicas tengan almacenamiento, mecanismos de localización y vías de acceso independientes? ¿Cuánto tiempo puede usarse un registro en caché y con qué rapidez debe sustituirse una réplica caída? Fijar límites de reintentos e interrupciones. Decidir cómo respetar una retirada durante una partición de red sin depender de un único servicio de permisos.

## ¿Qué bytes pueden viajar?

Comparar el ZIP32 STORE experimental con formatos de listas de reproducción y paquetes de publicación existentes antes de una versión estable. Comprobar colisiones de extensiones y el registro de tipos multimedia de IANA antes de proponer un nombre. Probar las garantías sin conexión, tipos admitidos, sustitución de recursos y accesibilidad de imágenes, textos y material hablado. El ADR 0002 recoge las alternativas de perfil.

## ¿Qué puede abrir un lector con seguridad?

Definir un modelo de amenazas para cintas de remitentes desconocidos. Probar los límites de archivo y reglas de rutas del borrador con archivos hostiles. Antes de añadir contenidos más complejos o referencias, revisar el contenido activo en las notas, las redirecciones remotas y el consentimiento de red. Exigir una revisión de qué datos locales podrían salir del dispositivo. Esbozar una exportación que elimine el nombre del destinatario, los textos privados y cualquier imagen o metadato identificativo.

## ¿Qué tiene permiso para hacer un oyente?

Distinguir escucha previa, transmisión, descarga, uso en recopilaciones, redistribución, transferencia y uso derivado. Probar una pista en la que la base rítmica, la muestra y la interpretación tengan distintos titulares de derechos. ¿Cómo muestra el lector la falta de pruebas o las condiciones contradictorias? Determinar cómo conservar la atribución y la información sobre derechos colectivos sin dar por concedidos los permisos.

## ¿Qué demostraría la verificación?

La RFC 0003 necesita un modelo de confianza para autores, emisores y autoridades que conceden permisos. ¿Quién valida la identidad de cada colaborador y su autoridad sobre una grabación concreta? ¿Cómo resolver colaboradores omitidos, declaraciones contradictorias, tokens duplicados, custodia, claves perdidas y transferencias impugnadas? ¿Cómo debería vincular una copia certificada la huella experimental de la edición con un estado fiable del libro mayor, la firmeza de las transacciones y la revocación?

Decidir durante cuánto tiempo siguen sirviendo las pruebas sin conexión tras una transferencia. ¿Puede sobrevivir una autorización delegada? ¿Cómo aplicarían varios nodos un límite de reproducción común durante una partición? Determinar qué modos pueden ofrecerse con seguridad sin depender de un solo servicio. Mantener mensajes privados, identidades de destinatarios e historial de escucha fuera de los libros mayores públicos.

## ¿Quién puede estabilizar el borrador?

Resolver las condiciones de contribución, las licencias separadas de código y texto, la autoridad de decisión, los recursos y el procedimiento de publicación. Definir qué pruebas de implementación independiente exige una versión estable.
