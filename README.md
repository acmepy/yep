# Yep

Yep es una libreria pequena de validacion asincrona para JavaScript moderno. Esta inspirada en Yup y ofrece una API encadenable, sin dependencias de ejecucion, para definir esquemas, validar objetos y convertir un subconjunto de JSON Schema.

Estado actual: version `1.3.4`, distribuida como modulo ES (`"type": "module"`) con bundles ESM, UMD y UMD minificado en `dist`, mas tipos TypeScript incluidos.

## Instalacion

```bash
npm install yep
```

```js
import yep from 'yep';
```

El paquete publicado incluye los bundles de `dist`, las definiciones de `types`, `package.json` y este README. Si instalas directo desde GitHub, npm trabaja con el repositorio fuente y puede descargar archivos adicionales utiles solo para desarrollo.

Para navegador o CDN usa el bundle ESM minificado:

```html
<script type="module">
  import yep from 'https://unpkg.com/yep/dist/yep.min.js';
</script>
```

Para importar la version ESM minificada:

```js
import yep from 'yep/min';
```

## Uso rapido

```js
import yep from 'yep';

const usuarioSchema = yep.object({
  nombre: yep.string().title('Nombre').required(),
  edad: yep.number().title('Edad').positive(),
  email: yep.string().title('Correo').email(),
  estado: yep.string().oneOf(['A', 'I']).default('A')
});

const usuario = await usuarioSchema.validate({
  nombre: 'Ana',
  edad: 30,
  email: 'ana@example.com'
});

console.log(usuario);
// { nombre: 'Ana', edad: 30, email: 'ana@example.com', estado: 'A' }
```

Tambien puedes crear el esquema vacio y definir su forma despues:

```js
const schema = yep.object().shape({
  nombre: yep.string().required()
});
```

Todas las validaciones son asincronas. Usa siempre `await` con `validate` y `validateAt`.

## Unicidad

`unique` ejecuta una funcion asincrona definida por la aplicacion. Yep no conoce
modelos, servicios, cache ni transporte. La funcion recibe
`(value, fieldName, data, options)` y devuelve `null` cuando no hay duplicado;
cualquier otro valor indica que existe uno. Si devuelve un `Error`, se utiliza su
mensaje en la validacion.

```js
const usuarioSchema = yep.object({
  email: yep.string().email().unique(async (value, fieldName) => {
    return usuariosService.findOne({ [fieldName]: value });
  })
});
```

Al exportar, el campo se representa como `{ unique: true }`. El cliente o
`api-client` decide como construir y adjuntar su propia funcion de consulta a
partir del servicio y del nombre del campo.

Un error tecnico debe lanzarse desde la funcion. Tambien con `{ safe: true }`,
Yep lo propaga; ese modo solo transforma errores de validacion en el resumen de
errores por campo.

## Tipos

| Constructor | Valida |
| --- | --- |
| `yep.string()` | cadenas de texto |
| `yep.number()` | numeros, excepto `NaN` |
| `yep.decimal()` | alias de `yep.number()` |
| `yep.integer()` | numeros enteros |
| `yep.boolean()` | booleanos |
| `yep.date()` | instancias validas de `Date`, textos de fecha soportados o timestamps numericos en milisegundos |
| `yep.array()` | arreglos |
| `yep.objectType()` | objetos que no sean `null` ni arreglos |
| `yep.object()` | objetos compuestos por campos |

`yep.date()` acepta `Date`, fechas `YYYY-MM-DD`, fechas con hora como `YYYY-MM-DD HH:mm:ss`, fechas ISO y timestamps en milisegundos. Los timestamps Unix en segundos se rechazan.

## Reglas Encadenables

Los tipos de campo comparten estos metodos:

| Metodo | Descripcion |
| --- | --- |
| `.title(texto)` | define el nombre legible del campo para mensajes y JSON Schema |
| `.required()` | rechaza `undefined` y cadenas vacias |
| `.nullable()` | permite `null` |
| `.default(valor)` | aplica un valor por defecto cuando el campo es `undefined` |
| `.oneOf(valores)` | permite solo los valores indicados |
| `.notOneOf(valores)` | rechaza los valores indicados |
| `.in(valores)` | alias de `.oneOf(valores)` |
| `.pattern(expresion)` | valida con una expresion regular |
| `.regexp(expresion)` | alias de `.pattern(expresion)` |
| `.matches(expresion)` | alias de `.pattern(expresion)` |
| `.email()` | valida un formato basico de correo electronico |
| `.positive()` | exige numeros mayores que `0` |
| `.min(limite)` | exige un numero mayor o igual al limite, una fecha posterior o igual, o un texto con longitud minima |
| `.max(limite)` | exige un numero menor o igual al limite, una fecha anterior o igual, o un texto con longitud maxima |
| `.between(min, max)` | aplica `.min(min)` y `.max(max)` |

