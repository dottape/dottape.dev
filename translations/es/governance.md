# Gobernanza

## Orientación establecida

DotTape es un proyecto independiente abierto a revisión pública dedicado al formato portátil `.tape`. Ni el comportamiento de un reproductor que lo utilice, ni un acuerdo comercial, ni el alojamiento de la documentación pueden determinar qué cinta cumple la especificación.

La especificación versionada en Markdown es el texto canónico. El sitio web lo presenta. Un borrador puede cambiar y no promete interoperabilidad con una versión futura. Un ejemplo demuestra una interpretación sin poder introducir requisitos por sí solo.

## Custodia de la federación

El protocolo pretende admitir nodos de gestión independiente. DotTape se encarga de mantener el registro compartido de la federación. Un operador de nodo gestiona un servicio. Un artista o responsable de la selección crea una edición. Ninguna de estas funciones confiere las demás.

El registro sirve para coordinarse. Una inscripción no da permiso para distribuir una grabación ni certifica la procedencia artística de una edición. Las decisiones del proyecto se documentan aparte en el registro de decisiones. La [prueba del registro público](/rfc/0002/) incluye solo tres archivos de demostración.

## ¿Quién decide y quién cobra?

Quien publica elige un único nodo de venta por edición y acepta una versión concreta de sus condiciones. El artista fija el precio de la música. El nodo de venta registra una sola comisión y distribuye las partes acordadas con las réplicas. Quien compra puede elegir dónde descargar el archivo sin cambiar el reparto. Consulta [el ejemplo de venta](/rfc/0002/) y el [registro de decisiones](/decisions/).

El nodo de DotTape es gratuito. Gestionar el registro no da derecho a una parte de las ventas de otros nodos. Unstream gestiona un nodo público de demostración además de su reproductor. Como cualquier operador, deberá demostrar que el acceso funciona de forma autónoma. Desplegar el software no basta para declarar federada una edición.

## Comprobaciones propuestas para una edición

Antes de declarar federada una edición, comprobar los permisos de cada contenido y cada operador propuesto. Para una [entrega privada](/rfc/0003/), obtener autorización de quien envía la cinta antes de añadir otro operador. Mantener los datos personales fuera del directorio público.

```mermaid
%% Fig. 14 · Antes de declarar federada una edición
%% Comprobar los permisos. La edición solo se considera federada si cada nodo funciona por separado.
flowchart TD
  focus["¿Operadores autorizados?"] -->|No| stop["No replicar"]
  focus -->|Sí| test["Probar cada nodo por separado"]
  test --> check["¿Ambos autónomos?"]
  check -->|No| pending["Pendiente"]
  check -->|Sí| ready["Federada"]
```

Si falla un nodo verificado, señalar la disponibilidad reducida y probar el sustituto antes de restablecer el estado anterior. Una copia de seguridad del mismo operador no demuestra la independencia.

Si se impugna una comisión, el nodo de venta debería comprobar en privado el identificador de venta, las condiciones aceptadas, el reparto y los reembolsos. Ante una [reclamación de derechos](/rfc/0006/), suspender los usos afectados mientras se examinan las pruebas. Motivar la decisión, informar a las partes y ofrecer una revisión por alguien ajeno a la disputa. El procedimiento de recurso y la autoridad final siguen pendientes.

## Propuesta de proceso de revisión

Artistas, responsables de selección y oyentes aportan pruebas distintas. Un músico puede explicar por qué la última nota debe seguir flotando en el aire. Un oyente quizá detecte que un reproductor la corta antes de tiempo. Ambas observaciones ayudan a quien implementa la regla a entender qué debe preservar.

El proceso siguiente se propone para debate. Siguen abiertos los nombramientos de responsables de mantenimiento, las reglas de votación, la resolución de disputas y la autoridad para publicar versiones.

1. **Describir el problema.** Quien propone un cambio que pueda afectar a lectores, herramientas de escritura o al significado de las cintas existentes redacta una solicitud de comentarios (RFC). Incluye un ejemplo pequeño, alternativas, cuestiones de compatibilidad y efectos en la privacidad, la accesibilidad y los derechos.
2. **Probar la interpretación.** Invitar a creadores e implementadores a resolver el ejemplo por separado. Registrar desacuerdos. Para cada regla propuesta, incluir el resultado esperado de un caso válido y otro fallido.
3. **Registrar la decisión.** Un registro de decisión de arquitectura (ADR) explica la orientación elegida, las alternativas y las consecuencias. Señalar claramente las propuestas. Registrar quién aprobó la decisión, cuándo y con qué pruebas. Mantener visibles las cuestiones sin resolver.
4. **Actualizar el borrador.** Cambiar a la vez el texto canónico, los ejemplos y los casos de prueba. Conservar las decisiones anteriores cuando otra posterior las sustituya. Una decisión independiente de publicación identifica la versión exacta a la que pueden ajustarse los lectores.

Una corrección ortográfica puede pasar directamente a revisión editorial. Cambiar si una pausa cuenta para la capacidad de la cara requiere una propuesta, aunque solo se cambie una palabra.

## Licencias pendientes

El código y el texto de la especificación requieren decisiones distintas. Apache-2.0 para el código y CC BY 4.0 para la especificación son solo candidatas. Esta página no concede ninguna licencia. Las condiciones de contribución también siguen abiertas.

El código de los [repositorios independientes de TapeKit y Account Kit](/listen/#tapekit) se distribuye bajo la licencia Apache-2.0. Esta licencia solo se aplica a esos repositorios.

La música, las ilustraciones, las interpretaciones y las notas tienen permisos propios. Una licencia del proyecto no puede otorgar derechos sobre material de terceros. Durante la redacción deben usarse ejemplos inventados sin datos personales reales.

## Revisión de la v0.2

Cada RFC tiene un debate público en [Openheard](https://community.dottape.dev/). Describe el cambio que propones y cómo probarlo. Puedes votar a favor o en contra de una propuesta, cambiar el voto o retirarlo. Solo una decisión documentada puede cambiar la especificación.

Antes de adoptar una regla, registrar el caso, la recomendación, las objeciones y el resultado de una prueba independiente. Para la [sucesión del registro](/rfc/0011/), nombrar de antemano a los custodios y simular un relevo en disputa. En una [retirada privada](/rfc/0010/), indicar las réplicas pendientes sin publicar datos de los destinatarios. Un comentario o un voto por sí solo no cambia una edición firmada.

[Revisión de la v0.2](/open-questions/). [Explora los debates](https://community.dottape.dev/).

## DotTape Network

La [red de pares](/rfc/0013/) propuesta permitiría pausar el intercambio o retirarse en cualquier momento. Los operadores seguirían siendo responsables de la entrega autorizada. [Un revisor independiente](/rfc/0018/) resolvería las reclamaciones de DotTracks. La revisión no puede modificar los derechos de los artistas, un contrato de venta o la titularidad de una copia certificada.
