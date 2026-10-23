import terser from '@rollup/plugin-terser';

const input = 'src/index.js';

export default [
  {input, output: {file: 'dist/yep.js', format: 'es', sourcemap: true}},
  {input, output: {file: 'dist/yep.min.js', format: 'es', sourcemap: true}, plugins: [terser()]}
];