`pattern`, `regexp` y `matches` son equivalentes:

```js
const a = yep.string().pattern(/^[A-Z]{3}$/);
const b = yep.string().regexp(/^[A-Z]{3}$/);
const c = yep.string().matches(/^[A-Z]{3}$/);
```

Las tres variantes validan con el mismo mensaje de error y se exportan a JSON Schema como `pattern`.

## Errores

Cuando la validacion falla, `validate` lanza un `ValidationError` con estado `400`, codigo `VALIDATION_ERROR` y un mapa de errores por campo.

```js
try {
  await usuarioSchema.validate({ edad: 'treinta' });
} catch (error) {
  console.log(error.toJSON());
}
```

Ejemplo de salida:

```js
{
  name: 'ValidationError',
  status: 400,
  code: 'VALIDATION_ERROR',
  message: 'Se han producido 2 errores',
  errors: {
    nombre: 'Nombre es requerido',
    edad: 'Edad debe ser de tipo number'
  }
}
```

Si un campo incumple varias reglas, sus mensajes se unen con ` | `.

## Modo Seguro

Con `{ safe: true }`, Yep devuelve el resumen de errores en lugar de lanzar una excepcion.

```js
const result = await usuarioSchema.validate(
  { edad: 'treinta' },
  { safe: true }
);

if (result.errors) {
  console.log(result.errors);
}
```

Cuando no hay errores, el resultado es el objeto validado.

## Validar Un Campo

`validateAt` valida solo un campo del esquema:

```js
const nombre = await usuarioSchema.validateAt('nombre', {
  nombre: 'Jose'
});

const result = await usuarioSchema.validateAt(
  'nombre',
  {},
  { safe: true }
);
```

Si el campo no existe, devuelve `undefined`.

## Requerir Al Menos Un Campo

`requiredOneOf` exige que al menos uno de los campos indicados tenga valor.

```js
const contactoSchema = yep.object({
  email: yep.string().title('Correo').email(),
  telefono: yep.string().title('Telefono')
}).requiredOneOf(['email', 'telefono']);

await contactoSchema.validate({ telefono: '0981000000' });

const resultado = await contactoSchema.validate({}, { safe: true });

console.log(resultado);
// {
//   message: 'Se han producido 2 errores',
//   errors: {
//     email: 'Debe completar al menos uno de los campos: Correo, Telefono',
//     telefono: 'Debe completar al menos uno de los campos: Correo, Telefono'
//   }
// }
```

La regla considera vacios los valores `undefined`, `null` y `''`.

## Validadores Personalizados

`addTest` registra una regla encadenable para esquemas de texto. La funcion recibe `(value, fieldName, data, options)` y puede devolver un booleano o una promesa de booleano.

```js
yep.addTest(
  'ruc',
  (value) => /^\d+-\d$/.test(value),
  {
    message: ({ title }) => `${title} no tiene un formato valido`
  }
);

const schema = yep.object({
  ruc: yep.string().title('RUC').ruc()
});

await schema.validate({ ruc: '123-4' });
```

Si `message` se omite, Yep usa el mensaje generico de validacion personalizada.

## Tipos Personalizados

`addType` registra un tipo por nombre y agrega un constructor al objeto `yep`, excepto cuando el nombre es `object`.

```js
yep.addType('uuid', (value) => {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
});

const schema = yep.uuid().required();
await schema.validate('0f8fad5b-d9cb-469f-a165-70867728950e');
```

## JSON Schema

Puedes exportar un esquema Yep a JSON Schema:

```js
const jsonSchema = usuarioSchema.toJsonSchema();

// Equivalente:
const jsonSchema2 = yep.toJsonSchema(usuarioSchema);
```

Y tambien crear un esquema Yep desde JSON Schema:

```js
const schema = yep.fromJsonSchema({
  type: 'object',
  properties: {
    nombre: { type: 'string' },
    estado: { type: 'string', oneOf: ['A', 'I'] },
    codigo: { type: 'string', pattern: '^ABC' }
  },
  required: ['nombre']
});
```

