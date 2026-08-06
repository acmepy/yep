const input = 'src/index.js';

export default [
  {
    input,
    output: {
      file: 'dist/yep.js',
      format: 'es',
      sourcemap: true
    }
  },
  {
    input,
    output: {
      file: 'dist/yep.cjs',
      format: 'cjs',
      exports: 'default',
      sourcemap: true
    }
  },
  {
    input,
    output: {
      file: 'dist/yep.umd.js',
      format: 'umd',
      name: 'yep',
      exports: 'default',
      sourcemap: true
    }
  }
];
