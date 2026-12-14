# Gobernanza

## Orientación establecida

DotTape es un proyecto independiente abierto a revisión pública dedicado al formato portátil `.tape`. Ni el comportamiento de un reproductor que lo utilice, ni un acuerdo comercial, ni el alojamiento de la documentación pueden determinar qué cinta cumple la especificación.

La especificación versionada en Markdown es el texto canónico. El sitio web lo presenta. Un borrador puede cambiar y no promete interoperabilidad con una versión futura. Un ejemplo demuestra una interpretación sin poder introducir requisitos por sí solo.

## Custodia de la federación

El protocolo pretende admitir nodos de gestión independiente. DotTape se encarga de mantener el registro compartido de la federación. Un operador de nodo gestiona un servicio. Un artista o responsable de la selección crea una edición. Ninguna de estas funciones confiere las demás.

El registro sirve para coordinarse. Una inscripción no da permiso para distribuir una grabación ni certifica la procedencia artística de una edición. Las decisiones del proyecto se documentan aparte en el registro de decisiones. Este sitio de documentación no ejecuta ningún servicio de registro.

La custodia de DotTape incluye proteger la localización de las ediciones frente a la caída de un nodo. La RFC 0002 propone distribuir entradas verificables del registro y exigir que operadores independientes demuestren la recuperación completa. Queda por determinar quién puede cambiar una entrada, quién repone las réplicas perdidas, cómo resolver reclamaciones incompatibles y cómo recurrir una suspensión.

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

La música, las ilustraciones, las interpretaciones y las notas tienen permisos propios. Una licencia del proyecto no puede otorgar derechos sobre material de terceros. Durante la redacción deben usarse ejemplos inventados sin datos personales reales.
