# Principios de diseño

Componer un álbum y preparar una mixtape son dos formas de crear una cinta. Estos principios explican cómo preservar ambas formas de autoría al pasar la música de una herramienta a otra. La especificación versionada define los requisitos del borrador.

## Dar forma al álbum

Al componer un álbum conceptual, el artista puede partir de sus dos caras. Un tema presentado en la cara A puede volver en otra voz en la B. El punto en que se da la vuelta a la cinta puede importar tanto como el orden de las canciones. Hay que conservar ese límite incluso en reproductores sin representación visual del casete.

Un artista también puede publicar una colección de canciones sin hilo narrativo. El formato deja esa decisión creativa en sus manos.

## Dar espacio para elegir

La exploración puede ser tan amplia como quiera quien escucha. Una selección terminada tiene un final. Trabajar hacia ese final invita a comparar dos canciones, reconsiderar una transición o dejar fuera una vieja favorita.

La capacidad es un máximo. El artista puede dejar cuatro minutos sin usar porque la última canción ya dice suficiente. La herramienta de creación debería dar a esa elección la misma importancia que a añadir una pista.

Demos tiempo al oyente para decidir cómo seguir. Esos cuatro minutos de cinta virgen también transcurren. Se puede hacer una pausa, avanzar rápidamente o rebobinar. Al dar la vuelta al casete se conserva el mismo punto de la cinta. Para escuchar la otra cara desde el principio hay que llegar primero al final de esta.

## Conservar el sentido de las dos caras

Hay que respetar el orden de las entradas y comprobar cada cara según su propia capacidad. Una cara B corta no compensa una cara A demasiado larga. El perfil experimental mide el tiempo en milisegundos y redondea cada grabación antes de sumar las duraciones.

Una pausa deliberada es una decisión editorial. Saltarse un audio ausente y reproducir un silencio intencionado son acciones diferentes.

## Dejar que los creadores diseñen la edición

Quien crea la cinta puede dar un lenguaje visual común a la portada, el lomo, la contraportada y las dos etiquetas. El orden de las páginas del libreto importa tanto como el de las pistas. Ambos deben conservarse al cambiar de herramienta.

Las letras, créditos, agradecimientos y notas deben poder leerse como texto. Describir lo que aporta cada imagen permite seguir la misma historia con un lector de pantalla. El reproductor puede adaptar cada página a una pantalla pequeña manteniendo juntos el texto, la imagen y el vínculo con la pista.

## Preservar la autoría entre herramientas

Quien escucha debería poder distinguir a quien escribió la obra, quienes interpretaron la grabación, quien preparó la selección y quien diseñó la portada. Hay que conservar esas distinciones al exportar o revisar una edición. Dar identidades propias a las revisiones publicadas mantiene el sentido de las referencias a secuencias anteriores.

## Mantener la portabilidad en la federación

Un sello independiente y un archivo comunitario deberían poder colaborar y gestionar sus propios servicios. DotTape mantiene el registro compartido. Si el nodo del sello se desconecta, quien tenga derecho a la edición completa debería poder recuperar ambas caras. Una copia autónoma con permiso válido de uso sin conexión puede reproducirse sin consultar el registro.

Explica [quién gestiona cada servicio](/governance/). Con [Solo DotTape](/rfc/0002/) la entrega se interrumpe en caso de avería. Anuncia la disponibilidad federada solo cuando dos nodos autorizados e independientes hayan entregado cada uno la edición completa con el otro desconectado. Pide permiso a quien envía la cinta antes de añadir otro operador a una entrega privada.

## Separar el formato del reproductor

Una cinta puede presentarse como lista de texto, interfaz táctil o casete ilustrado. Los títulos, la secuencia y los créditos deben entenderse sin depender exclusivamente del diseño gráfico. La navegación, las reglas del catálogo y los precios corresponden a las aplicaciones.

Ninguna cuenta, servidor, cartera o servicio de pago concreto forma parte de la definición de cinta. Si una edición depende de una grabación externa, la dependencia debe ser visible. La promesa de reproducción sin conexión necesita una forma de comprobarse.

En las copias certificadas, hay que mostrar por separado los autores, el titular verificado y los modos de reproducción permitidos. Una banda puede autorizar a un invitado a escuchar sin transferirle una copia. Un coleccionista puede poseer una copia sin permiso para reproducirla en un acto público.

## Respetar los límites

Los mensajes privados deben quedar fuera de los metadatos públicos, las imágenes y el libreto. Hay que comprobar los permisos de cada grabación, imagen y letra antes de incluirlas. Un crédito identifica a un colaborador sin dar permiso para distribuir su trabajo. Los archivos y referencias importados deben tratarse como entradas no fiables. Abrir una descripción no debería revelar sin avisar quién la lee.

## Hacer comprobable cada regla

Empecemos con una frase que otra persona pueda aplicar en su implementación. Acompañémosla con un ejemplo pequeño y el resultado esperado. Cambiemos una sola cosa en otro ejemplo para mostrar exactamente dónde cambia el resultado. Si dos lectores discrepan, resolvamos la ambigüedad en la especificación antes de codificar una interpretación en una biblioteca.
