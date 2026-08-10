import yep from 'yep';

const schema = yep.object().shape({
  nombre: yep.string().title('Nombre').required().min(5).max(20),
  edad: yep.number().title('Edad').required().positive().min(10).max(50),
  precio: yep.decimal().title('Precio').positive().max('999.99'),
  cantidad: yep.integer().title('Cantidad').required().min(1).max(10),
  activo: yep.boolean().title('Activo').default(true),
  fechaNacimiento: yep.date().title('Fecha de nacimiento').nullable(),
  tags: yep.array().title('Tags'),
  metadata: yep.objectType().title('Metadata'),
  email: yep.string().email().title('Correo electrónico').nullable(),
  phone: yep.string().title('Teléfono').pattern(/^\d{3}-\d{3}-\d{4}$/).nullable(),
  estado: yep.string().oneOf(['A', 'I']),
  rol: yep.string().title('Rol').in(['admin', 'user']),
  clave: yep.string().title('Clave').notOneOf(['123456', 'password']),
  codigo: yep.string().title('Codigo').regexp(/^[A-Z]{3}-\d{3}$/),
  prioridad: yep.number().title('Prioridad').between('1', '5')
});

console.log(1, await schema.validate({ nombre: 'Juan', edad:-25}, { safe: true }));
console.log(2, await schema.validate({ nombre: 'Juan', email:'dfsdfgsdfg'}, { safe: true }));
console.log(3, await schema.validate({}, { safe: true }));

try {
  await schema.validate({});
} catch (error) {
  console.log(4, error.toJSON());
}

console.log(5, await schema.validateAt('nombre', { nombre: '' }, { safe: true }));
console.log(6, await schema.validateAt('edad', { edad: 2 }, { safe: true }));
console.log(7, await schema.validateAt('edad', { edad: 51 }, { safe: true }));
console.log(8, await schema.validateAt('phone', { phone: "123456a" }, { safe: true }));
console.log(8.1, await schema.validateAt('phone', { phone: '123-456-7890' }, { safe: true }));
console.log(8.2, await schema.validateAt('phone', { phone: '123-456*7890' }, { safe: true }));
console.log(8.3, await schema.validateAt('phone', { phone: '123-456-789' }, { safe: true }));
console.log(8.4, await schema.validateAt('cantidad', { cantidad: 2.5 }, { safe: true }));
console.log(8.5, await schema.validate({
  nombre: 'Juan Perez',
  edad: '25',
  cantidad: '3',
  activo: 'false',
  fechaNacimiento: '1999-05-20',
  estado: 'A'
}));
console.log(8.6, await schema.validateAt('edad', { edad: '10.5' }));
console.log(8.7, await schema.validateAt('cantidad', { cantidad: '10' }));
console.log(8.8, await schema.validateAt('activo', { activo: 'si' }));
console.log(8.9, await schema.validateAt('fechaNacimiento', { fechaNacimiento: '1785252600000' }));
console.log('8.9.1', await schema.validateAt('precio', { precio: '19.99' }));
console.log('8.10', await schema.validateAt('prioridad', { prioridad: '3' }));
console.log('8.11', await schema.validateAt('prioridad', { prioridad: '6' }, { safe: true }));
console.log('8.12', await schema.validateAt('rol', { rol: 'admin' }));
console.log('8.13', await schema.validateAt('rol', { rol: 'guest' }, { safe: true }));
console.log('8.14', await schema.validateAt('clave', { clave: 'segura-123' }));
console.log('8.15', await schema.validateAt('clave', { clave: 'password' }, { safe: true }));
console.log('8.16', await schema.validateAt('codigo', { codigo: 'ABC-123' }));
console.log('8.17', await schema.validateAt('codigo', { codigo: 'abc-123' }, { safe: true }));
console.log('8.18', await schema.validateAt('tags', { tags: ['nuevo', 'vip'] }));
console.log('8.19', await schema.validateAt('metadata', { metadata: { origen: 'web' } }));
const jsonSchema = schema.toJsonSchema()
console.log(9, jsonSchema);

const schema2= yep.fromJsonSchema(jsonSchema);
console.log(10, await schema2.validate({ nombre: 'Juan' }, {safe: true}));

yep.addTest('ruc', (value) => /^\d+-\d$/.test(value), {
  message: ({ title }) => `${title} no tiene un formato válido`
});

const rucSchema = yep.object().shape({
  ruc: yep.string().title('RUC').ruc()
});

console.log(11, await rucSchema.validate({ ruc: '123' }, {safe: true}));
console.log(11.1, await rucSchema.validate({ ruc: '123-11' }, {safe: true}));
console.log(11.2, await rucSchema.validate({ ruc: '123-1' }, {safe: true}));

const contactSchema = yep.object({
  email: yep.string().title('Correo electrónico').email(),
  phone: yep.string().title('Teléfono').matches(/^\d{3}-\d{3}-\d{4}$/)
}).requiredOneOf(['email', 'phone']);

console.log(12, await contactSchema.validate({ phone: '123-456-7890' }));
console.log(13, await contactSchema.validate({}, { safe: true }));
