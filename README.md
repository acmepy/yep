# Yep

Yep es una libreria pequena de validacion asincrona para JavaScript moderno. Esta inspirada en Yup y ofrece una API encadenable, sin dependencias de ejecucion, para definir esquemas, validar objetos y convertir un subconjunto de JSON Schema.

Estado actual: version `1.3.1`, distribuida como modulo ES (`"type": "module"`) con tipos TypeScript incluidos.

## Instalacion

Como dependencia publicada:

```bash
npm install yep
```

Luego puedes importar el paquete normalmente:

```js
import yep from 'yep';
```

El paquete publicado incluye solamente `dist`, `types`, `package.json` y `README.md`. Si lo instalas directo desde GitHub, npm trabaja con el repositorio fuente y puede descargar mas archivos de los necesarios para consumo.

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

## Tipos

| Constructor | Valida |
| --- | --- |
| `yep.string()` | cadenas de texto |
| `yep.number()` | numeros, excepto `NaN` |
| `yep.integer()` | numeros enteros |
| `yep.boolean()` | booleanos |
| `yep.date()` | instancias validas de `Date`, textos de fecha soportados o timestamps numericos en milisegundos |
| `yep.array()` | arreglos |
| `yep.objectType()` | objetos que no sean `null` ni arreglos |
| `yep.object()` | objetos compuestos por campos |

## Reglas encadenables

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
| `.regexp(expresion)` / `.matches(expresion)` | alias de `.pattern(expresion)` |
| `.email()` | valida un formato basico de correo electronico |
| `.positive()` | exige numeros mayores que `0` |
| `.min(limite)` | exige un numero mayor al limite o un texto mas largo que el limite |
| `.max(limite)` | exige un numero menor al limite o un texto mas corto que el limite |
| `.between(min, max)` | exige que el numero, fecha o longitud de texto quede dentro del rango |

Todas las validaciones son asincronas. Usa siempre `await` con `validate` y `validateAt`.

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

## Modo seguro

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

## Validar un campo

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

## Requerir al menos un campo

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

## Validadores personalizados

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
    estado: { type: 'string', oneOf: ['A', 'I'] }
  },
  required: ['nombre']
});
```

La conversion soporta `type`, `title`, `properties`, `required`, tipos anulables, `default`, `oneOf`, `not.enum`, `pattern` y `format: 'email'`. Los tests personalizados y `requiredOneOf` no se conservan porque no tienen una representacion directa en JSON Schema.

## API

```js
yep.object(definition)
yep.string()
yep.number()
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

`addType` registra un tipo por nombre y agrega un constructor al objeto `yep`, excepto cuando el nombre es `object`.

## Desarrollo

Instala dependencias si hace falta:

```bash
npm install
```

Ejecuta la suite de pruebas con el runner nativo de Node.js:

```bash
npm test
```

Genera los bundles con Rollup:

```bash
npm run build
```

Durante desarrollo, puedes dejar Rollup en modo observador:

```bash
npm run dev
```

Ejecuta el ejemplo incluido:

```bash
npm run usage
```