La conversion soporta `type`, `title`, `properties`, `required`, tipos anulables, `default`, `oneOf`, `enum`, `not.enum`, `pattern` y `format: 'email'`. `requiredOneOf` se conserva como extension propia de Yep: `requiredOneOf: ['ruc', 'cedula']` en el objeto JSON exportado. `fromJsonSchema` restaura esta regla para validar tambien en el cliente. No es una palabra clave estandar de JSON Schema. Los tests personalizados no se serializan.

## API

```js
yep.object(definition)
yep.string()
yep.number()
yep.decimal()
yep.integer()
yep.boolean()
yep.date()
yep.array()
yep.objectType()
yep.validate(schema, data)
yep.toJsonSchema(schema)
yep.fromJsonSchema(jsonSchema)
yep.addTest(name, fn, options)
yep.addType(name, isValidType)
```

## Desarrollo

Instala dependencias:

```bash
npm install
```

Ejecuta la suite de pruebas con el runner nativo de Node.js:

```bash
npm test
```

### Fuzzing de tipos con Jazzer.js

Se usa [Jazzer.js](https://github.com/CodeIntelligenceTesting/jazzer.js/) como dependencia de desarrollo.
Para fuzzing usa Node.js 24 LTS (los targets ESM requieren al menos Node.js 20.11).

```bash
# Todos los tipos, 1000 ejecuciones por target; tambien se ejecuta en CI
npm run fuzz:smoke

# Un tipo durante 60 segundos
npm run fuzz -- integer -- -max_total_time=60

# Busqueda mas larga: 100000 ejecuciones por tipo
npm run fuzz -- all -- -runs=100000

# Repetir las entradas guardadas sin generar mutaciones
npm run fuzz:regression
```

`npm run fuzz` equivale a la ejecucion breve de todos los tipos. Puedes seleccionar
`string`, `number`, `decimal`, `integer`, `boolean`, `date`, `array` u `object`
(`yep.objectType()`). Los argumentos de Jazzer van antes de `--` y los de libFuzzer,
despues. Por ejemplo, `npm run fuzz -- number --mode=regression`.

Cada target verifica valores validos e invalidos, normalizacion, `required`,
`nullable`, valores por defecto y estabilidad al volver a validar el resultado.
Las entradas incluyen JSON anidado, Unicode, `undefined`, `NaN`, infinitos,
`BigInt`, simbolos, fechas y numeros binarios. Para fechas se comprueban tambien
conversiones con timestamp exacto y fechas de calendario y horas invalidas;
el generador recorre anos de `0000` a `9999`, incluyendo los anteriores a `0100`.
Para texto arbitrario se comprueba que el resultado sea una fecha valida o un
`ValidationError`. Otros errores y las aserciones fallidas detienen el proceso.

Los targets estan en `fuzz/*.fuzz.js` y las entradas iniciales versionadas en
`fuzz/seeds/`. Cada entrada comienza con una etiqueta de un byte que interpreta
`fuzz/helpers.js`: por ejemplo `s42` representa el texto `42`, `j42` el numero
`42`, `jnull` representa `null`, `u` representa `undefined` y `dinvalid` una
instancia de `Date` invalida. Las entradas nuevas se guardan por tipo en
`fuzz/.generated/` y los fallos en `fuzz/artifacts/`, ambos ignorados por Git.
Para conservar un fallo corregido como regresion, copia su entrada al directorio
`fuzz/seeds/<tipo>/` (`decimal` comparte las semillas de `number`).
CI adjunta los archivos de `fuzz/artifacts/` cuando falla una ejecucion.

La ejecucion breve comprueba la integracion y busca regresiones. Que termine
sin fallos no demuestra que no existan errores: el resultado depende de las
entradas generadas, del tiempo de busqueda y de las propiedades comprobadas.
Por ejemplo, si un target permite tanto aceptar como rechazar texto arbitrario,
no detectara por si solo que una fecha valida fue rechazada; los casos de fecha
generados con resultado conocido cubren ese comportamiento.

Genera los bundles con Rollup:

```bash
npm run compile
```

La compilacion genera `dist/yep.js` y `dist/yep.min.js`.

`npm publish` compila automaticamente mediante `prepublishOnly`. Para crear un
paquete local, ejecuta `npm run compile` antes de `npm pack`.
Las instalaciones desde Git usan los archivos de `dist` incluidos en el
repositorio; mantenlos actualizados antes de guardar los cambios en Git.

Durante desarrollo, puedes dejar Rollup en modo observador:

```bash
npm run dev
```

Ejecuta el ejemplo incluido:

```bash
npm run usage
```
